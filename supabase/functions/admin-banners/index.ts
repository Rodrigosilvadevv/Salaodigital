import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const PLACEMENTS = ["home_gallery", "welcome_popup"];

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { admin_user, admin_pass, action, id, values, placement, image_url, order } = await req.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: ok } = await supabase.rpc("admin_login", { p_user: admin_user || "", p_pass: admin_pass || "" });
    if (!ok) return json({ error: "Credenciais inválidas." }, 403);

    if (action === "insert") {
      if (!PLACEMENTS.includes(placement)) return json({ error: "Local inválido." }, 400);
      if (typeof image_url !== "string" || !image_url.startsWith(`${supabaseUrl}/storage/v1/object/public/`)) return json({ error: "Imagem inválida." }, 400);
      const { data: last } = await supabase.from("app_banners").select("sort_order").eq("placement", placement).order("sort_order", { ascending: false }).limit(1);
      const { error } = await supabase.from("app_banners").insert({ placement, image_url, sort_order: (last?.[0]?.sort_order ?? -1) + 1, active: true });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "update") {
      const patch: Record<string, unknown> = {};
      if (values && "active" in values) patch.active = !!values.active;
      if (values && "link_url" in values) patch.link_url = values.link_url ? String(values.link_url).slice(0, 500) : null;
      if (!Object.keys(patch).length) return json({ error: "Nada para alterar." }, 400);
      const { error } = await supabase.from("app_banners").update(patch).eq("id", id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "delete") {
      const { error } = await supabase.from("app_banners").delete().eq("id", id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "reorder") {
      if (!Array.isArray(order)) return json({ error: "Ordem inválida." }, 400);
      for (let i = 0; i < order.length; i++) {
        const { error } = await supabase.from("app_banners").update({ sort_order: i }).eq("id", order[i]);
        if (error) throw error;
      }
      return json({ ok: true });
    }

    return json({ error: "Ação desconhecida." }, 400);
  } catch (e: any) {
    return json({ error: e.message }, 400);
  }
});
