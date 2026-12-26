import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import admin from "npm:firebase-admin@12.1.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const AVISO_LIMITE_PADRAO = 5;
const AVISO_TITULO_MAX = 50;
const AVISO_MENSAGEM_MAX = 140;
const BR_OFFSET_MS = 3 * 3600000;

const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const tokensOf = (rows: any[] | null | undefined) => {
  const out: string[] = [];
  rows?.forEach((p) => {
    if (p.push_token) out.push(p.push_token);
    if (p.ios_push_token) out.push(p.ios_push_token);
  });
  return out;
};

let lastErrors: string[] = [];

const APNS_TOKEN_RE = /^[0-9a-f]{64}$/i;
const APNS_TOPIC = Deno.env.get("APNS_BUNDLE_ID") || "com.barber.SalaoDigital";
let apnsJwt: { token: string; at: number } | null = null;

const getApnsJwt = async () => {
  const now = Math.floor(Date.now() / 1000);
  if (apnsJwt && now - apnsJwt.at < 3000) return apnsJwt.token;
  const keyId = Deno.env.get("APNS_KEY_ID");
  const teamId = Deno.env.get("APNS_TEAM_ID");
  const p8 = (Deno.env.get("APNS_KEY_P8") || "").replace(/\\n/g, "\n");
  if (!keyId || !teamId || !p8) throw new Error("apns/secrets-ausentes");
  const { SignJWT, importPKCS8 } = await import("npm:jose@5.9.6");
  const key = await importPKCS8(p8, "ES256");
  const token = await new SignJWT({}).setProtectedHeader({ alg: "ES256", kid: keyId }).setIssuer(teamId).setIssuedAt(now).sign(key);
  apnsJwt = { token, at: now };
  return token;
};

const sendApnsOne = async (deviceToken: string, title: string, body: string, data: Record<string, string>, jwt: string) => {
  const payload = JSON.stringify({ aps: { alert: { title, body }, sound: "default" }, ...data });
  const headers = {
    authorization: `bearer ${jwt}`, "apns-topic": APNS_TOPIC, "apns-push-type": "alert", "apns-priority": "10",
    "content-type": "application/json",
  };
  let r = await fetch(`https://api.push.apple.com/3/device/${deviceToken}`, { method: "POST", headers, body: payload });
  if (r.status === 400) {
    const t = await r.text();
    if (t.includes("BadDeviceToken")) {
      r = await fetch(`https://api.sandbox.push.apple.com/3/device/${deviceToken}`, { method: "POST", headers, body: payload });
    } else {
      throw new Error(`apns/${JSON.parse(t || "{}").reason || r.status}`);
    }
  }
  if (r.status !== 200) {
    let reason = String(r.status);
    try { reason = (await r.json()).reason || reason; } catch (_) {}
    throw new Error(`apns/${reason}`);
  }
};

const sendFcm = async (tokens: string[], title: string, body: string, data: Record<string, string> = {}) => {
  tokens = [...new Set(tokens.filter(Boolean))];
  lastErrors = [];
  if (!tokens.length) return 0;
  const apnsTokens = tokens.filter((t) => APNS_TOKEN_RE.test(t));
  const fcmTokens = tokens.filter((t) => !APNS_TOKEN_RE.test(t));
  let sent = 0;

  if (apnsTokens.length) {
    try {
      const jwt = await getApnsJwt();
      const results = await Promise.allSettled(apnsTokens.map((t) => sendApnsOne(t, title, body, data, jwt)));
      results.forEach((x) => { if (x.status === "fulfilled") sent++; else lastErrors.push(String(x.reason?.message || x.reason)); });
    } catch (e: any) {
      apnsTokens.forEach(() => lastErrors.push(String(e?.message || e)));
    }
  }

  if (fcmTokens.length) {
    if (!admin.apps.length) {
      const raw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
      if (!raw) throw new Error("Secret FIREBASE_SERVICE_ACCOUNT ausente.");
      admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
    }
    for (let i = 0; i < fcmTokens.length; i += 500) {
      const r = await admin.messaging().sendEachForMulticast({
        notification: { title, body }, data, tokens: fcmTokens.slice(i, i + 500),
        android: { priority: "high", notification: { sound: "default", channelId: "salao_digital_notifications_v2" } },
      });
      sent += r.successCount;
      r.responses.forEach((x: any) => { if (!x.success && x.error) lastErrors.push(x.error.code || x.error.message); });
    }
  }
  return sent;
};

const getSemanaAtual = () => {
  const agoraBr = new Date(Date.now() - BR_OFFSET_MS);
  const diasDesdeSegunda = (agoraBr.getUTCDay() + 6) % 7;
  const inicioBr = Date.UTC(agoraBr.getUTCFullYear(), agoraBr.getUTCMonth(), agoraBr.getUTCDate() - diasDesdeSegunda);
  const inicio = new Date(inicioBr + BR_OFFSET_MS);
  return { inicio, fim: new Date(inicio.getTime() + 7 * 86400000) };
};

const getAvisoConfig = async (supabase: any) => {
  const cfg = { limite: AVISO_LIMITE_PADRAO, somentePago: false };
  const { data } = await supabase.from("app_settings").select("key, value").in("key", ["aviso_limite_semanal", "aviso_somente_plano_pago"]);
  data?.forEach((r: any) => {
    if (r.key === "aviso_limite_semanal" && !isNaN(Number(r.value))) cfg.limite = Number(r.value);
    if (r.key === "aviso_somente_plano_pago") cfg.somentePago = r.value === "true";
  });
  return cfg;
};

const getAvisoStatus = async (supabase: any, barber: any) => {
  const cfg = await getAvisoConfig(supabase);
  const { inicio, fim } = getSemanaAtual();
  const { count } = await supabase.from("push_requests").select("id", { count: "exact", head: true })
    .eq("barber_id", barber.id).eq("status", "enviado").gte("created_at", inicio.toISOString());
  const usados = count || 0;
  let motivoBloqueio: string | null = null;
  if (barber.broadcast_blocked) motivoBloqueio = "bloqueado";
  else if (cfg.somentePago && !barber.plano_ativo) motivoBloqueio = "plano";
  return { limite: cfg.limite, usados, restantes: Math.max(0, cfg.limite - usados), liberaEm: fim.toISOString(), motivoBloqueio };
};

const getBarber = async (supabase: any, barberId: string, password: string) => {
  if (!barberId) return null;
  const { data } = await supabase.from("profiles")
    .select("id, name, role, password, plano_ativo, broadcast_blocked").eq("id", barberId).maybeSingle();
  if (!data || data.role !== "barber") return null;
  if (data.password && data.password !== password) return null;
  return data;
};

const isCronOrAdmin = async (req: Request, supabase: any, admin_user: string, admin_pass: string) => {
  const h = req.headers.get("x-cron-secret");
  if (h) {
    const env = Deno.env.get("CRON_SECRET");
    if (env && h === env) return true;
    const { data } = await supabase.from("cron_secrets").select("value").eq("name", "push").maybeSingle();
    if (data?.value && data.value === h) return true;
  }
  const { data: okAdmin } = await supabase.rpc("admin_login", { p_user: admin_user || "", p_pass: admin_pass || "" });
  return !!okAdmin;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const payload = await req.json();
    const { admin_user, admin_pass, title, body, request_id, audience, mode } = payload;

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (mode === "sub_request") {
      const { data: sub } = await supabase.from("subscriptions").select("id, plan_name, client_name, created_at, status")
        .eq("barber_id", payload.barber_id).eq("client_id", String(payload.client_id)).eq("status", "pendente")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!sub || Date.now() - new Date(sub.created_at).getTime() > 5 * 60000) return json({ success: true, sent: 0 });
      const { data: dest } = await supabase.from("profiles").select("push_token, ios_push_token").eq("id", payload.barber_id).maybeSingle();
      const sent = await sendFcm(tokensOf(dest ? [dest] : []), "💜 Novo pedido de assinatura", `${sub.client_name || "Um cliente"} quer assinar "${sub.plan_name}". Abra o app para confirmar.`, { tipo: "assinatura" });
      return json({ success: true, sent });
    }

    if (mode === "auto_engagement") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const now = Date.now();
      const iso = (d: number) => new Date(now - d * 86400000).toISOString();
      const role = payload.audience === "clients" ? "client" : "barber";
      const gapDays = role === "barber" ? 6 : 13;
      const { data: people } = await supabase.from("profiles")
        .select("id, name, is_visible, push_token, ios_push_token, engage_reminded_at, buddy_reminded_at")
        .eq("role", role)
        .or("push_token.not.is.null,ios_push_token.not.is.null")
        .or(`engage_reminded_at.is.null,engage_reminded_at.lt.${iso(gapDays)}`);
      const list = (people || []).filter((p: any) => role === "barber" || !p.buddy_reminded_at || p.buddy_reminded_at < iso(5));

      const busy = new Set<string>();
      if (role === "barber" && list.length) {
        for (let i = 0; i < list.length; i += 300) {
          const ids = list.slice(i, i + 300).map((p: any) => p.id);
          const { data: apps } = await supabase.from("appointments").select("barber_id").in("barber_id", ids).gte("created_at", iso(7));
          apps?.forEach((a: any) => busy.add(String(a.barber_id)));
        }
      }

      const week = Math.floor(now / (7 * 86400000));
      const barberTips = [
        ["💜 Renda todo mês", "Crie um plano de assinatura e seus clientes aparecem no seu link para assinar."],
        ["🔔 Agenda com buraco?", "Mande um aviso para seus clientes direto pelo app. Você tem 5 por semana!"],
        ["🪙 Cliente fiel volta", "Defina o valor da sua moeda: cada corte vira desconto e o cliente volta mais."],
        ["💬 Fale com seus clientes", "Agora você pode puxar conversa no chat com quem já agendou com você."],
      ];
      const clientTips = [
        ["🪙 Suas moedas", "Cada corte vira moeda de desconto com seu profissional. Confira no app!"],
        ["🧍 Seu bonequinho", "Já personalizou seu bonequinho? Escolha a roupa e a cor de pele no app."],
        ["💬 Chat com o profissional", "Tirou uma dúvida? Fale direto com seu profissional pelo chat do app."],
      ];
      let sent = 0;
      for (const p of list) {
        let title: string, body: string;
        if (role === "barber" && !p.is_visible) {
          title = "Salão Digital"; body = "Seu perfil está quase pronto! Ative para começar a receber clientes.";
        } else if (role === "barber" && !busy.has(String(p.id))) {
          title = "📲 Bora encher a agenda?"; body = "Mande seu link para os clientes agendarem com você pelo app.";
        } else {
          const tips = role === "barber" ? barberTips : clientTips;
          [title, body] = tips[(week + String(p.id).length) % tips.length];
        }
        sent += await sendFcm(tokensOf([p]), title, body, { tipo: "engajamento" });
        await supabase.from("profiles").update({ engage_reminded_at: new Date().toISOString() }).eq("id", p.id);
      }
      return json({ success: true, candidatos: list.length, sent });
    }

    if (mode === "buddy_reminders") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const now = Date.now();
      const since15 = new Date(now - 13 * 86400000).toISOString();
      const since7 = new Date(now - 7 * 86400000).toISOString();
      const since3 = new Date(now - 3 * 86400000).toISOString();
      const { data: clients } = await supabase.from("profiles")
        .select("id, name, buddy, push_token, ios_push_token, buddy_reminded_at, created_at")
        .eq("role", "client").lt("created_at", since3)
        .or("push_token.not.is.null,ios_push_token.not.is.null")
        .or(`buddy_reminded_at.is.null,buddy_reminded_at.lt.${since7}`);
      const list = clients || [];
      const recent = new Set<string>();
      for (let i = 0; i < list.length; i += 300) {
        const ids = list.slice(i, i + 300).map((c: any) => String(c.id));
        const { data: apps } = await supabase.from("appointments").select("client_id").in("client_id", ids).gte("created_at", since15);
        apps?.forEach((a: any) => recent.add(String(a.client_id)));
      }
      const targets = list.filter((c: any) => !recent.has(String(c.id)));
      let sent = 0;
      const msgsM = [
        "Seu bonequinho está precisando de cuidados! ✂️ Agende um horário e deixe ele no estilo.",
        "Socorro! Seu bonequinho tá todo bagunçado 😅 Que tal agendar um corte?",
        "Faz tempo, hein? Seu bonequinho sente falta de um trato. Agende pelo app! ✨",
      ];
      const msgsF = [
        "Sua bonequinha está precisando de cuidados! ✂️ Agende um horário e deixe ela no estilo.",
        "Socorro! Sua bonequinha tá toda bagunçada 😅 Que tal agendar um horário?",
        "Faz tempo, hein? Sua bonequinha sente falta de um trato. Agende pelo app! ✨",
      ];
      let i = 0;
      for (const c of targets) {
        const msgs = c.buddy?.gender === "f" ? msgsF : msgsM;
        sent += await sendFcm(tokensOf([c]), "🧍 Seu personagem precisa de você", msgs[i++ % 3], { tipo: "bonequinho" });
        await supabase.from("profiles").update({ buddy_reminded_at: new Date().toISOString() }).eq("id", c.id);
      }
      return json({ success: true, candidatos: targets.length, sent });
    }

    if (mode === "appt_cancelled") {
      const { data: ap } = await supabase.from("appointments").select("id, client_id, barber_id, date, time, status, service_name")
        .eq("id", payload.appointment_id).maybeSingle();
      if (!ap || !ap.client_id || ap.status !== "rejected") return json({ success: true, sent: 0 });
      const [{ data: dest }, { data: bar }] = await Promise.all([
        supabase.from("profiles").select("push_token, ios_push_token").eq("id", ap.client_id).maybeSingle(),
        supabase.from("profiles").select("name").eq("id", ap.barber_id).maybeSingle(),
      ]);
      const dia = String(ap.date || "").split("-").reverse().join("/");
      const sent = await sendFcm(tokensOf(dest ? [dest] : []), "❌ Horário cancelado",
        `${bar?.name || "O profissional"} cancelou seu horário de ${dia} às ${ap.time || ""}. Abra o app para marcar outro.`, { tipo: "cancelado" });
      return json({ success: true, sent });
    }

    if (mode === "appt_reminders") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const now = Date.now();
      const brDay = (ms: number) => new Date(ms - BR_OFFSET_MS).toISOString().slice(0, 10);
      const days = [...new Set([brDay(now), brDay(now + 2 * 3600000)])];
      const { data: apps } = await supabase.from("appointments")
        .select("id, client_id, barber_id, date, time, service_name, status, reminder_sent_at")
        .eq("status", "confirmed").in("date", days).is("reminder_sent_at", null).not("client_id", "is", null);
      const due = (apps || []).filter((a: any) => {
        if (String(a.service_name || "").endsWith(" (continuação)")) return false;
        const m = String(a.time || "").match(/^(\d{1,2}):(\d{2})/);
        if (!m) return false;
        const [y, mo, d] = String(a.date).split("-").map(Number);
        const start = Date.UTC(y, mo - 1, d, Number(m[1]), Number(m[2])) + BR_OFFSET_MS;
        const diff = start - now;
        return diff > 0 && diff <= 75 * 60000;
      });
      let sent = 0;
      for (const a of due) {
        const [{ data: dest }, { data: bar }] = await Promise.all([
          supabase.from("profiles").select("push_token, ios_push_token").eq("id", a.client_id).maybeSingle(),
          supabase.from("profiles").select("name").eq("id", a.barber_id).maybeSingle(),
        ]);
        sent += await sendFcm(tokensOf(dest ? [dest] : []), "⏰ Seu horário é daqui a 1 hora",
          `${a.service_name || "Atendimento"} com ${bar?.name || "seu profissional"} às ${a.time}. Não vai conseguir ir? Abra o app e avise.`, { tipo: "lembrete" });
        await supabase.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
      }
      return json({ success: true, candidatos: due.length, sent });
    }

    if (mode === "slot_freed") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const { data: ap } = await supabase.from("appointments")
        .select("id, client_id, client_name, barber_id, date, time, status, client_response, service_name")
        .eq("id", payload.appointment_id).maybeSingle();
      if (!ap || ap.status !== "rejected") return json({ success: true, sent: 0 });
      const { data: bar } = await supabase.from("profiles").select("name, push_token, ios_push_token").eq("id", ap.barber_id).maybeSingle();
      const dia = String(ap.date || "").split("-").reverse().join("/");
      let sent = 0;
      if (ap.client_response === "cancelado") {
        sent += await sendFcm(tokensOf(bar ? [bar] : []), "🙁 Cliente não vai conseguir ir",
          `${ap.client_name || "Um cliente"} avisou que não vai às ${ap.time} de ${dia}. O horário foi liberado na sua agenda.`, { tipo: "cliente_cancelou" });
      }
      const hoje = new Date(Date.now() - BR_OFFSET_MS).toISOString().slice(0, 10);
      if (String(ap.date) >= hoje) {
        const { data: fila } = await supabase.from("waitlist").select("id, client_id")
          .eq("barber_id", ap.barber_id).eq("date", ap.date).is("notified_at", null)
          .neq("client_id", ap.client_id || "00000000-0000-0000-0000-000000000000");
        const ids = (fila || []).map((w: any) => w.client_id);
        if (ids.length) {
          const { data: profs } = await supabase.from("profiles").select("push_token, ios_push_token").in("id", ids);
          sent += await sendFcm(tokensOf(profs), "🎉 Abriu um horário!",
            `${bar?.name || "Seu profissional"} liberou ${ap.time} em ${dia}. Corre no app para agendar antes que alguém pegue!`, { tipo: "lista_espera", barber_id: String(ap.barber_id) });
          await supabase.from("waitlist").update({ notified_at: new Date().toISOString() }).in("id", (fila || []).map((w: any) => w.id));
        }
      }
      return json({ success: true, sent });
    }

    if (mode === "weekly_summary") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const hojeMs = Date.now() - BR_OFFSET_MS;
      const d = (n: number) => new Date(hojeMs - n * 86400000).toISOString().slice(0, 10);
      const ini = d(6), fim = d(0), iniAnt = d(13);
      const { data: bars } = await supabase.from("profiles").select("id, name, push_token, ios_push_token")
        .eq("role", "barber").or("push_token.not.is.null,ios_push_token.not.is.null");
      const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
      let sent = 0, n = 0;
      for (const b of bars || []) {
        const { data: apps } = await supabase.from("appointments").select("date, price, service_name, no_show")
          .eq("barber_id", b.id).eq("status", "confirmed").gte("date", iniAnt).lte("date", fim);
        const val = (apps || []).filter((a: any) => !String(a.service_name || "").endsWith(" (continuação)") && !a.no_show);
        const sem = val.filter((a: any) => a.date >= ini), ant = val.filter((a: any) => a.date < ini);
        if (!sem.length) continue;
        const fat = sem.reduce((t: number, a: any) => t + Number(a.price || 0), 0);
        const fatAnt = ant.reduce((t: number, a: any) => t + Number(a.price || 0), 0);
        const porDia: Record<number, number> = {};
        sem.forEach((a: any) => { const w = new Date(a.date + "T12:00:00Z").getUTCDay(); porDia[w] = (porDia[w] || 0) + 1; });
        const top = Object.entries(porDia).sort((x, y) => y[1] - x[1])[0];
        let comp = "";
        if (fatAnt > 0) { const p = Math.round(((fat - fatAnt) / fatAnt) * 100); comp = p >= 0 ? ` (+${p}% que a semana passada)` : ` (${p}% que a semana passada)`; }
        const body = `${sem.length} ${sem.length === 1 ? "atendimento" : "atendimentos"} e R$ ${fat.toFixed(2).replace(".", ",")}${comp}. Dia mais cheio: ${dias[Number(top[0])]}.`;
        sent += await sendFcm(tokensOf([b]), "📊 Sua semana no Salão Digital", body, { tipo: "resumo_semana" });
        n++;
      }
      return json({ success: true, barbeiros: n, sent });
    }

    if (mode === "birthday_reminders") {
      if (!(await isCronOrAdmin(req, supabase, admin_user, admin_pass))) return json({ error: "Acesso negado." }, 403);
      const agoraBr = Date.now() - BR_OFFSET_MS;
      const alvo = new Date(agoraBr + 3 * 86400000).toISOString().slice(5, 10);
      const ano = new Date(agoraBr).getUTCFullYear();
      const { data: cls } = await supabase.from("profiles").select("id, name, birthday, birthday_notified_year, push_token, ios_push_token")
        .eq("role", "client").not("birthday", "is", null);
      const alvos = (cls || []).filter((c: any) => String(c.birthday).slice(-5) === alvo && c.birthday_notified_year !== ano && (c.push_token || c.ios_push_token));
      let sent = 0;
      for (const c of alvos) {
        const { data: last } = await supabase.from("appointments").select("barber_id").eq("client_id", c.id).eq("status", "confirmed")
          .order("date", { ascending: false }).limit(1).maybeSingle();
        let txt = "Agende seu horário pelo app e chegue no estilo no seu dia! 🎉";
        if (last?.barber_id) {
          const { data: b } = await supabase.from("profiles").select("name, birthday_discount").eq("id", last.barber_id).maybeSingle();
          const pct = Number(b?.birthday_discount) || 0;
          if (b) txt = pct > 0 ? `Agende com ${b.name} e ganhe ${pct}% de desconto exclusivo de aniversário! 🎉` : `Agende com ${b.name} e chegue no estilo no seu dia! 🎉`;
        }
        sent += await sendFcm(tokensOf([c]), "🎂 Seu aniversário está chegando!", txt, { tipo: "aniversario" });
        await supabase.from("profiles").update({ birthday_notified_year: ano }).eq("id", c.id);
      }
      return json({ success: true, candidatos: alvos.length, sent });
    }

    if (mode === "chat_message") {
      const { data: msg } = await supabase.from("chat_messages")
        .select("id, barber_id, client_id, sender_role, message, barber_name, client_name, created_at, push_sent_at")
        .eq("id", payload.message_id).maybeSingle();
      if (!msg) return json({ error: "Mensagem não encontrada." }, 404);
      if (msg.push_sent_at) return json({ success: true, sent: 0, skipped: "já notificada" });
      if (Date.now() - new Date(msg.created_at).getTime() > 5 * 60000) return json({ success: true, sent: 0, skipped: "antiga" });

      const { data: marked } = await supabase.from("chat_messages")
        .update({ push_sent_at: new Date().toISOString() }).eq("id", msg.id).is("push_sent_at", null).select("id");
      if (!marked?.length) return json({ success: true, sent: 0, skipped: "já notificada" });

      const fromBarber = msg.sender_role === "barber";
      const destId = fromBarber ? msg.client_id : msg.barber_id;
      const { data: dest } = await supabase.from("profiles").select("push_token, ios_push_token").eq("id", destId).maybeSingle();
      let senderName = fromBarber ? msg.barber_name : msg.client_name;
      if (!senderName) {
        const { data: sp } = await supabase.from("profiles").select("name").eq("id", fromBarber ? msg.barber_id : msg.client_id).maybeSingle();
        senderName = sp?.name;
      }
      const texto = String(msg.message || "").slice(0, 140);
      const sent = await sendFcm(tokensOf(dest ? [dest] : []), `💬 ${senderName || (fromBarber ? "Seu profissional" : "Cliente")}`, texto, {
        tipo: "chat", barber_id: String(msg.barber_id), client_id: String(msg.client_id),
      });
      return json({ success: true, sent });
    }

    if (mode === "barber_status" || mode === "barber_broadcast") {
      const barber = await getBarber(supabase, payload.barber_id, payload.barber_password);
      if (!barber) return json({ error: "Acesso negado." }, 403);
      const status = await getAvisoStatus(supabase, barber);
      if (mode === "barber_status") {
        const [a0, m0] = await Promise.all([
          supabase.from("appointments").select("client_id").eq("barber_id", barber.id).not("client_id", "is", null),
          supabase.from("broadcast_mutes").select("client_id").eq("barber_id", String(barber.id)),
        ]);
        const sil0 = new Set((m0.data || []).map((m: any) => String(m.client_id)));
        const ids0 = [...new Set((a0.data || []).map((a: any) => String(a.client_id)))].filter((id) => !sil0.has(id));
        let alcance = 0;
        if (ids0.length) {
          const { data: pf } = await supabase.from("profiles").select("push_token, ios_push_token").in("id", ids0);
          alcance = (pf || []).filter((p: any) => p.push_token || p.ios_push_token).length;
        }
        return json({ ...status, clientes: ids0.length, alcance });
      }

      const t = String(title || "").trim();
      const b = String(body || "").trim();
      if (!t || !b) return json({ error: "Preencha título e mensagem.", status }, 400);
      if (t.length > AVISO_TITULO_MAX) return json({ error: `Título com no máximo ${AVISO_TITULO_MAX} caracteres.`, status }, 400);
      if (b.length > AVISO_MENSAGEM_MAX) return json({ error: `Mensagem com no máximo ${AVISO_MENSAGEM_MAX} caracteres.`, status }, 400);
      if (status.motivoBloqueio === "bloqueado") return json({ error: "Seus avisos foram bloqueados pelo administrador.", status }, 403);
      if (status.motivoBloqueio === "plano") return json({ error: "Recurso disponível apenas no plano pago.", status }, 403);
      if (status.restantes <= 0) return json({ error: "Você já usou todos os avisos desta semana.", status }, 429);

      const bid = String(barber.id);
      const [apps, mutes] = await Promise.all([
        supabase.from("appointments").select("client_id").eq("barber_id", barber.id).not("client_id", "is", null),
        supabase.from("broadcast_mutes").select("client_id").eq("barber_id", bid),
      ]);
      const silenciados = new Set((mutes.data || []).map((m: any) => String(m.client_id)));
      const ids = [...new Set((apps.data || []).map((a: any) => String(a.client_id)))].filter((id) => !silenciados.has(id));

      let tokens: string[] = [];
      let android = 0, ios = 0;
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("push_token, ios_push_token").in("id", ids);
        tokens = tokensOf(profs);
        profs?.forEach((p: any) => { if (p.push_token) android++; if (p.ios_push_token) ios++; });
      }
      const sent = await sendFcm(tokens, `${barber.name || "Seu profissional"}: ${t}`, b, { tipo: "aviso_profissional", barber_id: bid });

      await supabase.from("push_requests").insert({
        barber_id: barber.id, barber_name: barber.name, title: t, body: b,
        status: "enviado", sent_at: new Date().toISOString(), sent_count: sent, recipients: ids.length,
      });

      const erros: Record<string, number> = {};
      lastErrors.forEach((e) => { erros[e] = (erros[e] || 0) + 1; });
      return json({ success: true, sent, recipients: ids.length, comAndroid: android, comIphone: ios, erros, status: await getAvisoStatus(supabase, barber) });
    }

    const { data: isAuthorized } = await supabase.rpc("admin_login", { p_user: admin_user, p_pass: admin_pass });
    if (!isAuthorized) throw new Error("Credenciais inválidas ou acesso não autorizado.");

    let tokens: string[] = [];

    if (audience?.type === "admin") {
      const { data: adminSet } = await supabase.from("admin_settings").select("value").eq("key", "admin_profile_id").single();
      if (adminSet?.value) {
        const { data: adminProf } = await supabase.from("profiles").select("push_token, ios_push_token").eq("id", adminSet.value).single();
        tokens = tokensOf(adminProf ? [adminProf] : []);
      }
    } else if (audience?.type === "all_clients" || audience?.type === "all_barbers") {
      const roleTarget = audience.type === "all_clients" ? "client" : "barber";
      const { data: profiles } = await supabase.from("profiles").select("push_token, ios_push_token").eq("role", roleTarget);
      tokens = tokensOf(profiles);
    } else if (audience?.type === "hidden_barbers") {
      let q = supabase.from("profiles").select("push_token, ios_push_token").eq("role", "barber").eq("is_visible", false);
      if (Array.isArray(audience.ids) && audience.ids.length) q = q.in("id", audience.ids);
      const { data: profiles } = await q;
      tokens = tokensOf(profiles);
    } else if (audience?.type === "barber_clients" || request_id) {
      let targetBarberId = audience?.barber_id;
      if (request_id) {
        const { data: reqData } = await supabase.from("push_requests").select("barber_id").eq("id", request_id).single();
        targetBarberId = reqData?.barber_id;
      }
      if (targetBarberId) {
        const [apps, mutes] = await Promise.all([
          supabase.from("appointments").select("client_id").eq("barber_id", targetBarberId).not("client_id", "is", null),
          supabase.from("broadcast_mutes").select("client_id").eq("barber_id", String(targetBarberId)),
        ]);
        const silenciados = new Set((mutes.data || []).map((m: any) => String(m.client_id)));
        const clientIds = [...new Set((apps.data || []).map((a: any) => String(a.client_id)))].filter((id) => !silenciados.has(id));
        if (clientIds.length) {
          const { data: clientProfiles } = await supabase.from("profiles").select("push_token, ios_push_token").in("id", clientIds);
          tokens = tokensOf(clientProfiles);
        }
      }
    }

    const sentCount = await sendFcm(tokens, title, body);

    if (request_id) {
      await supabase.from("push_requests")
        .update({ status: "enviado", sent_at: new Date().toISOString(), sent_count: sentCount })
        .eq("id", request_id);
    }

    return json({ success: true, sent: sentCount });
  } catch (error: any) {
    return json({ error: error.message }, 400);
  }
});
