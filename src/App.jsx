import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import imgMao from './img/mao.jpg';
import imgMp from './img/mp.jpg';
import imgPopup from './img/popup.png';
import { Capacitor, registerPlugin } from '@capacitor/core';

import {
  Scissors, User, Calendar, MapPin, Star, CheckCircle2, LogOut, Bell, DollarSign,
  ChevronLeft, ChevronRight, Check, Trash2, KeyRound, UserPlus, Eye, EyeOff,
  CreditCard, Lock, Clock, CalendarDays, Sparkles, Palette, Briefcase, Edit3,
  MessageCircle, Phone, XCircle, History, Loader2,
  Home, Plus, Camera,
  CheckCircle, ArrowLeft, Send, Headphones, Copy, Link, Image, Shield, Award, Zap, ExternalLink,
  BarChart2, TrendingUp, Moon, Sun, Video, VideoOff, RefreshCw, PlusCircle, X,
  Gift, QrCode, Type, FileText, Users, Tag, Settings, Activity, MessageSquare,
  ChevronDown, ChevronUp, Search, Filter, Reply, MoreVertical, Circle, TrendingDown,
  Percent, Target, AlertCircle, CheckSquare, Bot, Share2
} from 'lucide-react';




import { PushNotifications } from '@capacitor/push-notifications';
if (Capacitor.isNativePlatform()) {
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    console.log('Notificação Push recebida:', notification);
  });
}

const APP_VERSION = 'v6.2';

const CapAppPlugin = registerPlugin('App');
const CapBrowser = registerPlugin('Browser');
const ANDROID_AUTH_REDIRECT = 'com.barber.salaodigital://auth-callback';
const isAndroidApp = () => { try { return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'; } catch (_) { return false; } };

const completeNativeOAuth = async (url) => {
  if (!url || !url.startsWith(ANDROID_AUTH_REDIRECT)) return false;
  const u = new URL(url.replace(ANDROID_AUTH_REDIRECT, 'https://cb.local/'));
  const hash = new URLSearchParams((u.hash || '').replace(/^#/, ''));
  const code = u.searchParams.get('code');
  const access_token = hash.get('access_token');
  const refresh_token = hash.get('refresh_token');
  if (code) await supabase.auth.exchangeCodeForSession(code);
  else if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token });
  try { await CapBrowser.close(); } catch (_) {}
  return true;
};



const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

// Inicialização única do cliente Supabase para toda a aplicação
export const supabase = createClient(supabaseUrl, supabaseKey);

// Criação do canal de notificação otimizado para o Android
const createNotificationChannel = async () => {
  if (Capacitor.getPlatform() === 'android') {
    await PushNotifications.createChannel({
      id: 'salao_digital_notifications_v2',
      name: 'Agendamentos Salão Digital',
      importance: 5, // Importância máxima (som e vibração)
      visibility: 1,
      sound: 'default',
    });
  }
};


let pushListenersReady = false;
let pushUserId = null;

export async function setupPushNotifications(userId) {
  if (!Capacitor.isNativePlatform()) return;
  if (!userId || String(userId).startsWith('guest')) return;

  pushUserId = userId;
  const platform = Capacitor.getPlatform();
  const column = platform === 'ios' ? 'ios_push_token' : 'push_token';

  try {
    if (platform === 'android') await createNotificationChannel();

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return;

    if (!pushListenersReady) {
      pushListenersReady = true;

      await PushNotifications.addListener('registration', async (token) => {
        const uid = pushUserId;
        if (!uid || !token.value) return;
        await supabase.from('profiles').update({ [column]: null })
          .eq(column, token.value).neq('id', uid);
        const { error } = await supabase.from('profiles')
          .update({ [column]: token.value }).eq('id', uid);
        if (error) console.error('Erro para salvar token:', error.message);
      });

      await PushNotifications.addListener('registrationError', (e) => {
        console.error('Erro no registro de push:', e.error);
      });
    }

    await PushNotifications.register();
  } catch (err) {
    console.error('Erro ao configurar push:', err);
  }
}

export async function clearPushToken(userId) {
  if (!userId || !Capacitor.isNativePlatform()) return;
  const column = Capacitor.getPlatform() === 'ios' ? 'ios_push_token' : 'push_token';
  await supabase.from('profiles').update({ [column]: null }).eq('id', userId);
}

// ─── DARK MODE CSS ────────────────────────────────────────────────────────────
const injectDarkModeCSS = (isDark) => {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  let styleEl = document.getElementById('dm-override');
  if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'dm-override'; document.head.appendChild(styleEl); }
  styleEl.textContent = `
    *, *::before, *::after { transition: background-color 0.25s ease, border-color 0.25s ease, color 0.2s ease, box-shadow 0.25s ease !important; }
    :root { --c-bg:#f8fafc;--c-surface:#ffffff;--c-surface2:#f1f5f9;--c-border:#e2e8f0;--c-border2:#cbd5e1;--c-text:#0f172a;--c-text2:#475569;--c-muted:#94a3b8;--c-shadow:rgba(0,0,0,0.08);--c-shadow-xl:rgba(0,0,0,0.15); }
    [data-theme="dark"] { --c-bg:#0f172a;--c-surface:#1e293b;--c-surface2:#273548;--c-border:#334155;--c-border2:#475569;--c-text:#f1f5f9;--c-text2:#cbd5e1;--c-muted:#64748b;--c-shadow:rgba(0,0,0,0.4);--c-shadow-xl:rgba(0,0,0,0.6); }
    [data-theme="dark"] body{background-color:#0f172a!important}
    [data-theme="dark"] body{color:#e2e8f0}
    [data-theme="dark"] input,[data-theme="dark"] textarea,[data-theme="dark"] select{color:#f1f5f9!important;-webkit-text-fill-color:#f1f5f9}
    [data-theme="dark"] .bg-white h1:not([class*="text-"]),[data-theme="dark"] .bg-white h2:not([class*="text-"]),[data-theme="dark"] .bg-white h3:not([class*="text-"]){color:#f8fafc}
    [data-theme="dark"] .text-black{color:#f8fafc!important}
    [data-theme="dark"] .bg-white{background-color:#1e293b!important}
    [data-theme="dark"] .bg-slate-50{background-color:#0f172a!important}
    [data-theme="dark"] .bg-slate-100{background-color:#1e293b!important}
    [data-theme="dark"] .bg-slate-200{background-color:#273548!important}
    [data-theme="dark"] .text-slate-900{color:#f1f5f9!important}
    [data-theme="dark"] .text-slate-800{color:#e2e8f0!important}
    [data-theme="dark"] .text-slate-700{color:#cbd5e1!important}
    [data-theme="dark"] .text-slate-600{color:#c3cede!important}
    [data-theme="dark"] .text-slate-500{color:#aab8cb!important}
    [data-theme="dark"] .border-slate-100{border-color:#334155!important}
    [data-theme="dark"] .border-slate-200{border-color:#334155!important}
    [data-theme="dark"] .shadow-sm{box-shadow:0 1px 3px rgba(0,0,0,0.5)!important}
    [data-theme="dark"] .shadow-xl{box-shadow:0 20px 40px rgba(0,0,0,0.6)!important}
    [data-theme="dark"] .bg-amber-50{background-color:#1c1a0e!important}
    [data-theme="dark"] .bg-blue-50{background-color:#0c1929!important}
    [data-theme="dark"] .bg-green-50{background-color:#0a1f12!important}
    [data-theme="dark"] .bg-purple-50{background-color:#150d1f!important}
    [data-theme="dark"] .bg-red-50{background-color:#1f0d0d!important}
    [data-theme="dark"] input,[data-theme="dark"] select,[data-theme="dark"] textarea{background-color:#273548!important;color:#f1f5f9!important;border-color:#334155!important}
    [data-theme="dark"] input::placeholder,[data-theme="dark"] textarea::placeholder{color:#94a3b8!important}
    [data-theme="dark"] .text-slate-400{color:#a3b1c6!important}
    [data-theme="dark"] .text-slate-300{color:#8796ab!important}
    [data-theme="dark"] .border-slate-300{border-color:#475569!important}
    [data-theme="dark"] .bg-white\\/90{background-color:rgba(15,23,42,0.94)!important}
    [data-theme="dark"] .bg-blue-100{background-color:#1e3a5f!important}
    [data-theme="dark"] .bg-purple-100{background-color:#3b2160!important}
    [data-theme="dark"] .bg-amber-100{background-color:#4a3410!important}
    [data-theme="dark"] .bg-pink-100{background-color:#4c1d3a!important}
    [data-theme="dark"] .bg-green-100{background-color:#14432a!important}
    [data-theme="dark"] .text-blue-600,[data-theme="dark"] .text-blue-500{color:#7cb4ff!important}
    [data-theme="dark"] .text-purple-600{color:#d0a8ff!important}
    [data-theme="dark"] .text-amber-600,[data-theme="dark"] .text-amber-700{color:#fbbf24!important}
    [data-theme="dark"] .text-pink-600{color:#f9a8d4!important}
    [data-theme="dark"] .text-green-700{color:#6ee7a0!important}
    [data-theme="dark"] .border-blue-200{border-color:#2f5a9e!important}
    [data-theme="dark"] .border-purple-100,[data-theme="dark"] .border-purple-200{border-color:#6b46a8!important}
    [data-theme="dark"] .border-green-500{border-color:#22c55e!important}
    [data-theme="dark"] .shadow-blue-200{box-shadow:none!important}
    [data-theme="dark"] .onb .bg-slate-900{background-color:#2563eb!important;border-color:#60a5fa!important}
    [data-theme="dark"] .onb .border-slate-900{border-color:#60a5fa!important}
    [data-theme="dark"] .onb .bg-slate-900 .text-slate-300{color:#e0ecff!important}
    [data-theme="dark"] .onb .border-slate-100{border-color:#3b4a60!important}
    [data-theme="dark"] .onb .bg-slate-50 .bg-slate-50{background-color:#1e293b!important}
    [data-theme="dark"] .onb-bottom .text-slate-700{color:#f1f5f9!important}
    [data-theme="dark"] .onb-bottom .border-slate-200{border-color:#64748b!important}
    [data-theme="dark"] .onb-keep-white{background-color:#ffffff!important}
    .onb-link-text{color:#1e3a8a!important}
    [data-theme="dark"] .onb-keep-white.text-blue-700{color:#1d4ed8!important}
    [data-theme="dark"] .onb-keep-white.text-orange-600{color:#ea580c!important}
    @keyframes storyPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
    .story-ring-animated{animation:storyPulse 3s ease-in-out infinite}
    @keyframes goalPulse{0%,100%{box-shadow:0 0 0 0 rgba(251,191,36,0.4)}70%{box-shadow:0 0 0 12px rgba(251,191,36,0)}}
    .goal-pulse{animation:goalPulse 2s ease-in-out infinite}
  `;
};

// ─── TRAVA DE ZOOM / ROLAGEM (somente no app nativo) ──────────────────────────
let nativeLockApplied = false;
const applyNativeViewportLock = () => {
  if (!Capacitor.isNativePlatform() || nativeLockApplied) return;
  nativeLockApplied = true;

  // 1) Viewport sem zoom
  let meta = document.querySelector('meta[name="viewport"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'viewport';
    document.head.appendChild(meta);
  }
  meta.setAttribute(
    'content',
    'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
  );

  // 2) CSS: só rola na vertical + campos com 16px (evita o zoom ao focar)
  let el = document.getElementById('native-lock');
  if (!el) {
    el = document.createElement('style');
    el.id = 'native-lock';
    document.head.appendChild(el);
  }
  el.textContent = `
    html, body, #root {
      touch-action: pan-y;            /* só cima/baixo; também desliga zoom por toque duplo e pinça */
      overscroll-behavior-x: none;
      -webkit-text-size-adjust: 100%;
      text-size-adjust: 100%;
    }
    /* carrosséis horizontais (galeria, profissionais, categorias) continuam arrastando de lado */
    .overflow-x-auto { touch-action: pan-x pan-y; }

    /* iOS dá zoom em qualquer campo com fonte < 16px */
    input, select, textarea { font-size: 16px !important; }
  `;

  // 3) iOS: bloqueia o gesto de pinça (gesturestart é do WebKit)
  const stop = (e) => e.preventDefault();
  document.addEventListener('gesturestart', stop);
  document.addEventListener('gesturechange', stop);
  document.addEventListener('gestureend', stop);
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
};

// ─── CHAT DO PROFISSIONAL ───
const SupportChat = ({ user, isGuest, role = 'barber' }) => {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('support_messages').select('*').eq('barber_id', user.id).order('created_at', { ascending: true });
    if (error) console.error('Erro ao carregar suporte:', error);
    else setMsgs(data || []);
  };

  useEffect(() => {
    if (isGuest || !user?.id) return;
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [user?.id, isGuest]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    const { error } = await supabase.from('support_messages').insert([{
      barber_id: user.id,
      barber_name: user.name || (role === 'client' ? 'Cliente' : 'Profissional'),
      barber_phone: user.phone || null,
      sender_role: role,
      message: text.trim()
    }]);
    setSending(false);
    if (error) { alert('Erro ao enviar: ' + error.message); return; }
    setText('');
    load();
  };

  return (
    <section className="pb-6">
      <div className="flex items-center gap-2 mb-3">
        <MessageSquare size={16} className="text-purple-500"/>
        <h3 className="font-bold text-sm text-slate-900">Suporte — Falar com Administrador</h3>
      </div>
      {isGuest ? (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-center">
          <p className="text-xs text-amber-700 font-bold">Faça login para usar o suporte.</p>
        </div>
      ) : (
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
          {msgs.length > 0 && (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {msgs.map(m => (
                <div key={m.id} className="space-y-1.5">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] bg-purple-600 text-white rounded-2xl rounded-br-sm px-3 py-2">
                      <p className="text-xs whitespace-pre-wrap">{m.message}</p>
                      <p className="text-[9px] text-purple-200 mt-1 text-right">{new Date(m.created_at).toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                  {m.reply && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] bg-slate-100 text-slate-800 rounded-2xl rounded-bl-sm px-3 py-2">
                        <p className="text-[9px] font-black text-purple-600 mb-0.5">SUPORTE</p>
                        <p className="text-xs whitespace-pre-wrap">{m.reply}</p>
                        {m.replied_at && <p className="text-[9px] text-slate-400 mt-1">{new Date(m.replied_at).toLocaleString('pt-BR')}</p>}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleSend} className="space-y-3">
            <p className="text-[11px] text-slate-400 font-medium">
              Precisa de ajuda com o aplicativo ou quer relatar um problema? Escreva abaixo para o nosso time de suporte.
            </p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Digite sua dúvida ou mensagem aqui..."
              rows={3}
              maxLength={500}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs outline-none focus:border-purple-400 transition-colors resize-none font-medium text-slate-700"
            />
            <button type="submit" disabled={sending || !text.trim()}
              className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-purple-700 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all flex items-center justify-center gap-1.5">
              {sending ? 'Enviando...' : '✉ Enviar Mensagem'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
};

// ─── SUPORTE NO PAINEL ADM ───
const AdminSupport = () => {
  const [messages, setMessages] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);
  const selected = messages.find(m => m.id === selectedId) || null;

  const load = async () => {
    const { data, error } = await supabase.from('support_messages').select('*').order('created_at', { ascending: false });
    if (error) { console.error('Erro ao carregar suporte:', error); return; }
    setMessages(data || []);
  };

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);
  useEffect(() => { setReplyText(selected?.reply || ''); }, [selectedId]);

  const handleSaveReply = async () => {
    if (!selected || !replyText.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('support_messages').update({ reply: replyText.trim(), replied_at: new Date().toISOString() }).eq('id', selected.id);
    setSaving(false);
    if (error) { alert('Erro ao salvar: ' + error.message); return; }
    load();
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm('Excluir esta mensagem? Ela também some para o profissional.')) return;
    const { error } = await supabase.from('support_messages').delete().eq('id', selected.id);
    if (error) { alert('Erro ao excluir: ' + error.message); return; }
    setSelectedId(null);
    load();
  };

  const unread = messages.filter(m => !m.reply).length;

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-black text-white flex items-center gap-2"><MessageSquare size={20} className="text-blue-400"/> Central de Suporte</h2>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <p className="text-[10px] text-slate-400 font-bold">As mensagens ficam salvas até você excluir. A resposta que você escrever aparece para o profissional no chat dele. Use o WhatsApp para falar direto.</p>
      </div>
      {messages.length === 0
        ? <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center"><p className="text-slate-400">Nenhuma mensagem de suporte ainda.</p></div>
        : (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-black text-white text-sm">Mensagens ({messages.length})</h3>
                {unread > 0 && <span className="bg-red-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full">{unread} sem resposta</span>}
              </div>
              <div className="overflow-y-auto max-h-[500px]">
                {messages.map(msg => (
                  <button key={msg.id} onClick={() => setSelectedId(msg.id)}
                    className={`w-full text-left p-4 border-b border-slate-800 hover:bg-slate-800 transition-colors ${selectedId === msg.id ? 'bg-slate-800' : ''}`}>
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-white text-sm truncate">{msg.barber_name || 'Profissional'}{msg.sender_role === 'client' && <span className="ml-1.5 text-[9px] font-black bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded-full align-middle">CLIENTE</span>}</p>
                          {!msg.reply && <span className="w-1.5 h-1.5 bg-blue-400 rounded-full flex-shrink-0"/>}
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{msg.message}</p>
                        <p className="text-[9px] text-slate-600 mt-1">{new Date(msg.created_at).toLocaleString('pt-BR')}</p>
                      </div>
                      {msg.reply && <CheckSquare size={14} className="text-green-400 flex-shrink-0 mt-1"/>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              {selected ? (
                <>
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <div>
                      <p className="font-black text-white text-sm">{selected.barber_name}{selected.sender_role === 'client' ? ' · Cliente' : ' · Profissional'}</p>
                      <p className="text-[10px] text-slate-400">{new Date(selected.created_at).toLocaleString('pt-BR')}</p>
                    </div>
                    <button onClick={handleDelete} className="px-3 py-1.5 rounded-lg bg-red-900/40 text-red-400 text-[10px] font-black uppercase hover:bg-red-900/70 transition-colors">Excluir</button>
                  </div>
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                    <div className="bg-slate-800 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 font-bold mb-1">MENSAGEM DO PROFISSIONAL</p>
                      <p className="text-sm text-white whitespace-pre-wrap">{selected.message}</p>
                    </div>
                    {selected.reply && (
                      <div className="bg-blue-900/30 border border-blue-800 rounded-xl p-3">
                        <p className="text-[10px] text-blue-400 font-bold mb-1">SUA RESPOSTA (o profissional vê)</p>
                        <p className="text-sm text-white whitespace-pre-wrap">{selected.reply}</p>
                        <p className="text-[9px] text-slate-500 mt-1">{selected.replied_at && new Date(selected.replied_at).toLocaleString('pt-BR')}</p>
                      </div>
                    )}
                  </div>
                  <div className="p-4 border-t border-slate-800 space-y-2">
                    <textarea value={replyText} onChange={e => setReplyText(e.target.value)}
                      placeholder="Escreva sua resposta..." rows={3}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-colors resize-none placeholder-slate-500"/>
                    <div className="flex gap-2">
                      <button onClick={handleSaveReply} disabled={!replyText.trim() || saving}
                        className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all">
                        {saving ? <Loader2 size={14} className="animate-spin"/> : <><Reply size={14}/> Enviar Resposta</>}
                      </button>
                      {selected.barber_phone && (
                        <a href={`https://wa.me/55${String(selected.barber_phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${selected.barber_name}! Equipe Salão Digital aqui. `)}`}
                          target="_blank" rel="noopener noreferrer"
                          className="p-2.5 bg-green-700 text-white rounded-xl flex items-center justify-center hover:bg-green-600 transition-colors">
                          <Phone size={16}/>
                        </a>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center">
                  <div><MessageSquare size={32} className="text-slate-600 mx-auto mb-3"/><p className="text-slate-400 text-sm">Selecione uma mensagem para ver detalhes</p></div>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const generateSlug = (name, id) => {
  const normalized = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s]/g,'').trim().replace(/\s+/g,'-');
  return `${normalized}-${String(id).slice(-4)}`;
};
const PUBLIC_BASE_URL = (import.meta.env.VITE_PUBLIC_URL || 'https://salaodigital.onrender.com').replace(/\/$/, '');
const getBaseUrl = () => (Capacitor.isNativePlatform() ? PUBLIC_BASE_URL : window.location.origin);
const getPublicUrl = (slug) => `${getBaseUrl()}/${slug}`;
const applyPhoneMask = (value) => {
  const digits = value.replace(/\D/g,'').slice(0,11);
  if (digits.length<=2) return digits;
  if (digits.length<=7) return `(${digits.slice(0,2)}) ${digits.slice(2)}`;
  if (digits.length<=11) return `(${digits.slice(0,2)}) ${digits.slice(2,7)}-${digits.slice(7)}`;
  return `(${digits.slice(0,2)}) ${digits.slice(2,7)}-${digits.slice(7,11)}`;
};
const getPhoneDigits = (phone) => phone.replace(/\D/g,'');

// ─── MASTER SERVICES ──────────────────────────────────────────────────────────
const MASTER_SERVICES = [
  { id:1,name:'Corte Degradê',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'hair' },
  { id:2,name:'Barba Terapia',defaultPrice:40,duration:'30min',icon:<User size={20}/>,category:'beard' },
  { id:3,name:'Combo Completo',defaultPrice:80,duration:'1h 00min',icon:<Star size={20}/>,category:'combo' },
  { id:4,name:'Luzes / Platinado',defaultPrice:120,duration:'2h',icon:<Sparkles size={20}/>,category:'chemical' },
  { id:6,name:'Design Sobrancelhas',defaultPrice:35,duration:'30min',icon:<Eye size={20}/>,category:'eyebrow' },
  { id:7,name:'Nail design',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'nail' },
  { id:8,name:'Manicure/Pedicure',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'foot' },
  { id:9,name:'Limpeza facial',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'face' },
  { id:10,name:'Massagem e drenagem',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'dren' },
  { id:12,name:'Lash design',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'lash' },
  { id:13,name:'Micro Pig Sobrancelha',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'face' },
  { id:14,name:'Designer com Henna',defaultPrice:50,duration:'30min',icon:<Scissors size={20}/>,category:'face' },
];

const GLOBAL_TIME_SLOTS = [
  '08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30',
  '12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30',
  '16:00','16:30','17:00','17:30','18:00','18:30','19:00','19:30',
  '20:00','20:30','21:00','21:30','22:00'
];
const MONTH_NAMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const getDaysInMonth = (year,month) => new Date(year,month+1,0).getDate();
const formatDate = (year,month,day) => `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
const calculateDistance = (lat1,lon1,lat2,lon2) => {
  lat1=Number(lat1); lon1=Number(lon1); lat2=Number(lat2); lon2=Number(lon2);
  if (!lat1||!lon1||!lat2||!lon2) return null;
  const R=6371,dLat=(lat2-lat1)*(Math.PI/180),dLon=(lon2-lon1)*(Math.PI/180);
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*(Math.PI/180))*Math.cos(lat2*(Math.PI/180))*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
};
const formatDistance = (km) => {
  if (km === null || km === undefined || isNaN(km)) return null;
  if (km < 1) return `${Math.max(10, Math.round(km * 1000 / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
};

// ─── BADGES & RATINGS ─────────────────────────────────────────────────────────
const getBadges = (barber) => {
  const badges=[], services=barber.my_services||[], slots=barber.available_slots||{};
  const totalSlots=Object.values(slots).reduce((acc,arr)=>acc+(arr?.length||0),0);
  if (barber.plano_ativo) badges.push({label:'Pro',color:'bg-blue-600 text-white',icon:<Zap size={9}/>});
  if (services.length>=5) badges.push({label:'Especialista',color:'bg-purple-600 text-white',icon:<Award size={9}/>});
  if (totalSlots>=20) badges.push({label:'Vaga na agenda',color:'bg-green-600 text-white',icon:<Calendar size={9}/>});
  if (barber.avatar_url&&barber.address) badges.push({label:'Verificado',color:'bg-slate-900 text-white',icon:<Shield size={9}/>});
  return badges;
};

const BadgeList = ({ barber, small }) => {
  const badges=getBadges(barber);
  if (!badges.length) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {badges.map((b,i)=>(
        <span key={i} className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full font-bold ${small?'text-[8px]':'text-[9px]'} ${b.color}`}>
          {b.icon} {b.label}
        </span>
      ))}
    </div>
  );
};

const getBarberRating = (barber) => {
  if (Number(barber?.rating_count) > 0 && barber?.rating_avg != null) return Math.min(5, parseFloat(Number(barber.rating_avg).toFixed(1)));
  const badges=getBadges(barber);
  let score=3.5;
  if (barber.plano_ativo) score+=0.5;
  if (barber.avatar_url) score+=0.3;
  if (barber.address) score+=0.2;
  if ((barber.my_services||[]).length>=5) score+=0.3;
  if (badges.find(b=>b.label==='Verificado')) score+=0.2;
  return Math.min(5,parseFloat(score.toFixed(1)));
};

const StarRating = ({ rating }) => {
  const full=Math.floor(rating), half=rating%1>=0.5;
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({length:5},(_,i)=>(
        <svg key={i} width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M5 1l1.12 2.27 2.51.36-1.82 1.77.43 2.5L5 6.77l-2.24 1.13.43-2.5L1.37 3.63l2.51-.36z"
            fill={i<full?'#f59e0b':(i===full&&half?'url(#half)':'#e2e8f0')}
            stroke={i<full||(i===full&&half)?'#f59e0b':'#cbd5e1'} strokeWidth="0.5"/>
          {i===full&&half&&<defs><linearGradient id="half"><stop offset="50%" stopColor="#f59e0b"/><stop offset="50%" stopColor="#e2e8f0"/></linearGradient></defs>}
        </svg>
      ))}
    </div>
  );
};

const StoryRing = ({ rating, size=72, children, animate=false }) => {
  const pct=Math.min(1,rating/5), strokeW=3, r=(size-strokeW*2)/2, circ=2*Math.PI*r, offset=circ*(1-pct);
  const ringColor=rating>=4.5?'#f59e0b':rating>=4.0?'#3b82f6':rating>=3.5?'#10b981':'#94a3b8';
  const ratingBg=rating>=4.5?'bg-amber-500':rating>=4.0?'bg-blue-600':rating>=3.5?'bg-green-600':'bg-slate-500';
  return (
    <div className={`relative inline-flex items-center justify-center ${animate?'story-ring-animated':''}`} style={{width:size,height:size}}>
      <svg className="absolute inset-0" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={strokeW} opacity="0.4"/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={ringColor} strokeWidth={strokeW}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          transform={`rotate(-90 ${size/2} ${size/2})`} style={{filter:`drop-shadow(0 0 4px ${ringColor}88)`}}/>
      </svg>
      <div style={{width:size-strokeW*4,height:size-strokeW*4}} className="rounded-full overflow-hidden">{children}</div>
      <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 ${ratingBg} text-white rounded-full text-[8px] font-black px-1.5 py-0.5 shadow-lg border border-white leading-none whitespace-nowrap`}>
        ★ {rating}
      </div>
    </div>
  );
};

const DarkModeToggle = ({ isDark, onToggle }) => (
  <button onClick={onToggle} title={isDark?'Modo Claro':'Modo Escuro'} className="relative flex-shrink-0 transition-all active:scale-90" style={{width:34,height:34}}>
    <div className={`w-full h-full rounded-full border-2 flex items-center justify-center transition-all duration-500 shadow-md ${isDark?'bg-slate-800 border-slate-600':'bg-gradient-to-br from-yellow-100 to-amber-100 border-yellow-300 shadow-yellow-200'}`}>
      {isDark?<Moon size={15} className="text-blue-300"/>:<Sun size={15} className="text-yellow-500"/>}
    </div>
    <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white transition-all duration-500 ${isDark?'bg-blue-400':'bg-yellow-400'}`}/>
  </button>
);

// ─── GOAL CARD ────────────────────────────────────────────────────────────────
// ─── BOTTOM NAVIGATION (estilo Instagram) ─────────────────────────────────────
const BottomNavBar = ({ activeTab, setActiveTab, tabs, tabLabels, tabIcons, badges = {} }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-stretch z-30 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
    {tabs.map(tab => {
      const Icon = tabIcons[tab];
      const active = activeTab === tab;
      const badge = badges[tab];
      return (
        <button key={tab} onClick={() => setActiveTab(tab)}
          className={`relative flex-1 flex flex-col items-center justify-center gap-1 py-2.5 transition-all active:scale-95
            ${active ? 'text-slate-900' : 'text-slate-400'}`}>
          <div className="relative">
            <Icon size={20} strokeWidth={active ? 2.5 : 2}/>
            {badge > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[8px] font-black min-w-[14px] h-[14px] px-0.5 rounded-full flex items-center justify-center">
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </div>
          <span className={`text-[9px] uppercase tracking-tight ${active ? 'font-black' : 'font-bold'}`}>{tabLabels[tab]}</span>
          {active && <span className="absolute top-0 w-8 h-0.5 bg-slate-900 rounded-full"/>}
        </button>
      );
    })}
  </nav>
);

const ArcNavBar = ({ activeTab, setActiveTab, tabs, tabLabels, tabIcons, badges = {} }) => {
  const mid = (tabs.length - 1) / 2;
  return (
    <nav className="fixed left-0 right-0 bottom-0 z-30 pointer-events-none px-3"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
      <div className="max-w-md mx-auto flex items-end justify-between gap-2">
        {tabs.map((tab, i) => {
          const Icon = tabIcons[tab];
          const active = activeTab === tab;
          const badge = badges[tab];
          const dist = Math.abs(i - mid);
          const lift = dist === 0 ? 18 : dist <= 1 ? 8 : 0;
          const center = dist === 0;
          return (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`pointer-events-auto relative flex flex-col items-center justify-center gap-1 rounded-[22px] transition-all active:scale-90 shadow-[0_8px_24px_rgba(15,23,42,0.18)] border
                ${center ? 'w-[72px] h-[72px]' : 'flex-1 h-[58px]'}
                ${active
                  ? (center ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900 text-white border-slate-800')
                  : (center ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-white text-slate-500 border-slate-100')}`}
              style={{ transform: `translateY(-${lift}px)` }}>
              <div className="relative">
                <Icon size={center ? 24 : 19} strokeWidth={active ? 2.5 : 2}/>
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 bg-red-500 text-white text-[8px] font-black min-w-[15px] h-[15px] px-0.5 rounded-full flex items-center justify-center border-2 border-white">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </div>
              <span className={`text-[9px] uppercase tracking-tight ${active ? 'font-black' : 'font-bold'}`}>{tabLabels[tab]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

const GoalCard = ({ totalAppointments, slug, isGuest }) => {
  const META_GOAL=30, progress=Math.min(100,Math.round((totalAppointments/META_GOAL)*100)), achieved=totalAppointments>=META_GOAL, remaining=META_GOAL-totalAppointments;
  const publicUrl=getPublicUrl(slug||'profissional');
  const qrCodeUrl=`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(publicUrl)}&bgcolor=fffbeb&color=92400e&margin=4&qzone=1`;
  const SUPPORT_WHATSAPP='5541992931394';
  return (
    <div className={`rounded-3xl border-2 overflow-hidden transition-all ${achieved?'border-amber-400 shadow-xl shadow-amber-100':'border-slate-200 bg-white shadow-sm'}`}>
      <div className={`p-4 flex items-center gap-3 ${achieved?'bg-gradient-to-r from-amber-400 to-orange-400':'bg-white'}`}>
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${achieved?'bg-white/20':'bg-amber-100'}`}>
          {achieved?<Gift size={20} className="text-white"/>:<Award size={20} className="text-amber-500"/>}
        </div>
        <div className="flex-1">
          <p className={`font-black text-sm ${achieved?'text-white':'text-slate-900'}`}>Meta dos {META_GOAL} Atendimentos</p>
          <p className={`text-[10px] font-bold ${achieved?'text-white/80':'text-slate-400'}`}>{achieved?'🎉 Parabéns! Você desbloqueou recompensas!':'Complete e ganhe prêmios exclusivos!'}</p>
        </div>
        {achieved&&<span className="text-white text-xl">🏆</span>}
      </div>
      <div className="p-4 bg-white space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-slate-500">Progresso</span>
            <span className="text-[10px] font-black text-slate-900">{totalAppointments}/{META_GOAL}</span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden relative">
            <div className={`h-full rounded-full transition-all duration-1000 ${achieved?'bg-gradient-to-r from-amber-400 to-orange-400':'bg-gradient-to-r from-blue-400 to-blue-600'} ${achieved?'goal-pulse':''}`} style={{width:`${progress}%`}}/>
            {[25,50,75].map(pct=><div key={pct} className="absolute top-0 bottom-0 w-0.5 bg-white/50" style={{left:`${pct}%`}}/>)}
          </div>
          {!achieved&&<p className="text-[9px] text-slate-400 mt-1 text-center">Faltam {remaining} atendimento{remaining!==1?'s':''} para desbloquear!</p>}
        </div>
        <div className={`rounded-2xl p-3 border ${achieved?'bg-amber-50 border-amber-200':'bg-slate-50 border-slate-100'}`}>
          <p className={`text-[9px] font-black uppercase tracking-widest mb-2 ${achieved?'text-amber-600':'text-slate-400'}`}>Recompensas ao atingir</p>
          <div className="grid grid-cols-2 gap-2">
            {[{icon:'📱',title:'5 Tags NFC',sub:'Cartao aproximacao personalizado'},{icon:'🖨️',title:'QR Code Personalizado',sub:'Com seu link'}].map((r,i)=>(
              <div key={i} className={`rounded-xl p-2.5 text-center border ${achieved?'bg-white border-amber-200':'bg-white border-slate-200 opacity-50'}`}>
                <p className="text-xl mb-1">{r.icon}</p>
                <p className="text-[9px] font-black text-slate-700 leading-tight">{r.title}</p>
                <p className="text-[8px] text-slate-400 mt-0.5">{r.sub}</p>
              </div>
            ))}
          </div>
        </div>
        {achieved&&!isGuest&&(
          <div className="space-y-3">
            <div className="flex flex-col items-center bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-3">Seu QR Code Exclusivo</p>
              <img src={qrCodeUrl} alt="QR Code" className="w-36 h-36 rounded-2xl border-4 border-amber-200 shadow-lg" onError={e=>{e.target.style.display='none'}}/>
              <p className="text-[9px] text-amber-600 font-bold mt-2 text-center break-all">{publicUrl}</p>
            </div>
            <a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`Olá! Atingi a meta de ${META_GOAL} atendimentos no Salão Digital! Gostaria de resgatar minhas recompensas.\n\nMeu link: ${publicUrl}`)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3.5 bg-green-500 text-white rounded-xl font-black text-sm active:scale-95 transition-all shadow-lg shadow-green-100">
              <Phone size={15}/> Resgatar Prêmio no WhatsApp
            </a>
          </div>
        )}
        {achieved&&isGuest&&<div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center"><p className="text-xs text-amber-700 font-bold">Faça login para resgatar seus prêmios!</p></div>}
      </div>
    </div>
  );
};


// ─── SIMPLE BAR CHART ─────────────────────────────────────────────────────────
const SimpleBarChart = ({ data, color='#3b82f6', height=80 }) => {
  const max=Math.max(...data.map(d=>d.value),1);
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{height}}>
        {data.map((d,i)=>(
          <div key={i} className="flex-1 flex flex-col items-center justify-end gap-0.5">
            <span className="text-[8px] font-black text-slate-500">{d.value>0?d.value:''}</span>
            <div className="w-full rounded-t-lg transition-all duration-700"
              style={{height:`${Math.max((d.value/max)*(height-20),d.value>0?4:0)}px`,backgroundColor:color,opacity:0.7+0.3*(d.value/max)}}/>
          </div>
        ))}
      </div>
      <div className="flex gap-1.5 mt-1">
        {data.map((d,i)=><div key={i} className="flex-1 text-center text-[8px] text-slate-400 font-bold truncate">{d.label}</div>)}
      </div>
    </div>
  );
};

// ─── ADMIN PIE CHART ──────────────────────────────────────────────────────────
const AdminPieChart = ({ data = [] }) => {
  const COLORS = ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444','#06b6d4','#84cc16','#f97316','#ec4899','#6366f1'];
  const total = data.reduce((acc,d)=>acc+d.value,0);
  if (!data.length||total===0) return <div className="text-center text-slate-400 text-xs py-8">Sem dados suficientes</div>;
  const cx=80, cy=80, r=65, innerR=30;
  const toRad=(deg)=>(deg-90)*Math.PI/180;
  const polar=(angle)=>({x:cx+r*Math.cos(toRad(angle)),y:cy+r*Math.sin(toRad(angle))});
  let cur=0;
  const slices=data.map((d,i)=>{
    const angle=(d.value/total)*360;
    const start=polar(cur), end=polar(cur+angle);
    const large=angle>180?1:0;
    const path=angle>=359.99
      ? `M ${cx} ${cy-r} A ${r} ${r} 0 1 1 ${cx-0.01} ${cy-r} Z`
      : `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y} Z`;
    cur+=angle;
    return {...d,path,pct:Math.round((d.value/total)*100),color:d.color||COLORS[i%COLORS.length]};
  });
  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 160 160" width={160} height={160}>
        {slices.map((s,i)=><path key={i} d={s.path} fill={s.color} stroke="white" strokeWidth={2}/>)}
        <circle cx={cx} cy={cy} r={innerR} fill="white"/>
        <text x={cx} y={cy-4} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#64748b">TOTAL</text>
        <text x={cx} y={cy+10} textAnchor="middle" fontSize={13} fontWeight="900" fill="#0f172a">{total}</text>
      </svg>
      <div className="grid grid-cols-2 gap-1.5 w-full max-w-xs">
        {slices.map((s,i)=>(
          <div key={i} className="flex items-center gap-1.5 min-w-0">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{backgroundColor:s.color}}/>
            <span className="text-[9px] font-bold text-slate-600 truncate">{s.label}</span>
            <span className="text-[9px] font-black text-slate-900 ml-auto flex-shrink-0">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/// ════════════════════════════════════════════════════════════════════════════
// ADMIN — Salão Digital (v2)
// Substitui o bloco "AdminDashboard" inteiro do App.jsx.
// Mantém: SimpleBarChart, AdminPieChart, AdminSupport, getBarberRating, StarRating.
// Não precisa de import novo (usa só ícones que o arquivo já importa).
// ════════════════════════════════════════════════════════════════════════════

const fmtLastSeen = (ts) => {
  if (!ts) return { txt: 'nunca registrado', dias: 9999 };
  const ms = Date.now() - new Date(ts).getTime();
  const dias = Math.floor(ms / 86400000);
  if (ms < 3600000) return { txt: 'agora há pouco', dias: 0 };
  if (dias < 1) return { txt: `há ${Math.floor(ms / 3600000)}h`, dias: 0 };
  if (dias === 1) return { txt: 'ontem', dias };
  return { txt: `há ${dias} dias`, dias };
};
const LastSeenBadge = ({ ts }) => {
  const { txt, dias } = fmtLastSeen(ts);
  const cls = dias <= 2 ? 'bg-green-900/50 text-green-400' : dias <= 7 ? 'bg-amber-900/50 text-amber-400' : 'bg-red-900/50 text-red-400';
  return <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${cls}`}>👁 {txt === 'nunca registrado' ? 'último acesso: sem registro' : `entrou ${txt}`}</span>;
};

const ADMIN_PROFILE_COLUMNS =
  'id,name,phone,role,avatar_url,is_visible,featured_rank,admin_tags,created_at,' +
  'plano_ativo,address,my_services,available_slots,push_token,ios_push_token,onboarding_done,email,broadcast_blocked,membro_fundador,last_seen_at';

const adminBeep = () => {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const ctx = new C(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, 250);
  } catch (_) {}
};

const PUSH_STATUS = {
  pendente: { l: 'PENDENTE', c: 'bg-orange-900/50 text-orange-400 border-orange-800' },
  enviado:  { l: 'ENVIADO',  c: 'bg-green-900/50 text-green-400 border-green-800' },
  recusado: { l: 'RECUSADO', c: 'bg-red-900/50 text-red-400 border-red-800' },
};

// ─── CENTRAL DE NOTIFICAÇÕES PUSH ─────────────────────────────────────────────
const AdminPushCenter = ({ allProfiles, allAppointments, pushRequests, adminSettings, reload, invokeAdmin, flash }) => {
  const [tab, setTab] = useState('queue'); // queue | compose | alerts
  const [edits, setEdits] = useState({});
  const [busyId, setBusyId] = useState(null);

  // Compor
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audType, setAudType] = useState('all_clients');
  const [audBarber, setAudBarber] = useState('');
  const [sending, setSending] = useState(false);

  // Alertas no iPhone do admin
  const [alertPhone, setAlertPhone] = useState('');
  const [savingAlert, setSavingAlert] = useState(false);

  const barbers = allProfiles.filter(p => p.role === 'barber');
  const adminProfileId = adminSettings.admin_profile_id || '';
  const adminProfile = allProfiles.find(p => String(p.id) === String(adminProfileId));
  const hasToken = (p) => !!(p?.push_token || p?.ios_push_token);

  const barberLog = pushRequests.filter(r => r.barber_id).slice(0, 200);
  const toggleBlock = async (prof) => {
    const nv = !prof.broadcast_blocked;
    if (nv && !window.confirm(`Bloquear ${prof.name} de enviar avisos?`)) return;
    setBusyId(prof.id);
    const { error } = await supabase.from('profiles').update({ broadcast_blocked: nv }).eq('id', prof.id);
    setBusyId(null);
    if (error) { alert('Erro: ' + error.message); return; }
    flash(nv ? `🚫 ${prof.name} bloqueado` : `✅ ${prof.name} desbloqueado`);
    reload();
  };

  // Estimativa (o número real é calculado no servidor)
  const estimateForBarber = (barberId) => {
    const ids = new Set(allAppointments.filter(a => String(a.barber_id) === String(barberId) && a.client_id).map(a => String(a.client_id)));
    const withApp = allProfiles.filter(p => ids.has(String(p.id)) && hasToken(p)).length;
    return { clients: ids.size, withApp };
  };
  const estimateAll = (role) => {
    const list = allProfiles.filter(p => p.role === role);
    return { clients: list.length, withApp: list.filter(hasToken).length };
  };

  const sendCompose = async () => {
    const t = title.trim(), b = body.trim();
    if (!t || !b) { alert('Preencha título e mensagem.'); return; }
    if (audType === 'barber_clients' && !audBarber) { alert('Escolha o profissional.'); return; }
    const label = audType === 'all_clients' ? 'TODOS os clientes'
      : audType === 'all_barbers' ? 'TODOS os profissionais'
      : `os clientes de ${barbers.find(x => String(x.id) === String(audBarber))?.name || 'profissional'}`;
    if (!window.confirm(`Enviar para ${label}?`)) return;
    setSending(true);
    try {
      const res = await invokeAdmin('send-push', { title: t, body: b, audience: { type: audType, barber_id: audBarber || null } });
      flash(`✅ Enviado para ${res.sent || 0} aparelho(s)`);
      setTitle(''); setBody('');
      reload();
    } catch (err) { alert('Erro ao enviar: ' + err.message); }
    setSending(false);
  };

  const saveAlertProfile = async () => {
    const digits = alertPhone.replace(/\D/g, '');
    if (digits.length < 10) { alert('Digite o telefone da sua conta no app.'); return; }
    const found = allProfiles.find(p => String(p.phone || '').replace(/\D/g, '') === digits);
    if (!found) { alert('Não achei nenhuma conta com esse telefone. Crie/entre com ela no app do iPhone primeiro.'); return; }
    setSavingAlert(true);
    const { error } = await supabase.from('admin_settings').upsert({ key: 'admin_profile_id', value: String(found.id) });
    setSavingAlert(false);
    if (error) { alert('Erro: ' + error.message); return; }
    setAlertPhone('');
    flash(`Alertas ligados na conta de ${found.name}`);
    reload();
  };

  const testAlert = async () => {
    try {
      const res = await invokeAdmin('send-push', {
        title: '🔔 Teste do Admin', body: 'Se você viu isso no iPhone, está tudo certo!', audience: { type: 'admin' },
      });
      if (!res.sent) alert('Nenhum aparelho recebeu. Abra o app no iPhone, aceite as notificações e entre na conta ligada.');
      else flash('Teste enviado ✅');
    } catch (err) { alert('Erro: ' + err.message); }
  };

  const unlinkAlert = async () => {
    if (!window.confirm('Desligar os alertas no iPhone?')) return;
    await supabase.from('admin_settings').delete().eq('key', 'admin_profile_id');
    reload();
  };

  const estimate = audType === 'all_clients' ? estimateAll('client')
    : audType === 'all_barbers' ? estimateAll('barber')
    : audBarber ? estimateForBarber(audBarber) : null;

  const TABS = [
    { id: 'queue', label: 'Avisos enviados' },
    { id: 'compose', label: 'Enviar' },
    { id: 'alerts', label: 'Meu iPhone' },
  ];

  const inputCls = 'w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-colors placeholder-slate-500';

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-black text-white flex items-center gap-2"><Bell size={20} className="text-blue-400"/> Central de Notificações</h2>

      <div className="grid grid-cols-3 gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-tight transition-all ${tab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'queue' && (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400">Os profissionais enviam avisos direto, sem aprovação, com limite semanal. Aqui você acompanha tudo e pode bloquear quem abusar.</p>
          {barberLog.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-slate-400 text-sm">Nenhum aviso enviado por profissionais ainda.</p>
            </div>
          ) : barberLog.map(r => {
            const st = PUSH_STATUS[r.status] || PUSH_STATUS.pendente;
            const prof = allProfiles.find(p => String(p.id) === String(r.barber_id));
            const blocked = !!prof?.broadcast_blocked;
            return (
              <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-black text-white text-sm truncate">{r.barber_name || prof?.name || 'Profissional'}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(r.sent_at || r.created_at).toLocaleString('pt-BR')}
                      {r.status === 'enviado' && ` · ${r.recipients ?? '?'} cliente(s) · ${r.sent_count || 0} aparelho(s)`}
                    </p>
                  </div>
                  <span className={`text-[8px] font-black px-2 py-0.5 rounded-full border flex-shrink-0 ${st.c}`}>{st.l}</span>
                </div>
                <div className="bg-slate-800 rounded-xl p-3">
                  <p className="text-xs font-black text-white">{r.title}</p>
                  <p className="text-xs text-slate-300 whitespace-pre-wrap">{r.body}</p>
                </div>
                {prof && (
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-black ${blocked ? 'text-red-400' : 'text-slate-500'}`}>{blocked ? '🚫 Bloqueado para avisos' : ''}</span>
                    <button onClick={() => toggleBlock(prof)} disabled={busyId === prof.id}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black border disabled:opacity-50 ${blocked ? 'bg-green-900/40 text-green-400 border-green-800' : 'bg-red-900/40 text-red-400 border-red-800'}`}>
                      {blocked ? 'Desbloquear' : 'Bloquear profissional'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── ENVIAR DIRETO ── */}
      {tab === 'compose' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Para quem</label>
            <select value={audType} onChange={e => setAudType(e.target.value)} className={inputCls}>
              <option value="all_clients">Todos os clientes</option>
              <option value="all_barbers">Todos os profissionais</option>
              <option value="barber_clients">Clientes de um profissional</option>
            </select>
          </div>
          {audType === 'barber_clients' && (
            <select value={audBarber} onChange={e => setAudBarber(e.target.value)} className={inputCls}>
              <option value="">Escolha o profissional</option>
              {barbers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-[10px] font-black text-slate-400 uppercase">Título</label>
              <span className="text-[10px] text-slate-500 font-bold">{title.length}/50</span>
            </div>
            <input value={title} maxLength={50} onChange={e => setTitle(e.target.value)} placeholder="Ex: Promoção de sexta 💈" className={inputCls}/>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-[10px] font-black text-slate-400 uppercase">Mensagem</label>
              <span className="text-[10px] text-slate-500 font-bold">{body.length}/140</span>
            </div>
            <textarea value={body} maxLength={140} rows={3} onChange={e => setBody(e.target.value)} placeholder="Texto curto e direto" className={`${inputCls} resize-none`}/>
          </div>
          {estimate && (
            <p className="text-[10px] text-slate-400 font-bold">Alcance estimado: {estimate.withApp} de {estimate.clients} com o app e notificações ligadas</p>
          )}
          <button onClick={sendCompose} disabled={sending || !title.trim() || !body.trim()}
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all">
            {sending ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>} Enviar agora
          </button>
        </div>
      )}

      {/* ── ALERTAS NO MEU IPHONE ── */}
      {tab === 'alerts' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-black text-white">📱 Receber alertas no iPhone</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Você é avisado quando um profissional <b className="text-slate-200">pedir um push</b> ou <b className="text-slate-200">mandar uma mensagem de suporte</b>.
              Instale o app Salão Digital no iPhone, entre com uma conta sua, aceite as notificações e ligue essa conta aqui.
            </p>
            {adminProfile ? (
              <div className="p-3 bg-green-950/40 border border-green-800 rounded-xl">
                <p className="text-xs font-black text-green-400">✅ Ligado em: {adminProfile.name}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {hasToken(adminProfile) ? 'Aparelho registrado e pronto para receber.' : '⚠️ Essa conta ainda não registrou um aparelho. Abra o app no iPhone e aceite as notificações.'}
                </p>
                <div className="flex gap-2 mt-3">
                  <button onClick={testAlert} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-[11px] font-black">Enviar teste</button>
                  <button onClick={unlinkAlert} className="px-3 py-2 bg-slate-800 text-slate-400 rounded-lg text-[11px] font-black">Desligar</button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <input value={alertPhone} onChange={e => setAlertPhone(applyPhoneMask(e.target.value))} placeholder="Telefone da sua conta no app" inputMode="tel" className={inputCls}/>
                <button onClick={saveAlertProfile} disabled={savingAlert}
                  className="px-4 bg-blue-600 text-white rounded-xl text-xs font-black disabled:opacity-50 whitespace-nowrap">
                  {savingAlert ? '...' : 'Ligar'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
const AdminDashboard = () => {
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'robots'; document.head.appendChild(meta); }
    meta.content = 'noindex, nofollow';
    document.title = 'Admin — Salão Digital';
    return () => { meta.content = 'index, follow'; };
  }, []);

  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('sd_admin_session') === 'true');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('financial');
  const [allProfiles, setAllProfiles] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [supportMessages, setSupportMessages] = useState([]);
  const [pushRequests, setPushRequests] = useState([]);
  const [chatMsgs, setChatMsgs] = useState([]);
  const [admSearch, setAdmSearch] = useState('');
  const [admStatus, setAdmStatus] = useState('all');
  const [admChat, setAdmChat] = useState(null);
  const [adminSettings, setAdminSettings] = useState({});
  const [dataLoading, setDataLoading] = useState(false);
  const [tagInputs, setTagInputs] = useState({});
  const [profSortAusentes, setProfSortAusentes] = useState(false);
  const [savingTags, setSavingTags] = useState({});
  const [toast, setToast] = useState('');
  const [nuType, setNuType] = useState('all');
  const [nuWeek, setNuWeek] = useState(0);
  const [nuOnlyWeek, setNuOnlyWeek] = useState(true);
  const [pushSending, setPushSending] = useState(false);
  const [pushResult, setPushResult] = useState('');
  const toastTimer = useRef(null);

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5000);
  }, []);

  const fetchAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [pRes, aRes, sRes, prRes, setRes] = await Promise.all([
        supabase.from('profiles').select(ADMIN_PROFILE_COLUMNS),
        supabase.from('appointments').select('*').order('created_at', { ascending: false }).limit(3000),
        supabase.from('support_messages').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('push_requests').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('admin_settings').select('key,value'),
      ]);
      if (pRes.data) setAllProfiles(pRes.data);
      if (aRes.data) setAllAppointments(aRes.data);
      if (sRes.data) setSupportMessages(sRes.data);
      if (prRes.data) setPushRequests(prRes.data);
      if (setRes.data) setAdminSettings(Object.fromEntries(setRes.data.map(r => [r.key, r.value])));
      if (pRes.error) console.error('profiles:', pRes.error.message);
      // Conversas profissional ↔ cliente
      try { const cRes = await supabase.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(2000); if (cRes.data) setChatMsgs(cRes.data); } catch (_) {}
      // Se o banco bloqueou a leitura direta (RLS), usa a função segura do admin
      if (pRes.error || !(pRes.data || []).length || aRes.error) {
        try {
          const cred = JSON.parse(sessionStorage.getItem('sd_admin_cred') || 'null');
          if (cred?.u) {
            const { data, error } = await supabase.rpc('admin_get_all', { p_user: cred.u, p_pass: cred.p });
            if (!error && data) {
              setAllProfiles(data.profiles || []); setAllAppointments(data.appointments || []);
              if (data.support_messages) setSupportMessages(data.support_messages);
              if (data.chat_messages) setChatMsgs(data.chat_messages);
            }
          }
        } catch (_) {}
      }
      if (prRes.error) console.warn('push_requests (rode o SQL admin_push.sql):', prRes.error.message);
    } catch (e) { console.error(e); }
    setDataLoading(false);
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetchAllData();
    const channel = supabase.channel('admin-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => fetchAllData())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, (p) => {
        adminBeep(); flash(`💬 Nova mensagem de ${p.new?.barber_name || 'profissional'}`); fetchAllData();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'support_messages' }, () => fetchAllData())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'push_requests' }, (p) => {
        flash(`🔔 ${p.new?.barber_name || 'Profissional'} enviou um aviso`); fetchAllData();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'push_requests' }, () => fetchAllData())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [isLoggedIn, fetchAllData, flash]);

  const handleLogin = async () => {
    if (!loginUser.trim() || !loginPass.trim()) { setLoginError('Preencha usuário e senha.'); return; }
    setLoginLoading(true); setLoginError('');
    try {
      const { data, error } = await supabase.rpc('admin_login', { p_user: loginUser.trim(), p_pass: loginPass.trim() });
      if (error) setLoginError('Erro: ' + error.message);
      else if (data === true) {
        localStorage.setItem('sd_admin_session', 'true');
        // as funções de envio conferem usuário/senha de novo no servidor (fica só nesta aba)
        try { sessionStorage.setItem('sd_admin_cred', JSON.stringify({ u: loginUser.trim(), p: loginPass.trim() })); } catch (_) {}
        setIsLoggedIn(true);
      } else setLoginError('Usuário ou senha incorretos.');
    } catch (e) { setLoginError('Erro de conexão: ' + e.message); }
    setLoginLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('sd_admin_session');
    try { sessionStorage.removeItem('sd_admin_cred'); } catch (_) {}
    setIsLoggedIn(false);
  };

  // Chama uma Edge Function enviando as credenciais do admin (o servidor valida)
  const invokeAdmin = useCallback(async (fn, payload) => {
    let cred = null;
    try { cred = JSON.parse(sessionStorage.getItem('sd_admin_cred') || 'null'); } catch (_) {}
    if (!cred) {
      const u = window.prompt('Confirme o usuário do admin:');
      const p = u ? window.prompt('Senha do admin:') : null;
      if (!u || !p) throw new Error('Cancelado');
      cred = { u: u.trim(), p: p.trim() };
      try { sessionStorage.setItem('sd_admin_cred', JSON.stringify(cred)); } catch (_) {}
    }
    const { data, error } = await supabase.functions.invoke(fn, { body: { ...payload, admin_user: cred.u, admin_pass: cred.p } });
    if (error) {
      let msg = error.message;
      try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch (_) {}
      if (/credenciais|unauthorized/i.test(msg)) { try { sessionStorage.removeItem('sd_admin_cred'); } catch (_) {} }
      throw new Error(msg);
    }
    if (data?.error) throw new Error(data.error);
    return data || {};
  }, []);

  const handleSaveTags = async (profileId, tags) => {
    setSavingTags(p => ({ ...p, [profileId]: true }));
    try {
      const tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean);
      const { error } = await supabase.from('profiles').update({ admin_tags: tagsArray }).eq('id', profileId);
      if (error) throw error;
      setAllProfiles(prev => prev.map(p => p.id === profileId ? { ...p, admin_tags: tagsArray } : p));
    } catch (e) { alert('Erro: ' + e.message); }
    setSavingTags(p => ({ ...p, [profileId]: false }));
  };

  const handleSetFeatured = async (profileId, rank) => {
    try {
      if (rank !== null) {
        const existing = allProfiles.find(p => p.featured_rank === rank && p.id !== profileId);
        if (existing) await supabase.from('profiles').update({ featured_rank: null }).eq('id', existing.id);
      }
      const { error } = await supabase.from('profiles').update({ featured_rank: rank }).eq('id', profileId);
      if (error) throw error;
      setAllProfiles(prev => prev.map(p => {
        if (p.id === profileId) return { ...p, featured_rank: rank };
        if (rank !== null && p.featured_rank === rank) return { ...p, featured_rank: null };
        return p;
      }));
    } catch (e) { alert('Erro: ' + e.message); }
  };

  const handleToggleVisibility = async (profileId, currentValue) => {
    try {
      const { error } = await supabase.from('profiles').update({ is_visible: !currentValue }).eq('id', profileId);
      if (error) throw error;
      setAllProfiles(prev => prev.map(p => p.id === profileId ? { ...p, is_visible: !currentValue } : p));
    } catch (e) { alert('Erro: ' + e.message); }
  };

  const handleDeleteProfile = async (profileId, profileName) => {
    if (!window.confirm(`Excluir a conta de "${profileName}"? Esta ação é irreversível.`)) return;
    try {
      await supabase.from('appointments').delete().or(`barber_id.eq.${profileId},client_id.eq.${profileId}`);
      const { error } = await supabase.from('profiles').delete().eq('id', profileId);
      if (error) throw error;
      setAllProfiles(prev => prev.filter(p => p.id !== profileId));
      alert('Conta excluída com sucesso.');
    } catch (e) { alert('Erro ao excluir: ' + e.message); }
  };

  // ── DERIVED DATA ──
  const barbers = allProfiles.filter(p => p.role === 'barber');
  const clients = allProfiles.filter(p => p.role === 'client');
  const confirmedApps = allAppointments.filter(a => a.status === 'confirmed');
  const pendingApps = allAppointments.filter(a => a.status === 'pending');
  const totalRevenue = confirmedApps.reduce((acc, a) => acc + (Number(a.price) || 0), 0);
  const avgTicket = confirmedApps.length > 0 ? (totalRevenue / confirmedApps.length).toFixed(2) : 0;

  const monthlyRevenue = useMemo(() => {
    const months = {};
    confirmedApps.forEach(a => {
      if (!a.date) return;
      const [y, m] = a.date.split('-');
      const key = `${y}-${m}`;
      months[key] = (months[key] || 0) + (Number(a.price) || 0);
    });
    return Object.entries(months).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([k, v]) => ({
      label: MONTH_NAMES[parseInt(k.split('-')[1]) - 1]?.slice(0, 3) || k, value: v,
    }));
  }, [confirmedApps]);

  const revenuePerBarber = useMemo(() => {
    const map = {};
    confirmedApps.forEach(a => {
      const b = barbers.find(br => String(br.id) === String(a.barber_id));
      if (!b) return;
      if (!map[b.id]) map[b.id] = { name: b.name, revenue: 0, count: 0 };
      map[b.id].revenue += (Number(a.price) || 0);
      map[b.id].count++;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [confirmedApps, barbers]);

  const serviceDistribution = useMemo(() => {
    const map = {};
    allAppointments.forEach(a => {
      if (!a.service_name || /\(continuação\)$/.test(a.service_name)) return;
      map[a.service_name] = (map[a.service_name] || 0) + 1;
    });
    return Object.entries(map).sort(([, a], [, b]) => b - a).slice(0, 8).map(([label, value]) => ({ label, value }));
  }, [allAppointments]);

  const appsByDay = useMemo(() => {
    const days = Array(7).fill(0);
    allAppointments.forEach(a => { if (a.date) days[new Date(a.date + 'T00:00:00').getDay()]++; });
    return ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((label, i) => ({ label, value: days[i] }));
  }, [allAppointments]);

  const sevenDaysAgo = localISO(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const lastDateOf = (apps) => apps.reduce((m, a) => (a.date && a.date > m ? a.date : m), '');

  const inactiveBarbers = useMemo(() => barbers.filter(b => {
    const last = lastDateOf(allAppointments.filter(a => String(a.barber_id) === String(b.id) && a.status === 'confirmed'));
    return !last || last < sevenDaysAgo;
  }), [barbers, allAppointments, sevenDaysAgo]);

  const inactiveClients = useMemo(() => clients.filter(c => {
    const last = lastDateOf(allAppointments.filter(a => String(a.client_id) === String(c.id)));
    return !last || last < sevenDaysAgo;
  }), [clients, allAppointments, sevenDaysAgo]);

  const newThisWeek = allProfiles.filter(p => p.created_at && p.created_at > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
  const unreadSupport = supportMessages.filter(m => !m.reply).length;
  const pendingPush = 0;

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3 shadow-2xl">
              <Settings size={32} className="text-white"/>
            </div>
            <h1 className="text-2xl font-black text-white italic">SALÃO<span className="text-blue-500">DIGITAL</span></h1>
            <p className="text-slate-400 text-sm mt-1 font-bold">Painel Administrativo</p>
          </div>
          <div className="bg-slate-800 rounded-3xl p-8 shadow-2xl border border-slate-700">
            <h2 className="text-white font-black text-lg mb-6 text-center">Acesso Restrito</h2>
            {loginError && <div className="mb-4 p-3 bg-red-900/50 border border-red-700 text-red-300 text-xs font-bold rounded-xl">{loginError}</div>}
            <div className="space-y-3">
              <input type="text" value={loginUser} onChange={e => setLoginUser(e.target.value)} placeholder="Usuário"
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-500 transition-colors placeholder-slate-400"/>
              <input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} placeholder="Senha"
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-500 transition-colors placeholder-slate-400"/>
              <button onClick={handleLogin} disabled={loginLoading}
                className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50">
                {loginLoading ? <Loader2 size={18} className="animate-spin"/> : 'Entrar'}
              </button>
            </div>
          </div>
          <p className="text-center text-slate-600 text-[10px] mt-6 font-bold uppercase tracking-widest">Acesso não autorizado é proibido</p>
        </div>
      </div>
    );
  }

  const NAV = [
    { id: 'financial', label: 'Financeiro', icon: <DollarSign size={16}/> },
    { id: 'newusers', label: 'Novos Usuários', icon: <UserPlus size={16}/> },
    { id: 'banners', label: 'Banners', icon: <Image size={16}/> },
    { id: 'operations', label: 'Operações', icon: <BarChart2 size={16}/> },
    { id: 'crm', label: 'CRM', icon: <Users size={16}/> },
    { id: 'realtime', label: 'Tempo Real', icon: <Activity size={16}/> },
    { id: 'push', label: 'Notificações', icon: <Bell size={16}/> },
    { id: 'support', label: 'Suporte', icon: <MessageSquare size={16}/> },
    { id: 'professionals', label: 'Profissionais', icon: <Tag size={16}/> },
    { id: 'appointments', label: 'Agendamentos', icon: <CalendarDays size={16}/> },
    { id: 'clients', label: 'Clientes', icon: <User size={16}/> },
    { id: 'chats', label: 'Conversas', icon: <MessageCircle size={16}/> },
  ];
  const nameOf=(id)=>allProfiles.find(p=>String(p.id)===String(id))?.name;
  const q=admSearch.trim().toLowerCase();
  const filteredApps=allAppointments.filter(a=>(admStatus==='all'||a.status===admStatus)&&(!q||[a.client_name,a.service_name,a.phone,nameOf(a.barber_id)].some(v=>String(v||'').toLowerCase().includes(q))));
  const filteredClients=clients.filter(c=>!q||[c.name,c.phone,c.email].some(v=>String(v||'').toLowerCase().includes(q)));
  const chatPairs=Object.values(chatMsgs.reduce((m,c)=>{ const k=c.barber_id+'|'+c.client_id; if(!m[k]) m[k]={key:k,barber_id:c.barber_id,client_id:c.client_id,barber:c.barber_name||nameOf(c.barber_id)||'Profissional',client:c.client_name||nameOf(c.client_id)||'Cliente',msgs:[]}; m[k].msgs.push(c); return m; },{})).map(p=>({...p,msgs:p.msgs.sort((a,b)=>a.created_at.localeCompare(b.created_at))})).sort((a,b)=>b.msgs[b.msgs.length-1].created_at.localeCompare(a.msgs[a.msgs.length-1].created_at));
  const deleteApps=async(ids)=>{
    if(!ids.length) return;
    if(!window.confirm(ids.length===1?'Excluir este agendamento de vez? Não dá para desfazer.':`Excluir ${ids.length} agendamentos de vez? Não dá para desfazer.`)) return;
    const cred=JSON.parse(sessionStorage.getItem('sd_admin_cred')||'null');
    const {error}=await supabase.rpc('admin_delete_appointments',{p_user:cred?.u||'',p_pass:cred?.p||'',p_ids:ids});
    if(error){ alert('Erro ao excluir: '+error.message); return; }
    const del=new Set(ids); setAllAppointments(prev=>prev.filter(a=>!del.has(a.id)));
  };
  const setAppStatus=async(id,status)=>{ const {error}=await supabase.from('appointments').update({status}).eq('id',id); if(error) alert('Erro: '+error.message); else setAllAppointments(prev=>prev.map(a=>a.id===id?{...a,status}:a)); };
  const statusLabel={pending:'Pendente',confirmed:'Confirmado',rejected:'Recusado',cancelled:'Cancelado',completed:'Concluído'};
  const searchBox=(ph)=>(<input value={admSearch} onChange={e=>setAdmSearch(e.target.value)} placeholder={ph} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white outline-none focus:border-blue-500"/>);


  const weekStart = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow - nuWeek * 7); return d; })();
  const weekEnd = new Date(weekStart.getTime() + 7 * 86400000);
  const inWeek = (p) => { if (!p.created_at) return false; const t = new Date(p.created_at); return t >= weekStart && t < weekEnd; };
  const weekUsers = allProfiles.filter(p => (p.role === 'barber' || p.role === 'client') && inWeek(p) && (nuType === 'all' || p.role === nuType)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const weekBarbers = allProfiles.filter(p => p.role === 'barber' && inWeek(p));
  const weekClients = allProfiles.filter(p => p.role === 'client' && inWeek(p));
  const hiddenTargets = barbers.filter(b => !b.is_visible && (!nuOnlyWeek || inWeek(b)));
  const hiddenWithToken = hiddenTargets.filter(b => b.push_token || b.ios_push_token);
  const weekLabel = `${weekStart.toLocaleDateString('pt-BR')} a ${new Date(weekEnd.getTime() - 86400000).toLocaleDateString('pt-BR')}`;
  const sendHiddenPush = async () => {
    if (!hiddenTargets.length) { alert('Nenhum profissional com perfil oculto neste filtro.'); return; }
    if (!window.confirm(`Enviar push para ${hiddenTargets.length} profissional(is) com perfil oculto (${hiddenWithToken.length} com notificação ativada)?`)) return;
    setPushSending(true); setPushResult('');
    try {
      const res = await invokeAdmin('send-push', { title: 'Salão Digital', body: 'Seu perfil está quase pronto! Ative para começar a receber clientes.', audience: { type: 'hidden_barbers', ids: hiddenTargets.map(b => b.id) } });
      setPushResult(`✅ Enviado para ${res.sent || 0} aparelho(s)`);
    } catch (e) { setPushResult('Erro: ' + e.message); }
    setPushSending(false);
  };

  const badgeFor = (id) => id === 'support' ? unreadSupport : id === 'push' ? pendingPush : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Aviso flutuante de novidades */}
      {toast && (
        <div className="fixed top-3 inset-x-3 z-[100] flex justify-center pointer-events-none">
          <div className="pointer-events-auto bg-blue-600 text-white text-xs font-black px-4 py-3 rounded-2xl shadow-2xl max-w-sm w-full text-center">{toast}</div>
        </div>
      )}

      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center"><Settings size={16} className="text-white"/></div>
          <div>
            <h1 className="font-black text-white text-sm">Painel Admin</h1>
            <p className="text-[10px] text-slate-400 font-bold">SALÃO DIGITAL {APP_VERSION}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {dataLoading && <Loader2 size={16} className="text-blue-400 animate-spin"/>}
          <button onClick={fetchAllData} className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"><RefreshCw size={15}/></button>
          <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-900/30 text-red-400 rounded-lg text-xs font-bold hover:bg-red-900/50 transition-colors"><LogOut size={14}/> Sair</button>
        </div>
      </header>

      <nav className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex gap-1 overflow-x-auto">
        {NAV.map(n => {
          const b = badgeFor(n.id);
          return (
            <button key={n.id} onClick={() => setActiveSection(n.id)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold transition-all relative ${activeSection === n.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
              {n.icon} {n.label}
              {b > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">{b}</span>
              )}
              {n.id === 'realtime' && pendingApps.length > 0 && <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"/>}
            </button>
          );
        })}
      </nav>

      <main className="p-4 md:p-6 max-w-5xl mx-auto pb-16">

        {/* ── FINANCIAL ── */}
        {activeSection === 'financial' && (
          <div className="space-y-5">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><DollarSign size={20} className="text-green-400"/> Visão Financeira</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Faturamento Total', value: `R$ ${totalRevenue.toFixed(2)}`, icon: <DollarSign size={18}/>, color: 'bg-green-600', sub: `${confirmedApps.length} confirmados` },
                { label: 'Ticket Médio', value: `R$ ${avgTicket}`, icon: <TrendingUp size={18}/>, color: 'bg-blue-600', sub: 'por atendimento' },
                { label: 'Profissionais', value: barbers.length, icon: <Scissors size={18}/>, color: 'bg-purple-600', sub: `${barbers.filter(b => b.is_visible).length} ativos` },
                { label: 'Clientes', value: clients.length, icon: <Users size={18}/>, color: 'bg-amber-600', sub: `+${newThisWeek.length} esta semana` },
              ].map((c, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <div className={`w-8 h-8 ${c.color} rounded-lg flex items-center justify-center mb-3`}>{c.icon}</div>
                  <p className="text-xl font-black text-white">{c.value}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{c.label}</p>
                  <p className="text-[10px] text-slate-500 mt-1">{c.sub}</p>
                </div>
              ))}
            </div>
            {monthlyRevenue.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-black text-white mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-green-400"/> Faturamento Mensal</h3>
                <SimpleBarChart data={monthlyRevenue} color="#22c55e" height={80}/>
              </div>
            )}
            {revenuePerBarber.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-black text-white mb-4 flex items-center gap-2"><Award size={16} className="text-amber-400"/> Faturamento por Profissional</h3>
                <div className="space-y-2">
                  {revenuePerBarber.map((b, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
                      <span className="text-[10px] font-black text-slate-500 w-4">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{b.name}</p>
                        <p className="text-[10px] text-slate-400">{b.count} atendimentos</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-black text-green-400">R$ {b.revenue.toFixed(2)}</p>
                        <p className="text-[9px] text-slate-400">média R$ {b.count > 0 ? (b.revenue / b.count).toFixed(2) : 0}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── OPERATIONS ── */}
        {activeSection === 'operations' && (
          <div className="space-y-5">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><BarChart2 size={20} className="text-blue-400"/> Controle de Operação</h2>
            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-black text-white mb-4 flex items-center gap-2"><Percent size={16} className="text-blue-400"/> Serviços Mais Solicitados</h3>
                <AdminPieChart data={serviceDistribution}/>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-sm font-black text-white mb-4 flex items-center gap-2"><Calendar size={16} className="text-purple-400"/> Agendamentos por Dia da Semana</h3>
                <SimpleBarChart data={appsByDay} color="#8b5cf6" height={80}/>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Total agendamentos', value: allAppointments.length, icon: '📅' },
                { label: 'Taxa de confirmação', value: `${allAppointments.length > 0 ? Math.round((confirmedApps.length / allAppointments.length) * 100) : 0}%`, icon: '✅' },
                { label: 'Pendentes', value: pendingApps.length, icon: '⏳' },
              ].map((s, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                  <p className="text-2xl mb-1">{s.icon}</p>
                  <p className="text-xl font-black text-white">{s.value}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 leading-tight">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-white mb-4">Top Serviços em Detalhe</h3>
              <div className="space-y-2">
                {serviceDistribution.slice(0, 6).map((s, i) => {
                  const total = serviceDistribution.reduce((acc, x) => acc + x.value, 0) || 1;
                  const pct = Math.round((s.value / total) * 100);
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-[10px] text-slate-500 w-3 font-black">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold text-white truncate">{s.label}</span>
                          <span className="text-[11px] font-black text-slate-300 flex-shrink-0 ml-2">{s.value}×</span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }}/>
                        </div>
                      </div>
                      <span className="text-[9px] font-black text-blue-400 w-8 text-right flex-shrink-0">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── CRM ── */}
        {activeSection === 'crm' && (
          <div className="space-y-5">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><Users size={20} className="text-amber-400"/> Gestão de CRM</h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Profissionais inativos (7d)', value: inactiveBarbers.length, color: 'text-red-400' },
                { label: 'Clientes inativos (7d)', value: inactiveClients.length, color: 'text-orange-400' },
                { label: 'Novos esta semana', value: newThisWeek.length, color: 'text-green-400' },
              ].map((s, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                  <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-1 leading-tight">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-white mb-3 flex items-center gap-2"><AlertCircle size={16} className="text-red-400"/> Profissionais sem movimento (&gt;7 dias)</h3>
              {inactiveBarbers.length === 0
                ? <p className="text-slate-400 text-sm text-center py-4">Todos os profissionais estão ativos 🎉</p>
                : <div className="space-y-2">{inactiveBarbers.map(b => {
                    const last = lastDateOf(allAppointments.filter(a => String(a.barber_id) === String(b.id)));
                    return (
                      <div key={b.id} className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
                        <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {b.avatar_url ? <img src={b.avatar_url} className="w-full h-full object-cover" alt=""/> : <User size={14} className="text-slate-400"/>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{b.name}</p>
                          <p className="text-[10px] text-slate-400">{last ? `Último: ${last.split('-').reverse().join('/')}` : 'Nunca teve agendamento'}</p>
                        </div>
                        {b.phone && (
                          <a href={`https://wa.me/55${String(b.phone).replace(/\D/g, '')}?text=${encodeURIComponent('Olá! Aqui é a equipe Salão Digital 💙 Precisa de ajuda para receber mais agendamentos?')}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex-shrink-0 p-2 bg-green-900/30 text-green-400 rounded-lg hover:bg-green-900/50 transition-colors"><Phone size={13}/></a>
                        )}
                        <span className="flex-shrink-0 text-[9px] font-black bg-red-900/50 text-red-400 px-2 py-1 rounded-lg uppercase">Inativo</span>
                      </div>
                    );
                  })}</div>}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-white mb-3 flex items-center gap-2"><AlertCircle size={16} className="text-orange-400"/> Clientes sem agendamento (&gt;7 dias)</h3>
              {inactiveClients.length === 0
                ? <p className="text-slate-400 text-sm text-center py-4">Todos os clientes estão engajados 🎉</p>
                : <div className="space-y-2 max-h-64 overflow-y-auto">
                    {inactiveClients.slice(0, 20).map(c => (
                      <div key={c.id} className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
                        <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0"><User size={14} className="text-slate-400"/></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{c.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{c.phone}</p>
                        </div>
                        {c.phone && (
                          <a href={`https://wa.me/55${String(c.phone).replace(/\D/g, '')}?text=${encodeURIComponent('Olá! Sentimos sua falta no Salão Digital 💙 Que tal agendar um horário?')}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex-shrink-0 p-2 bg-green-900/30 text-green-400 rounded-lg hover:bg-green-900/50 transition-colors"><Phone size={13}/></a>
                        )}
                      </div>
                    ))}
                  </div>}
            </div>
          </div>
        )}

        {/* ── REAL TIME ── */}
        {activeSection === 'realtime' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white flex items-center gap-2"><Activity size={20} className="text-green-400"/> Agendamentos em Tempo Real</h2>
              <div className="flex items-center gap-2"><span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/><span className="text-[10px] text-green-400 font-bold">Ao vivo</span></div>
            </div>
            {pendingApps.length > 0 && (
              <div className="bg-orange-950/40 border border-orange-800 rounded-2xl p-4">
                <h3 className="text-sm font-black text-orange-300 mb-3 flex items-center gap-2"><Bell size={16}/> Pendentes ({pendingApps.length})</h3>
                <div className="space-y-2">
                  {pendingApps.slice(0, 5).map(a => {
                    const barber = allProfiles.find(p => String(p.id) === String(a.barber_id));
                    return (
                      <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-white text-sm">{a.client_name}</p>
                          <p className="text-[10px] text-slate-400">{a.service_name} • com {barber?.name || 'Profissional'}</p>
                          <p className="text-[10px] text-blue-400 font-bold">{a.date?.split('-').reverse().join('/')} às {a.time}</p>
                        </div>
                        <p className="font-black text-green-400 text-sm flex-shrink-0">R$ {a.price}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-white mb-3">Últimos Agendamentos</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {allAppointments.slice(0, 30).map(a => {
                  const barber = allProfiles.find(p => String(p.id) === String(a.barber_id));
                  const statusColor = { confirmed: 'bg-green-900/50 text-green-400 border-green-800', pending: 'bg-orange-900/50 text-orange-400 border-orange-800', rejected: 'bg-red-900/50 text-red-400 border-red-800' };
                  return (
                    <div key={a.id} className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-white">{a.client_name}</p>
                          <span className={`text-[8px] font-black px-2 py-0.5 rounded-full border ${statusColor[a.status] || 'bg-slate-700 text-slate-400 border-slate-600'}`}>
                            {a.status === 'confirmed' ? 'CONFIRMADO' : a.status === 'pending' ? 'PENDENTE' : 'REJEITADO'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">{a.service_name} • {barber?.name}</p>
                        <p className="text-[10px] text-slate-500">{a.date?.split('-').reverse().join('/')} {a.time}</p>
                      </div>
                      <p className="font-black text-green-400 text-sm flex-shrink-0">R$ {a.price || 0}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeSection==='newusers'&&(
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><UserPlus size={20} className="text-green-400"/> Novos Usuários</h2>
            <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-2">
              <button onClick={()=>setNuWeek(w=>w+1)} className="p-2 rounded-lg bg-slate-800 text-slate-300"><ChevronLeft size={16}/></button>
              <div className="text-center">
                <p className="text-xs font-black text-white">{nuWeek===0?'Esta semana':nuWeek===1?'Semana passada':`${nuWeek} semanas atrás`}</p>
                <p className="text-[10px] text-slate-400">{weekLabel}</p>
              </div>
              <button onClick={()=>setNuWeek(w=>Math.max(0,w-1))} disabled={nuWeek===0} className="p-2 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30"><ChevronRight size={16}/></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3"><p className="text-[10px] text-slate-400 font-bold uppercase">Profissionais</p><p className="text-2xl font-black text-purple-300">{weekBarbers.length}</p></div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3"><p className="text-[10px] text-slate-400 font-bold uppercase">Ativaram</p><p className="text-2xl font-black text-green-400">{weekBarbers.filter(b=>b.is_visible).length}</p></div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3"><p className="text-[10px] text-slate-400 font-bold uppercase">Clientes</p><p className="text-2xl font-black text-amber-300">{weekClients.length}</p></div>
            </div>
            <div className="flex gap-2">
              {[['all','Todos'],['barber','Profissionais'],['client','Clientes']].map(([v,l])=>(
                <button key={v} onClick={()=>setNuType(v)} className={`flex-1 py-2 rounded-xl text-xs font-black ${nuType===v?'bg-blue-600 text-white':'bg-slate-900 border border-slate-800 text-slate-300'}`}>{l}</button>
              ))}
            </div>
            <div className="bg-orange-950/40 border border-orange-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2"><Bell size={16} className="text-orange-300"/><p className="text-sm font-black text-orange-100">Push para perfis ocultos</p></div>
              <p className="text-[11px] text-orange-200">Mensagem: "Seu perfil está quase pronto! Ative para começar a receber clientes."</p>
              <label className="flex items-center gap-2 text-xs text-orange-100 font-bold">
                <input type="checkbox" checked={nuOnlyWeek} onChange={e=>setNuOnlyWeek(e.target.checked)}/> Só quem se cadastrou na semana selecionada
              </label>
              <button onClick={sendHiddenPush} disabled={pushSending||!hiddenTargets.length} className="w-full py-3 bg-orange-500 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-40">
                {pushSending?<Loader2 size={16} className="animate-spin"/>:<Send size={16}/>} Enviar para {hiddenTargets.length} oculto(s) · {hiddenWithToken.length} com push
              </button>
              {pushResult&&<p className="text-xs font-bold text-orange-100">{pushResult}</p>}
            </div>
            <div className="bg-blue-950/40 border border-blue-700 rounded-xl p-4 space-y-2">
              <p className="text-sm font-black text-blue-100">🧍 Lembrete do bonequinho</p>
              <p className="text-[11px] text-blue-200">Envia para clientes sem agendar há 13 dias (no máximo 1 vez por semana para cada um). Também roda sozinho todo dia se o agendamento automático estiver ligado no Supabase.</p>
              <button onClick={async()=>{ setPushSending(true); try { const r=await invokeAdmin('send-push',{ mode:'buddy_reminders' }); setPushResult(`🧍 ${r.candidatos||0} clientes · ${r.sent||0} celulares`);} catch(e){ setPushResult('Erro: '+e.message);} setPushSending(false); }}
                disabled={pushSending} className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-black text-xs disabled:opacity-40">Enviar lembretes agora</button>
            </div>
            <div className="space-y-2">
              {weekUsers.length===0&&<p className="text-center text-sm text-slate-400 py-8">Ninguém se cadastrou nesse período.</p>}
              {weekUsers.map(u=>(
                <div key={u.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center flex-shrink-0">{u.avatar_url?<img src={u.avatar_url} alt="" className="w-full h-full object-cover"/>:<User size={16} className="text-slate-400"/>}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-white truncate">{u.name||'Sem nome'}</p>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${u.role==='barber'?'bg-purple-900/60 text-purple-200':'bg-amber-900/60 text-amber-200'}`}>{u.role==='barber'?'Profissional':'Cliente'}</span>
                      {u.role==='barber'&&<span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${u.is_visible?'bg-green-900/60 text-green-300':'bg-red-900/60 text-red-300'}`}>{u.is_visible?'Ativou':'Oculto'}</span>}
                      {u.role==='barber'&&!u.onboarding_done&&<span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-700 text-slate-200">Cadastro incompleto</span>}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{u.phone||u.email||'—'} · {new Date(u.created_at).toLocaleString('pt-BR')}</p>
                  </div>
                  {u.phone&&<a href={`https://wa.me/55${String(u.phone).replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="p-2 bg-green-700/40 text-green-300 rounded-lg"><MessageCircle size={14}/></a>}
                  {u.role==='barber'&&<button onClick={()=>handleToggleVisibility(u.id,u.is_visible)} className={`px-2.5 py-1 rounded-lg text-[9px] font-black ${u.is_visible?'bg-red-900/40 text-red-300':'bg-green-900/40 text-green-300'}`}>{u.is_visible?'Ocultar':'Ativar'}</button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'banners' && <AdminBannersManager invokeAdmin={invokeAdmin}/>}

        {/* ── NOTIFICAÇÕES PUSH ── */}
        {activeSection === 'push' && (
          <AdminPushCenter
            allProfiles={allProfiles}
            allAppointments={allAppointments}
            pushRequests={pushRequests}
            adminSettings={adminSettings}
            reload={fetchAllData}
            invokeAdmin={invokeAdmin}
            flash={flash}
          />
        )}

        {/* ── SUPPORT ── */}
        {activeSection === 'support' && <AdminSupport />}

        {/* ── PROFESSIONALS ── */}
        {/* ── AGENDAMENTOS ── */}
        {activeSection === 'appointments'&&(
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><CalendarDays size={20} className="text-blue-400"/> Todos os Agendamentos ({filteredApps.length})</h2>
            {searchBox('Buscar cliente, serviço, telefone ou profissional...')}
            {q&&filteredApps.length>0&&<button onClick={()=>deleteApps(filteredApps.map(a=>a.id))} className="w-full py-2.5 bg-red-700/30 border border-red-800 text-red-300 rounded-xl text-xs font-black flex items-center justify-center gap-2"><Trash2 size={14}/> Excluir os {filteredApps.length} desta busca</button>}
            <div className="flex gap-2 overflow-x-auto">
              {['all','pending','confirmed','rejected','cancelled'].map(st=>(
                <button key={st} onClick={()=>setAdmStatus(st)} className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold ${admStatus===st?'bg-blue-600 text-white':'bg-slate-800 text-slate-400'}`}>{st==='all'?'Todos':statusLabel[st]}</button>
              ))}
            </div>
            {filteredApps.length===0?<p className="text-slate-400 text-sm text-center py-8">Nenhum agendamento.</p>:
            <div className="space-y-2">{filteredApps.slice(0,1000).map(a=>(
              <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[180px]">
                  <p className="text-sm font-bold text-white">{a.client_name||'Cliente'} <span className="text-slate-500 font-normal">· {a.phone||'—'}</span></p>
                  <p className="text-[11px] text-slate-400">{a.service_name||'Serviço'} com <span className="text-blue-300">{nameOf(a.barber_id)||'Profissional'}</span></p>
                  <p className="text-[11px] text-slate-500">{a.date?.split('-').reverse().join('/')} às {a.time} · R$ {Number(a.price||0).toFixed(2)}</p>
                </div>
                <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${a.status==='confirmed'?'bg-green-900/50 text-green-300':a.status==='pending'?'bg-orange-900/50 text-orange-300':'bg-red-900/40 text-red-300'}`}>{statusLabel[a.status]||a.status}</span>
                <div className="flex gap-1">
                  {a.status!=='confirmed'&&<button onClick={()=>setAppStatus(a.id,'confirmed')} className="p-2 bg-green-700/40 text-green-300 rounded-lg"><Check size={14}/></button>}
                  {a.status!=='rejected'&&<button onClick={()=>setAppStatus(a.id,'rejected')} className="p-2 bg-red-700/40 text-red-300 rounded-lg"><X size={14}/></button>}
                  <button onClick={()=>deleteApps([a.id])} title="Excluir" className="p-2 bg-slate-800 text-slate-300 rounded-lg"><Trash2 size={14}/></button>
                </div>
              </div>
            ))}</div>}
          </div>
        )}

        {/* ── CLIENTES ── */}
        {activeSection === 'clients'&&(
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><User size={20} className="text-amber-400"/> Clientes ({filteredClients.length})</h2>
            {searchBox('Buscar por nome, telefone ou e-mail...')}
            <div className="space-y-2">{filteredClients.map(c=>{
              const apps=allAppointments.filter(a=>String(a.client_id)===String(c.id));
              const spent=apps.filter(a=>a.status==='confirmed').reduce((s,a)=>s+(Number(a.price)||0),0);
              return (
                <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center flex-shrink-0">{c.avatar_url?<img src={c.avatar_url} alt="" className="w-full h-full object-cover"/>:<User size={16} className="text-slate-500"/>}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{c.name||'Sem nome'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{c.phone||c.email||'—'}</p>
                    <p className="text-[10px] text-slate-500">{apps.length} agendamentos · R$ {spent.toFixed(2)} gastos{c.created_at?` · desde ${new Date(c.created_at).toLocaleDateString('pt-BR')}`:''}</p>
                    <div className="mt-1"><LastSeenBadge ts={c.last_seen_at}/></div>
                  </div>
                  {c.phone&&<a href={`https://wa.me/55${String(c.phone).replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="p-2 bg-green-700/40 text-green-300 rounded-lg"><MessageCircle size={14}/></a>}
                  <button onClick={()=>handleDeleteProfile(c.id,c.name)} className="p-2 bg-red-700/30 text-red-300 rounded-lg"><Trash2 size={14}/></button>
                </div>
              );
            })}</div>
          </div>
        )}

        {/* ── CONVERSAS ── */}
        {activeSection === 'chats'&&(
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><MessageCircle size={20} className="text-green-400"/> Conversas Profissional ↔ Cliente ({chatPairs.length})</h2>
            {admChat?(()=>{ const pair=chatPairs.find(p=>p.key===admChat); if(!pair) return null; return (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <button onClick={()=>setAdmChat(null)} className="text-slate-400 text-xs font-bold mb-3 flex items-center gap-1"><ArrowLeft size={14}/> Voltar</button>
                <p className="text-sm font-black text-white mb-3">{pair.barber} ↔ {pair.client}</p>
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">{pair.msgs.map(m=>(
                  <div key={m.id} className={`flex ${m.sender_role==='barber'?'justify-start':'justify-end'}`}>
                    <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${m.sender_role==='barber'?'bg-slate-800 text-white':'bg-blue-700 text-white'}`}>
                      <p className="text-[9px] font-bold opacity-60">{m.sender_role==='barber'?pair.barber:pair.client}</p>
                      <p className="whitespace-pre-wrap break-words">{m.message}</p>
                      <p className="text-[9px] opacity-50 text-right">{fmtChatTime(m.created_at)}</p>
                    </div>
                  </div>
                ))}</div>
              </div>); })():
            chatPairs.length===0?<p className="text-slate-400 text-sm text-center py-8">Nenhuma conversa ainda.</p>:
            <div className="space-y-2">{chatPairs.map(p=>{ const last=p.msgs[p.msgs.length-1]; return (
              <button key={p.key} onClick={()=>setAdmChat(p.key)} className="w-full text-left bg-slate-900 border border-slate-800 rounded-xl p-3">
                <div className="flex justify-between gap-2"><p className="text-sm font-bold text-white truncate">{p.barber} ↔ {p.client}</p><span className="text-[10px] text-slate-500 flex-shrink-0">{fmtChatTime(last.created_at)}</span></div>
                <p className="text-[11px] text-slate-400 truncate">{p.msgs.length} mensagens · {last.message}</p>
              </button>); })}</div>}
          </div>
        )}

        {activeSection === 'professionals' && (
          <div className="space-y-5">
            <h2 className="text-lg font-black text-white flex items-center gap-2"><Tag size={20} className="text-purple-400"/> Gestão de Profissionais</h2>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-white mb-1 flex items-center gap-2"><Star size={16} className="text-amber-400"/> Top 3 em Destaque</h3>
              <p className="text-[10px] text-slate-400 mb-4">Estes profissionais aparecem no topo da lista de clientes, independente de localização.</p>
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3].map(rank => {
                  const featured = allProfiles.find(p => p.featured_rank === rank);
                  return (
                    <div key={rank} className={`rounded-xl border p-3 text-center ${featured ? 'border-amber-600 bg-amber-950/30' : 'border-slate-700 bg-slate-800'}`}>
                      <p className="text-[10px] font-black text-amber-400 mb-2">#{rank}</p>
                      {featured ? (
                        <>
                          <div className="w-10 h-10 rounded-full bg-slate-700 mx-auto mb-1.5 overflow-hidden">
                            {featured.avatar_url ? <img src={featured.avatar_url} className="w-full h-full object-cover" alt=""/> : <User size={18} className="text-slate-400 mx-auto mt-2.5"/>}
                          </div>
                          <p className="text-[10px] font-bold text-white truncate">{featured.name}</p>
                          <button onClick={() => handleSetFeatured(featured.id, null)} className="mt-2 text-[9px] text-red-400 font-bold">Remover</button>
                        </>
                      ) : (
                        <div className="text-slate-500"><p className="text-2xl mb-1">＋</p><p className="text-[9px]">Vaga livre</p></div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-black text-white text-sm">Todos os Profissionais ({barbers.length})</h3>
                <button onClick={() => setProfSortAusentes(v => !v)} className={`text-[10px] font-black px-3 py-1.5 rounded-lg ${profSortAusentes ? 'bg-red-700/40 text-red-300' : 'bg-slate-800 text-slate-300'}`}>{profSortAusentes ? '✓ Sumidos primeiro' : 'Ordenar: sumidos primeiro'}</button>
              </div>
              <div className="divide-y divide-slate-800 max-h-[600px] overflow-y-auto">
                {(profSortAusentes ? [...barbers].sort((x, y) => fmtLastSeen(y.last_seen_at).dias - fmtLastSeen(x.last_seen_at).dias) : barbers).map(b => {
                  const currentTags = (b.admin_tags || []).join(', ');
                  const tagInput = tagInputs[b.id] !== undefined ? tagInputs[b.id] : currentTags;
                  const rating = getBarberRating(b);
                  const mine = allAppointments.filter(a => String(a.barber_id) === String(b.id) && a.status === 'confirmed');
                  const appCount = mine.length;
                  const revenue = mine.reduce((acc, a) => acc + (Number(a.price) || 0), 0);
                  const pushOn = !!(b.push_token || b.ios_push_token);
                  return (
                    <div key={b.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-700 flex-shrink-0 overflow-hidden">
                          {b.avatar_url ? <img src={b.avatar_url} className="w-full h-full object-cover" alt=""/> : <div className="w-full h-full flex items-center justify-center"><User size={16} className="text-slate-400"/></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-black text-white text-sm">{b.name}</p>
                            <StarRating rating={rating}/>
                            <span className="text-[9px] font-bold text-amber-400">{rating}</span>
                            {b.featured_rank && <span className="text-[9px] font-black bg-amber-900/50 text-amber-400 px-2 py-0.5 rounded-full">★ Top #{b.featured_rank}</span>}
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">{b.phone}</p>
                          <div className="flex items-center gap-3 mt-1 flex-wrap">
                            <span className="text-[9px] text-slate-500">{appCount} atend. · R$ {revenue}</span>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${b.is_visible ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>{b.is_visible ? 'Visível' : 'Oculto'}</span>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${pushOn ? 'bg-blue-900/50 text-blue-400' : 'bg-slate-800 text-slate-500'}`}>{pushOn ? '🔔 Push ativo' : 'Sem push'}</span>
                            <LastSeenBadge ts={b.last_seen_at}/>
                          </div>
                          {(b.admin_tags || []).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {(b.admin_tags || []).map((tag, i) => (
                                <span key={i} className="text-[9px] font-bold bg-purple-900/40 text-purple-400 border border-purple-800 px-2 py-0.5 rounded-full">{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="flex gap-2">
                          <input type="text" value={tagInput}
                            onChange={e => setTagInputs(p => ({ ...p, [b.id]: e.target.value }))}
                            placeholder="Tags separadas por vírgula (ex: destaque, vip)"
                            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-purple-500 transition-colors placeholder-slate-500"/>
                          <button onClick={() => handleSaveTags(b.id, tagInput)} disabled={savingTags[b.id]}
                            className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-[10px] font-bold disabled:opacity-50 flex items-center gap-1 whitespace-nowrap">
                            {savingTags[b.id] ? <Loader2 size={10} className="animate-spin"/> : <Tag size={10}/>} Salvar
                          </button>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {[1, 2, 3].map(rank => (
                            <button key={rank} onClick={() => handleSetFeatured(b.id, b.featured_rank === rank ? null : rank)}
                              className={`px-2.5 py-1 rounded-lg text-[9px] font-black transition-all ${b.featured_rank === rank ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-700'}`}>
                              ★ #{rank}
                            </button>
                          ))}
                          <button onClick={() => handleToggleVisibility(b.id, b.is_visible)}
                            className={`px-2.5 py-1 rounded-lg text-[9px] font-black transition-all ${b.is_visible ? 'bg-red-900/40 text-red-400 border border-red-800' : 'bg-green-900/40 text-green-400 border border-green-800'}`}>
                            {b.is_visible ? 'Ocultar' : 'Mostrar'}
                          </button>
                          <button onClick={() => handleDeleteProfile(b.id, b.name)}
                            className="px-2.5 py-1 rounded-lg text-[9px] font-black transition-all bg-red-900/60 text-red-300 border border-red-800 hover:bg-red-800 ml-auto">
                            <Trash2 size={10}/>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// ─── REPORTS SECTION ──────────────────────────────────────────────────────────
const ReportsSection = ({ appointments, user, isGuest, onUpdateProfile, supabase: sb }) => {
  const [hourlyRate,setHourlyRate]=useState(user.hourly_rate||50);
  const [savingRate,setSavingRate]=useState(false);

  const confirmedApps=(appointments||[]).filter(a=>String(a.barber_id||a.barberId)===String(user.id)&&a.status==='confirmed');
  const manualApps=user.manual_appointments||[];
  const allApps=[...confirmedApps,...manualApps];
  const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const appsByDay=Array(7).fill(0);
  allApps.forEach(app=>{ if (app.date) { const dow=new Date(app.date+'T00:00:00').getDay(); appsByDay[dow]++; } });
  const dayData=dayNames.map((label,i)=>({label,value:appsByDay[i]}));
  const recentRevenue=confirmedApps.slice(-6).map((a,i)=>({label:`#${i+1}`,value:Number(a.price)||0}));
  const slots=user.available_slots||{};
  const totalOpen=Object.values(slots).reduce((acc,s)=>acc+(s?.length||0),0);
  const totalBooked=allApps.length;
  const occupancy=totalOpen+totalBooked>0?Math.round((totalBooked/(totalOpen+totalBooked))*100):0;
  const avgMinPerApp=45, totalMinWorked=allApps.length*avgMinPerApp, totalHrsWorked=(totalMinWorked/60).toFixed(1);
  const earnedAtRate=((totalMinWorked/60)*hourlyRate).toFixed(2);
  const totalRevenue=confirmedApps.reduce((acc,a)=>acc+(Number(a.price)||0),0);
  const daysWithSlots=Object.keys(slots).filter(d=>slots[d]?.length>0).length;
  const idleHrs=Math.max(0,daysWithSlots*8-totalMinWorked/60).toFixed(1);

  const saveHourlyRate=async(rate)=>{
    if (isGuest) return;
    setSavingRate(true);
    try { await sb.from('profiles').update({hourly_rate:rate}).eq('id',user.id); onUpdateProfile({...user,hourly_rate:rate}); }
    catch(_){}
    setSavingRate(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Atendimentos</p>
          <p className="text-2xl font-black text-slate-900">{allApps.length}</p>
          <p className="text-[10px] text-green-600 font-bold mt-0.5">↑ {confirmedApps.length} confirmados</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Faturado</p>
          <p className="text-2xl font-black text-slate-900">R$ {totalRevenue}</p>
          <p className="text-[10px] text-slate-400 font-bold mt-0.5">{totalHrsWorked}h trabalhadas</p>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Aproveitamento da Agenda</p>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-1000"
              style={{width:`${occupancy}%`,background:occupancy>=70?'#22c55e':occupancy>=40?'#3b82f6':'#f59e0b'}}/>
          </div>
          <span className="font-black text-sm text-slate-900 w-10 text-right">{occupancy}%</span>
        </div>
        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-green-500"/><span className="text-[10px] font-bold text-slate-500">Trabalhando: {totalHrsWorked}h</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-200"/><span className="text-[10px] font-bold text-slate-500">Ocioso: {idleHrs}h</span></div>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Atendimentos por Dia da Semana</p>
        <SimpleBarChart data={dayData} color="#3b82f6" height={72}/>
      </div>
      {recentRevenue.length>0&&(
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Valores Últimos Atendimentos</p>
          <SimpleBarChart data={recentRevenue} color="#10b981" height={72}/>
        </div>
      )}
    </div>
  );
};

// ─── COPY LINK BUTTON ─────────────────────────────────────────────────────────
const CopyLinkButton = ({ barber }) => {
  const [copied,setCopied]=useState(false);
  const slug=barber.slug||generateSlug(barber.name||'profissional',barber.id);
  const url=getPublicUrl(slug);
  const handleCopy=()=>{ navigator.clipboard.writeText(url).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); }); };
  return (
    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
      <Link size={14} className="text-slate-400 flex-shrink-0"/>
      <p className="text-[10px] text-slate-400 font-mono truncate flex-1">{url}</p>
      <button onClick={handleCopy}
        className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all active:scale-95 ${copied?'bg-green-100 text-green-700':'bg-slate-900 text-white hover:bg-slate-700'}`}>
        {copied?<><CheckCircle size={12}/> Copiado</>:<><Copy size={12}/> Copiar</>}
      </button>
    </div>
  );
};

// ─── BASE COMPONENTS ──────────────────────────────────────────────────────────
const Button = ({ children, onClick, variant='primary', className='', disabled, loading }) => {
  const variants={ primary:"bg-slate-900 text-white hover:bg-black shadow-lg", secondary:"bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20", outline:"border-2 border-slate-200 text-slate-600 hover:border-slate-900", success:"bg-green-600 text-white hover:bg-green-700" };
  return (
    <button onClick={onClick} disabled={disabled||loading}
      className={`w-full py-3.5 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 ${variants[variant]} ${className}`}>
      {loading?<Loader2 className="animate-spin" size={20}/>:children}
    </button>
  );
};

const Card = ({ children, selected, onClick }) => (
  <div onClick={onClick} className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer ${selected?'border-blue-600 bg-blue-50/50':'border-transparent bg-white shadow-sm hover:border-slate-200'}`}>
    {selected&&<div className="absolute top-3 right-3 text-blue-600"><CheckCircle2 size={18} fill="currentColor" className="text-white"/></div>}
    {children}
  </div>
);

const MonthCalendar = ({ availableSlots, selectedDate, onSelectDate, onMonthChange }) => {
  const today=new Date();
  const [calYear,setCalYear]=useState(today.getFullYear());
  const [calMonth,setCalMonth]=useState(today.getMonth());
  const daysInMonth=getDaysInMonth(calYear,calMonth);
  const firstDayOfMonth=new Date(calYear,calMonth,1).getDay();
  const goPrev=()=>{ const d=new Date(calYear,calMonth-1,1); if (d>=new Date(today.getFullYear(),today.getMonth(),1)) { setCalYear(d.getFullYear()); setCalMonth(d.getMonth()); if (onMonthChange) onMonthChange(d.getFullYear(),d.getMonth()); } };
  const goNext=()=>{ const d=new Date(calYear,calMonth+1,1); setCalYear(d.getFullYear()); setCalMonth(d.getMonth()); if (onMonthChange) onMonthChange(d.getFullYear(),d.getMonth()); };
  const isPrevDisabled=calYear===today.getFullYear()&&calMonth===today.getMonth();
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button onClick={goPrev} disabled={isPrevDisabled} className={`p-2 rounded-full transition-all ${isPrevDisabled?'text-slate-200 cursor-not-allowed':'text-slate-600 hover:bg-slate-100'}`}><ChevronLeft size={18}/></button>
        <span className="font-black text-sm text-slate-900">{MONTH_NAMES[calMonth]} {calYear}</span>
        <button onClick={goNext} className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-all"><ChevronRight size={18}/></button>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {['D','S','T','Q','Q','S','S'].map((d,i)=><div key={i} className="text-[10px] font-black text-slate-300 text-center py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({length:firstDayOfMonth},(_,i)=><div key={`e-${i}`}/>)}
        {Array.from({length:daysInMonth},(_,i)=>{
          const day=i+1, dateStr=formatDate(calYear,calMonth,day);
          const daySlots=availableSlots?.[dateStr]||[], isAvailable=daySlots.length>0;
          const isSelected=selectedDate===dateStr;
         const isPast=new Date(calYear,calMonth,day)<new Date(today.getFullYear(),today.getMonth(),today.getDate());
          return (
            <button key={i} disabled={!isAvailable||isPast} onClick={()=>onSelectDate(dateStr)}
              className={`aspect-square flex flex-col items-center justify-center rounded-xl text-[11px] font-bold border transition-all
                ${isSelected?'bg-slate-900 text-white border-slate-900 shadow-lg scale-105':isAvailable&&!isPast?'bg-white text-slate-600 border-slate-200 hover:border-slate-400':'bg-slate-50 text-slate-200 border-transparent opacity-40 cursor-not-allowed'}`}>
              {day}
              {isAvailable&&!isSelected&&!isPast&&<div className="w-1 h-1 bg-blue-500 rounded-full mt-0.5"/>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ─── PRIVACY MODAL ────────────────────────────────────────────────────────────
const PrivacyModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white w-full max-w-md max-h-[80vh] rounded-3xl p-8 overflow-y-auto shadow-2xl">
        <h2 className="text-xl font-black mb-4">Política de Privacidade</h2>
        <div className="text-xs text-slate-600 space-y-4 leading-relaxed">
          <p><strong>1. Coleta de Dados:</strong> Coletamos seu nome, telefone e localização para facilitar o agendamento de serviços de beleza.</p>
          <p><strong>2. Uso de Localização:</strong> Sua localização é utilizada apenas enquanto o app está em uso.</p>
          <p><strong>3. Exclusão de Conta:</strong> Você pode excluir sua conta e todos os seus dados a qualquer momento.</p>
          <p><strong>4. Compartilhamento:</strong> Seus dados são compartilhados apenas com o profissional escolhido.</p>
        </div>
        <Button onClick={onClose} className="mt-8">Entendi</Button>
      </div>
    </div>
  );
};

const BANNER_PLACEMENTS = [
  { id: 'home_gallery', label: 'Galeria da tela inicial do cliente', hint: 'Imagens horizontais (ideal 1200×800)' },
  { id: 'welcome_popup', label: 'Popup de boas-vindas', hint: 'Imagem em pé (ideal 720×1080). Só a primeira ativa aparece.' },
];

const useBanners = (placement) => {
  const [banners, setBanners] = useState(null);
  useEffect(() => {
    let alive = true;
    supabase.from('app_banners').select('id,image_url,link_url').eq('placement', placement).eq('active', true)
      .order('sort_order', { ascending: true }).order('created_at', { ascending: true })
      .then(({ data, error }) => { if (alive) setBanners(error ? [] : (data || [])); });
    return () => { alive = false; };
  }, [placement]);
  return banners;
};

const openBannerLink = (url) => {
  if (!url) return;
  const u = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  window.open(u, '_blank');
};

const AdminBannersManager = ({ invokeAdmin }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState('');
  const [linkDraft, setLinkDraft] = useState({});

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('app_banners').select('*').order('placement').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
    if (error) alert('Tabela de banners não encontrada. Rode o arquivo supabase/banners.sql no Supabase.\n\n' + error.message);
    setItems(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const upload = async (placement, file) => {
    if (!file) return;
    setUploading(placement);
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `banner-${placement}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('barber-photos').upload(fileName, await file.arrayBuffer(), { contentType: file.type || 'image/jpeg' });
      if (upErr) throw upErr;
      const url = supabase.storage.from('barber-photos').getPublicUrl(fileName).data.publicUrl;
      await invokeAdmin('admin-banners', { action: 'insert', placement, image_url: url });
      await load();
    } catch (e) { alert('Erro ao enviar: ' + e.message); }
    setUploading('');
  };

  const patch = async (id, values) => {
    try { await invokeAdmin('admin-banners', { action: 'update', id, values }); }
    catch (e) { alert('Erro: ' + e.message); return; }
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...values } : i));
  };

  const remove = async (b) => {
    if (!window.confirm('Apagar este banner? Ele some do app na hora.')) return;
    try { await invokeAdmin('admin-banners', { action: 'delete', id: b.id }); }
    catch (e) { alert('Erro: ' + e.message); return; }
    setItems(prev => prev.filter(i => i.id !== b.id));
  };

  const move = async (placement, idx, dir) => {
    const list = items.filter(i => i.placement === placement);
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    const ids = list.map(x => x.id);
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    try { await invokeAdmin('admin-banners', { action: 'reorder', order: ids }); }
    catch (e) { alert('Erro: ' + e.message); }
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-white flex items-center gap-2"><Image size={20} className="text-pink-400"/> Banners do app</h2>
        <button onClick={load} className="p-2 bg-slate-800 rounded-lg text-slate-300">{loading ? <Loader2 size={15} className="animate-spin"/> : <RefreshCw size={15}/>}</button>
      </div>
      <p className="text-[11px] text-slate-400">As mudanças aparecem para os clientes na próxima vez que abrirem o app. Sem nenhum banner ativo, o app mostra as imagens padrão.</p>
      {BANNER_PLACEMENTS.map(pl => {
        const list = items.filter(i => i.placement === pl.id);
        return (
          <div key={pl.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div>
              <p className="text-sm font-black text-white">{pl.label}</p>
              <p className="text-[10px] text-slate-400">{pl.hint}</p>
            </div>
            {list.length === 0 && !loading && <p className="text-xs text-slate-500">Nenhum banner. O app está usando a imagem padrão.</p>}
            {list.map((b, idx) => (
              <div key={b.id} className={`bg-slate-800 rounded-xl p-3 space-y-2 ${b.active ? '' : 'opacity-50'}`}>
                <div className="flex gap-3">
                  <img src={b.image_url} alt="" className="w-24 h-16 object-cover rounded-lg flex-shrink-0 bg-slate-700"/>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button onClick={() => patch(b.id, { active: !b.active })} className={`px-2 py-1 rounded-lg text-[10px] font-black ${b.active ? 'bg-green-900/50 text-green-300' : 'bg-slate-700 text-slate-300'}`}>{b.active ? 'Ativo' : 'Desativado'}</button>
                      <button onClick={() => move(pl.id, idx, -1)} disabled={idx === 0} className="p-1 rounded-lg bg-slate-700 text-slate-300 disabled:opacity-30"><ChevronLeft size={14}/></button>
                      <button onClick={() => move(pl.id, idx, 1)} disabled={idx === list.length - 1} className="p-1 rounded-lg bg-slate-700 text-slate-300 disabled:opacity-30"><ChevronRight size={14}/></button>
                      <button onClick={() => remove(b)} className="p-1 rounded-lg bg-red-900/40 text-red-300 ml-auto"><Trash2 size={14}/></button>
                    </div>
                    <div className="flex gap-1.5">
                      <input value={linkDraft[b.id] ?? b.link_url ?? ''} onChange={e => setLinkDraft(d => ({ ...d, [b.id]: e.target.value }))} placeholder="Link ao tocar (opcional)"
                        className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none"/>
                      {(linkDraft[b.id] !== undefined && linkDraft[b.id] !== (b.link_url || '')) && (
                        <button onClick={() => patch(b.id, { link_url: linkDraft[b.id].trim() || null })} className="px-2 rounded-lg bg-blue-600 text-white text-[10px] font-black">Salvar</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <label className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer ${uploading === pl.id ? 'bg-slate-700 text-slate-300' : 'bg-pink-600 text-white'}`}>
              {uploading === pl.id ? <><Loader2 size={16} className="animate-spin"/> Enviando…</> : <><Plus size={16}/> Adicionar imagem</>}
              <input type="file" accept="image/*" className="hidden" disabled={!!uploading} onChange={e => { upload(pl.id, e.target.files?.[0]); e.target.value = ''; }}/>
            </label>
          </div>
        );
      })}
    </div>
  );
};

// ─── WELCOME POPUP ────────────────────────────────────────────────────────────
const WelcomePopup = ({ onClose }) => {
  const banners = useBanners('welcome_popup');
  const b = banners && banners[0];
  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={onClose}/>
      <div className="relative bg-white w-full max-w-[360px] h-[70vh] rounded-[3rem] overflow-hidden shadow-2xl flex flex-col">
        <div className="flex-1 w-full overflow-hidden" onClick={() => b?.link_url && openBannerLink(b.link_url)}>
          {banners === null ? <div className="w-full h-full bg-slate-100 animate-pulse"/> : <img src={b?.image_url || imgPopup} alt="Bem-vindo" className="w-full h-full object-cover"/>}
        </div>
        <div className="p-6 bg-white w-full flex items-center justify-center"><Button variant="secondary" onClick={onClose} className="w-full py-4 text-lg shadow-xl shadow-blue-600/20">Começar Agora</Button></div>
      </div>
    </div>
  );
};

// ─── GUEST MODE MODAL ─────────────────────────────────────────────────────────
const GuestModeModal = ({ isOpen, onClose, onSelectGuestMode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[900] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white w-full max-w-sm rounded-3xl p-7 shadow-2xl">
        <h2 className="text-xl font-black text-slate-900 mb-1 text-center">Explorar como Convidado</h2>
        <p className="text-xs text-slate-400 text-center mb-7">Escolha como deseja visualizar o app</p>
        <div className="space-y-3">
          <button onClick={()=>onSelectGuestMode('client')} className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40 transition-all active:scale-95 text-left">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-200"><User size={22} className="text-white"/></div>
            <div><p className="font-black text-slate-900 text-sm">Ver como Cliente</p><p className="text-[10px] text-slate-400 mt-0.5">Explore serviços, profissionais e agendamentos</p></div>
          </button>
          <button onClick={()=>onSelectGuestMode('barber')} className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 bg-slate-50 hover:border-slate-700 transition-all active:scale-95 text-left">
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center flex-shrink-0"><Scissors size={22} className="text-white"/></div>
            <div><p className="font-black text-slate-900 text-sm">Ver como Profissional</p><p className="text-[10px] text-slate-400 mt-0.5">Simule o painel, agenda e serviços (sem salvar)</p></div>
          </button>
        </div>
        <button onClick={onClose} className="w-full mt-5 text-slate-400 font-bold text-xs py-2">Cancelar</button>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
/// WELCOME SCREEN — tela inicial do aplicativo
// ════════════════════════════════════════════════════════════════════════════
const WelcomeScreen = ({ onSelectMode, isDark, onToggleDark }) => {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);

  // Gatilho secreto do admin (25 cliques na tesoura / logo da tela inicial)
  const clickTimerRef = useRef(null);
  const clickCountRef = useRef(0);

  const handleSecretAdminTrigger = () => {
    clickCountRef.current += 1;
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);

    if (clickCountRef.current >= 25) {
      clickCountRef.current = 0;
      window.history.pushState({}, '', '/estrela2016-v2');
      window.location.reload();
      return;
    }

    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 800);
  };

  const handleGuestMode = (guestType) => {
    setShowGuestModal(false);
    onSelectMode(guestType === 'client' ? 'guest' : 'guest-barber');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center relative overflow-hidden"
      style={{ backgroundImage: `url('/backgr.png')`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[2px] z-0"/>
      <div className="absolute top-6 right-6 z-20"><DarkModeToggle isDark={isDark} onToggle={onToggleDark}/></div>
      <div className="relative z-10 flex flex-col items-center">
        <div onClick={handleSecretAdminTrigger} className="w-24 h-24 bg-blue-600 rounded-[2rem] flex items-center justify-center mb-8 rotate-3 shadow-2xl shadow-blue-900/50 cursor-pointer select-none active:scale-95 transition-transform">
          <Scissors size={40} className="text-white"/>
        </div>
        <h1 onClick={handleSecretAdminTrigger} className="text-4xl font-black text-white italic mb-2 tracking-tighter cursor-pointer select-none">
          SALÃO<span className="text-blue-500">DIGITAL</span>
        </h1>
        <div className="w-full max-w-xs space-y-3 mt-10">
          <Button variant="secondary" onClick={() => onSelectMode('client')}><User size={16}/> Sou Cliente</Button>
          <Button variant="primary" onClick={() => setShowGuestModal(true)} className="bg-slate-700 hover:bg-slate-600 text-white border-none shadow-lg"><Eye size={16}/> Explorar como Convidado</Button>
          <div className="py-2 flex items-center gap-4"><div className="h-[1px] bg-white/20 flex-1"/><span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ou</span><div className="h-[1px] bg-white/20 flex-1"/></div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white border-none shadow-lg shadow-blue-900/40" onClick={() => onSelectMode('barber')}><Scissors size={16}/> Sou Profissional</Button>
          <button onClick={() => setShowPrivacy(true)} className="mt-6 text-[10px] text-slate-400 underline uppercase tracking-widest font-bold opacity-60 hover:opacity-100">Política de Privacidade</button>
        </div>
      </div>
      <PrivacyModal isOpen={showPrivacy} onClose={() => setShowPrivacy(false)}/>
      <GuestModeModal isOpen={showGuestModal} onClose={() => setShowGuestModal(false)} onSelectGuestMode={handleGuestMode}/>
    </div>
  );
};

/// ════════════════════════════════════════════════════════════════════════════
/// AUTH SCREEN — login/cadastro de barbeiros e clientes
// ════════════════════════════════════════════════════════════════════════════
const generateNonce = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
};

const sha256Hex = async (text) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
};

const AuthScreen = ({ userType, onBack, onLogin, onRegister, isDark, onToggleDark }) => {
  const [mode, setMode] = useState('login');

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBy, setLoginBy] = useState('phone');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Usuário vindo de login social (Google ou Apple) que ainda não tem perfil
  const [socialUser, setSocialUser] = useState(null);
  const [phoneForSocial, setPhoneForSocial] = useState('');
  const [nameForSocial, setNameForSocial] = useState('');

  const [noAccountHint, setNoAccountHint] = useState(false);
  const [duplicateHint, setDuplicateHint] = useState(null);

  // Login com Apple só aparece no app do iPhone; o Google fica escondido no iPhone
  const isIosApp = Capacitor.getPlatform() === 'ios';

  const regNameValid = regName.trim().length >= 2;
  const regPhoneValid = getPhoneDigits(regPhone).length === 11;
  const regEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim());
  const regPasswordValid = regPassword.length >= 6;

  const loginPhoneDigits = getPhoneDigits(loginPhone).length;
  const loginPhoneValid = loginPhoneDigits === 10 || loginPhoneDigits === 11;
  const loginEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim());
  const loginPasswordValid = loginPassword.length >= 6;

  const phoneSocialValid = getPhoneDigits(phoneForSocial).length === 11;
  const socialNameKnown = !!(socialUser && socialUser.name && socialUser.name.trim().length >= 2);
  const socialNameValid = socialNameKnown || nameForSocial.trim().length >= 2;

  const handleRegPhoneChange = (e) => setRegPhone(applyPhoneMask(e.target.value));
  const handleLoginPhoneChange = (e) => setLoginPhone(applyPhoneMask(e.target.value));
  const handlePhoneSocialChange = (e) => setPhoneForSocial(applyPhoneMask(e.target.value));

  // Gatilho secreto otimizado com reset por tempo (25 cliques)
  const clickTimerRef = useRef(null);
  const clickCountRef = useRef(0);

  const handleSecretAdminTrigger = () => {
    clickCountRef.current += 1;
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);

    if (clickCountRef.current >= 25) {
      clickCountRef.current = 0;
      window.location.hash = 'estrela2016-v2';
      window.location.reload();
      return;
    }

    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 800);
  };

  const classifyDuplicateError = (err) => {
    const msg = (err && err.message) || '';
    const lower = msg.toLowerCase();
    const isDup =
      lower.includes('duplicate') ||
      lower.includes('unique') ||
      lower.includes('já existe') ||
      lower.includes('already exists') ||
      lower.includes('já cadastrado');
    if (!isDup) return null;
    if (lower.includes('phone') || lower.includes('telefone')) return 'phone';
    if (lower.includes('email') || lower.includes('e-mail')) return 'email';
    return 'other';
  };

  const friendlyAuthError = (err, fallback) => {
    const kind = classifyDuplicateError(err);
    if (kind === 'phone') return 'Já existe uma conta com este telefone. Faça login em vez de cadastrar.';
    if (kind === 'email') return 'Já existe uma conta com este e-mail. Faça login em vez de cadastrar.';
    if (kind === 'other') return 'Já existe uma conta com esses dados.';
    return (err && err.message) || fallback;
  };

  const getPhoneVariants = (digits) => {
    const variants = [digits];
    if (digits.length === 11 && digits[2] === '9') {
      variants.push(digits.slice(0, 2) + digits.slice(3));
    }
    return variants;
  };

  const phoneAlreadyRegistered = async (digits) => {
    const { data, error } = await supabase.rpc('phone_exists', {
      p_phones: getPhoneVariants(digits),
    });
    if (error) throw new Error('Não foi possível verificar o telefone. Tente novamente.');
    return data === true;
  };

  const redirectToLoginWithPhone = (digits) => {
    setLoginBy('phone');
    setLoginPhone(applyPhoneMask(digits));
    setLoginPassword('');
    setNoAccountHint(false);
    setMode('login');
    setError('Este telefone já tem uma conta cadastrada. Faça login para continuar.');
  };

  // Garante a gravação do created_at se o perfil estiver com o campo nulo
  const ensureCreatedAt = async (profileId) => {
    if (!profileId) return;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('created_at')
        .eq('id', profileId)
        .maybeSingle();

      if (data && !data.created_at) {
        await supabase
          .from('profiles')
          .update({ created_at: new Date().toISOString() })
          .eq('id', profileId);
      }
    } catch (e) {
      console.error('[AuthScreen] Erro ao atualizar created_at:', e);
    }
  };

  const handleRegister = async () => {
    setError('');
    if (!regNameValid) { setError('Digite seu nome (pelo menos 2 letras).'); return; }
    if (!regPhoneValid) { setError('WhatsApp deve ter 11 dígitos (DDD + número com 9).'); return; }
    if (!regEmailValid) { setError('Digite um e-mail válido.'); return; }
    if (!regPasswordValid) { setError('Senha deve ter pelo menos 6 caracteres.'); return; }

    setLoading(true);
    try {
      const email = regEmail.trim().toLowerCase();
      const phone = getPhoneDigits(regPhone);

      if (await phoneAlreadyRegistered(phone)) {
        redirectToLoginWithPhone(phone);
        return;
      }

      await onRegister(
        regName.trim(),
        phone,
        regPassword,
        null,
        email
      );

      // Verificação de segurança pós-registro para garantir created_at
      const { data: createdProf } = await supabase
        .from('profiles')
        .select('id')
        .eq('phone', phone)
        .maybeSingle();
      if (createdProf?.id) await ensureCreatedAt(createdProf.id);

    } catch (err) {
      setError(friendlyAuthError(err, 'Erro ao cadastrar. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setError('');
    setNoAccountHint(false);

    if (loginBy === 'phone') {
      if (!loginPhoneValid) { setError('WhatsApp deve ter 10 ou 11 dígitos.'); return; }
      setLoading(true);
      try {
        const phoneDigits = getPhoneDigits(loginPhone);
        const { data: prof } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone', phoneDigits)
          .maybeSingle();

        if (prof?.id) await ensureCreatedAt(prof.id);

        await onLogin(phoneDigits, loginPassword || null, null, 'phone');
      } catch (err) {
        setError(err.message || 'Não foi possível entrar. Verifique telefone e senha.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!loginEmailValid) { setError('Digite um e-mail válido.'); return; }
    if (!loginPasswordValid) { setError('Senha deve ter pelo menos 6 caracteres.'); return; }

    setLoading(true);
    try {
      const email = loginEmail.trim().toLowerCase();
      const { data: prof } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (prof?.id) await ensureCreatedAt(prof.id);

      await onLogin(email, loginPassword, null, 'email');
    } catch (err) {
      setError(err.message || 'Não encontramos uma conta com este e-mail.');
      setNoAccountHint(true);
    } finally {
      setLoading(false);
    }
  };

  const handleGoToRegisterFromEmail = () => {
    setRegName('');
    setRegEmail(loginEmail.trim());
    setRegPassword(loginPassword);
    setRegPhone('');
    setError('');
    setNoAccountHint(false);
    setMode('register');
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      if (isAndroidApp()) {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: ANDROID_AUTH_REDIRECT, skipBrowserRedirect: true },
        });
        if (error) throw error;
        await CapBrowser.open({ url: data.url, presentationStyle: 'popover' });
        setTimeout(() => setGoogleLoading(false), 1500);
        return;
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (err) {
      setError('Erro ao conectar com o Google. Tente novamente.');
      setGoogleLoading(false);
    }
  };

  // Verifica se há sessão de login social (Google/Apple).
  const checkSocialSession = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const provider = user?.app_metadata?.provider;
    if (!user || (provider !== 'google' && provider !== 'apple')) return;

    let { data: existingProfile } = await supabase
      .from('profiles').select('*').eq('id', user.id).maybeSingle();

    if (!existingProfile && user.email) {
      const { data: byEmail, error: emailLookupErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', user.email)
        .eq('role', userType)
        .not('phone', 'is', null)
        .neq('phone', '')
        .maybeSingle();
      if (emailLookupErr) {
        console.error('[AuthScreen] Falha ao buscar perfil por e-mail (' + provider + '):', emailLookupErr);
      }
      existingProfile = byEmail || null;
    }

    if (existingProfile) {
      if (!existingProfile.created_at) {
        await ensureCreatedAt(existingProfile.id);
        existingProfile.created_at = new Date().toISOString();
      }
      try { await onLogin(existingProfile.phone, null, existingProfile); }
      catch (err) { setError(err.message || 'Erro ao entrar com ' + (provider === 'apple' ? 'Apple.' : 'Google.')); }
    } else {
      setSocialUser({
        id: user.id,
        provider,
        email: user.email,
        name: user.user_metadata?.full_name || user.user_metadata?.name || '',
        avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || '',
      });
    }
  };

  const handleAppleLogin = async () => {
    if (!isIosApp) return;
    setError('');
    setAppleLoading(true);
    try {
      const { AppleSignIn, SignInScope } = await import('@capawesome/capacitor-apple-sign-in');

      const rawNonce = generateNonce();
      const hashedNonce = await sha256Hex(rawNonce);

      const result = await AppleSignIn.signIn({
        scopes: [SignInScope.Email, SignInScope.FullName],
        nonce: hashedNonce,
      });

      const idToken = result?.idToken;
      if (!idToken) throw new Error('Não recebemos a autorização da Apple.');

      const { error: signInErr } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: idToken,
        nonce: rawNonce,
      });
      if (signInErr) throw signInErr;

      const given = result.givenName || '';
      const family = result.familyName || '';
      const fullName = (given + ' ' + family).trim();
      if (fullName) {
        const { error: metaErr } = await supabase.auth.updateUser({
          data: { full_name: fullName, name: fullName },
        });
        if (metaErr) console.error('[AuthScreen] Falha ao salvar nome da Apple:', metaErr);
      }

      await checkSocialSession();
    } catch (err) {
      const msg = ((err && err.message) || '').toLowerCase();
      const code = String((err && err.code) || '').toLowerCase();
      const cancelled =
        msg.includes('cancel') || msg.includes('1001') || code.includes('cancel') || code === '1001';
      if (!cancelled) {
        console.error('[AuthScreen] Erro no login Apple:', err);
        setError('Erro ao conectar com a Apple. Tente novamente.');
      }
    } finally {
      setAppleLoading(false);
    }
  };

  useEffect(() => {
    checkSocialSession();
  }, []);

  useEffect(() => {
    if (!isAndroidApp()) return;
    let handle;
    CapAppPlugin.addListener('appUrlOpen', async ({ url }) => {
      try {
        if (await completeNativeOAuth(url)) await checkSocialSession();
      } catch (e) {
        setError('Não foi possível concluir o login com o Google. Tente novamente.');
      } finally {
        setGoogleLoading(false);
      }
    }).then(h => { handle = h; }).catch(() => {});
    return () => { try { handle && handle.remove(); } catch (_) {} };
  }, []);

  const handleSaveSocialPhone = async () => {
    if (!socialNameValid) { setError('Digite seu nome (pelo menos 2 letras).'); return; }
    if (!phoneSocialValid) { setError('WhatsApp inválido.'); return; }
    setLoading(true); setError('');
    try {
      const digits = getPhoneDigits(phoneForSocial);

      if (await phoneAlreadyRegistered(digits)) {
        await supabase.auth.signOut();
        setSocialUser(null);
        setPhoneForSocial('');
        setNameForSocial('');
        redirectToLoginWithPhone(digits);
        return;
      }

      const finalName = socialNameKnown ? socialUser.name.trim() : nameForSocial.trim();

      await onRegister(
        finalName,
        digits,
        socialUser.provider + '-' + socialUser.id,
        { ...socialUser, name: finalName },
        socialUser.email,
      );

      if (socialUser?.id) await ensureCreatedAt(socialUser.id);
    } catch (err) {
      setError(friendlyAuthError(err, 'Erro ao finalizar cadastro.'));
    } finally {
      setLoading(false);
    }
  };

  if (socialUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative">
        <div className="absolute top-6 left-6">
          <button onClick={() => { setSocialUser(null); setPhoneForSocial(''); setNameForSocial(''); setError(''); supabase.auth.signOut(); }}
            className="p-2 bg-white rounded-full shadow-sm"><ChevronLeft size={24}/></button>
        </div>
        <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden mb-3 border-2 border-slate-200">
              {socialUser.avatar_url
                ? <img src={socialUser.avatar_url} className="w-full h-full object-cover" alt="Avatar"/>
                : <User size={28} className="text-slate-400"/>}
            </div>
            {socialNameKnown && <p className="font-black text-slate-900 text-base">{socialUser.name}</p>}
            <p className="text-xs text-slate-400">{socialUser.email}</p>
          </div>
          <h2 className="text-lg font-black text-center text-slate-900 mb-1">
            {socialNameKnown ? 'Só falta o WhatsApp' : 'Só faltam seu nome e WhatsApp'}
          </h2>
          <p className="text-center text-slate-400 text-xs mb-6">Precisamos do seu número para confirmar agendamentos.</p>
          {error && <div className="mb-4 p-3 bg-red-50 text-red-500 text-xs font-bold rounded-lg border border-red-100">{error}</div>}
          <div className="space-y-4">
            {!socialNameKnown && (
              <div>
                <input type="text" value={nameForSocial} onChange={e => setNameForSocial(e.target.value)}
                  placeholder="Seu nome (aparece pros clientes)"
                  maxLength={60}
                  className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                    ${nameForSocial.length > 0 ? (socialNameValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                {nameForSocial.length > 0 && !socialNameValid && (
                  <p className="text-[10px] text-red-500 font-bold mt-1 ml-1">Digite pelo menos 2 letras</p>
                )}
              </div>
            )}
            <div>
              <input type="tel" value={phoneForSocial} onChange={handlePhoneSocialChange}
                placeholder="WhatsApp: (41) 99999-9999"
                className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                  ${phoneForSocial.length > 0 ? (phoneSocialValid ? 'border-green-400' : 'border-amber-300') : 'border-slate-200 focus:border-blue-500'}`}/>
              {phoneForSocial.length > 0 && (
                <p className={`text-[10px] font-bold mt-1 ml-1 ${phoneSocialValid ? 'text-green-600' : 'text-amber-500'}`}>
                  {getPhoneDigits(phoneForSocial).length}/11 dígitos {phoneSocialValid ? '✓' : ''}
                </p>
              )}
            </div>
            <Button onClick={handleSaveSocialPhone} loading={loading} disabled={!phoneSocialValid || !socialNameValid}>
              Finalizar cadastro
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative">
      <div className="absolute top-6 left-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm"><ChevronLeft size={24}/></button>
      </div>
      <div className="absolute top-6 right-6">
        <DarkModeToggle isDark={isDark} onToggle={onToggleDark}/>
      </div>

      <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-xl">
        <h2 onClick={handleSecretAdminTrigger} className="text-2xl font-black text-center mb-2 cursor-pointer select-none">
          {userType === 'barber' ? 'Área Profissional' : 'Área do Cliente'}
        </h2>
        <p className="text-center text-slate-400 mb-6 text-sm">
          {mode === 'login' ? 'Faça login para continuar' : 'Crie sua conta agora'}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-500 text-xs font-bold rounded-lg border border-red-100">{error}</div>
        )}

        <div className="space-y-4">
          {!isIosApp && (
            <button onClick={handleGoogleLogin} disabled={googleLoading || appleLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-60 shadow-sm">
              {googleLoading
                ? <Loader2 size={18} className="animate-spin text-slate-400"/>
                : <svg width="18" height="18" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M47.532 24.552c0-1.636-.147-3.2-.42-4.704H24v9.02h13.204c-.572 3.048-2.3 5.628-4.9 7.356v6.108h7.932c4.644-4.272 7.296-10.572 7.296-17.78z" fill="#4285F4"/>
                    <path d="M24 48c6.48 0 11.916-2.148 15.888-5.832l-7.932-6.108c-2.148 1.44-4.896 2.292-7.956 2.292-6.12 0-11.304-4.14-13.164-9.696H2.64v6.3C6.6 42.78 14.76 48 24 48z" fill="#34A853"/>
                    <path d="M10.836 28.656A14.82 14.82 0 0 1 9.96 24c0-1.62.276-3.192.876-4.656v-6.3H2.64A23.956 23.956 0 0 0 0 24c0 3.876.924 7.548 2.64 10.956l8.196-6.3z" fill="#FBBC05"/>
                    <path d="M24 9.552c3.456 0 6.552 1.188 8.988 3.528l6.732-6.732C35.904 2.388 30.468 0 24 0 14.76 0 6.6 5.22 2.64 13.044l8.196 6.3c1.86-5.556 7.044-9.792 13.164-9.792z" fill="#EA4335"/>
                  </svg>}
              {googleLoading ? 'Conectando...' : 'Continuar com Google'}
            </button>
          )}

          {isIosApp && (
            <button onClick={handleAppleLogin} disabled={appleLoading || googleLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-black border-2 border-black rounded-xl font-bold text-sm text-white hover:bg-slate-900 active:scale-95 transition-all disabled:opacity-60 shadow-sm">
              {appleLoading
                ? <Loader2 size={18} className="animate-spin text-white"/>
                : <svg width="18" height="18" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
                  </svg>}
              {appleLoading ? 'Conectando...' : 'Continuar com Apple'}
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="h-[1px] bg-slate-200 flex-1"/>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">ou</span>
            <div className="h-[1px] bg-slate-200 flex-1"/>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <input type="text" value={regName} onChange={e => setRegName(e.target.value)}
                  placeholder="Seu nome (aparece pros clientes)"
                  maxLength={60}
                  className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                    ${regName.length > 0 ? (regNameValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                {regName.length > 0 && !regNameValid && (
                  <p className="text-[10px] text-red-500 font-bold mt-1 ml-1">Digite pelo menos 2 letras</p>
                )}
              </div>

              <div>
                <input type="tel" value={regPhone} onChange={handleRegPhoneChange}
                  placeholder="WhatsApp: (41) 99999-9999"
                  className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                    ${regPhone.length > 0 ? (regPhoneValid ? 'border-green-400' : 'border-amber-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                {regPhone.length > 0 && (
                  <p className={`text-[10px] font-bold mt-1 ml-1 ${regPhoneValid ? 'text-green-600' : 'text-amber-500'}`}>
                    {getPhoneDigits(regPhone).length}/11 dígitos {regPhoneValid ? '✓' : ''}
                  </p>
                )}
              </div>

              <div>
                <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)}
                  placeholder="E-mail"
                  className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                    ${regEmail.length > 0 ? (regEmailValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                {regEmail.length > 0 && !regEmailValid && (
                  <p className="text-[10px] text-red-500 font-bold mt-1 ml-1">E-mail inválido</p>
                )}
              </div>

              <div className="relative">
                <input type={showRegPassword ? 'text' : 'password'} value={regPassword}
                  onChange={e => setRegPassword(e.target.value)} placeholder="Senha (mín. 6 caracteres)"
                  className={`w-full p-3 pr-10 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                    ${regPassword.length > 0 ? (regPasswordValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                <button onClick={() => setShowRegPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showRegPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                </button>
              </div>

              <Button onClick={handleRegister} loading={loading}>Cadastrar</Button>
            </>
          )}

          {mode === 'login' && (
            <>
              <div className="flex rounded-xl overflow-hidden border-2 border-slate-200">
                <button onClick={() => { setLoginBy('phone'); setError(''); }}
                  className={`flex-1 py-2.5 text-xs font-black uppercase tracking-tight transition-all
                    ${loginBy === 'phone' ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 hover:bg-slate-50'}`}>
                  📱 Telefone
                </button>
                <button onClick={() => { setLoginBy('email'); setError(''); }}
                  className={`flex-1 py-2.5 text-xs font-black uppercase tracking-tight transition-all
                    ${loginBy === 'email' ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 hover:bg-slate-50'}`}>
                  ✉️ E-mail
                </button>
              </div>

              {loginBy === 'phone' && (
                <>
                  <div>
                    <input type="tel" value={loginPhone} onChange={handleLoginPhoneChange}
                      placeholder="WhatsApp: (41) 99999-9999"
                      className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                        ${loginPhone.length > 0 ? (loginPhoneValid ? 'border-green-400' : 'border-amber-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                    {loginPhone.length > 0 && (
                      <p className={`text-[10px] font-bold mt-1 ml-1 ${loginPhoneValid ? 'text-green-600' : 'text-amber-500'}`}>
                        {getPhoneDigits(loginPhone).length} dígitos {loginPhoneValid ? '✓' : '(precisa de 10 ou 11)'}
                      </p>
                    )}
                  </div>
                  <div className="relative">
                    <input type={showLoginPassword ? 'text' : 'password'} value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)} placeholder="Senha (opcional para contas antigas)"
                      className="w-full p-3 pr-10 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-blue-500 transition-colors"/>
                    <button onClick={() => setShowLoginPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showLoginPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-400 font-bold text-center -mt-2">
                    Contas criadas antes desta versão podem entrar só com o telefone
                  </p>
                </>
              )}

              {loginBy === 'email' && (
                <>
                  <div>
                    <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)}
                      placeholder="E-mail"
                      className={`w-full p-3 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                        ${loginEmail.length > 0 ? (loginEmailValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                    {loginEmail.length > 0 && !loginEmailValid && (
                      <p className="text-[10px] text-red-500 font-bold mt-1 ml-1">E-mail inválido</p>
                    )}
                  </div>
                  <div className="relative">
                    <input type={showLoginPassword ? 'text' : 'password'} value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)} placeholder="Senha (mín. 6 caracteres)"
                      className={`w-full p-3 pr-10 bg-slate-50 border-2 rounded-xl outline-none transition-colors
                        ${loginPassword.length > 0 ? (loginPasswordValid ? 'border-green-400' : 'border-red-300') : 'border-slate-200 focus:border-blue-500'}`}/>
                    <button onClick={() => setShowLoginPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showLoginPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                    </button>
                  </div>
                  {noAccountHint && (
                    <button onClick={handleGoToRegisterFromEmail}
                      type="button"
                      className="w-full text-xs font-bold text-blue-600 -mt-2">
                      Não encontramos essa conta. Criar cadastro com este e-mail →
                    </button>
                  )}
                </>
              )}

              <Button onClick={handleLogin} loading={loading}>Entrar</Button>
            </>
          )}

          <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            className="w-full text-blue-600 font-bold text-sm mt-2">
            {mode === 'login' ? 'Criar nova conta' : 'Já tenho conta'}
          </button>
        </div>
      </div>
    </div>
  );

};
const BarberOnboarding = ({ user, onComplete, onSkip, supabase: sb }) => {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const TOTAL_STEPS = 6;

  const today = new Date();

  const [address, setAddress] = useState(user.address || '');
  const [selectedServices, setSelectedServices] = useState(user.my_services || []);
  const [duration, setDuration] = useState(user.appointment_duration || '30min');
  const [capturedLocation, setCapturedLocation] = useState({ lat: user.latitude, lng: user.longitude });

  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [workPhotos, setWorkPhotos] = useState(user.work_photos || []);
  const [uploadingWorkPhoto, setUploadingWorkPhoto] = useState(false);

  const [availableSlots, setAvailableSlots] = useState(user.available_slots || {});
  const [selectedDateConfig, setSelectedDateConfig] = useState(today.toISOString().split('T')[0]);
  const [configCalYear, setConfigCalYear] = useState(today.getFullYear());
  const [configCalMonth, setConfigCalMonth] = useState(today.getMonth());

  const [isVisible, setIsVisible] = useState(user.is_visible || false);
  const [customServices, setCustomServices] = useState(user.custom_services || []);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcDuration, setNewSvcDuration] = useState('45min');
  const [activating, setActivating] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const myLink = getPublicUrl(generateSlug(user.name, user.id));

  const addCustomService = () => {
    if (!newSvcName.trim() || !newSvcPrice) return;
    setCustomServices(prev => [...prev, { id: `custom-${Date.now()}`, name: newSvcName.trim(), price: Number(newSvcPrice), duration: newSvcDuration, isCustom: true }]);
    setNewSvcName(''); setNewSvcPrice(''); setNewSvcDuration('45min'); setShowAddCustom(false);
  };
  const removeCustomService = (id) => setCustomServices(prev => prev.filter(cs => cs.id !== id));
  const [bio, setBio] = useState(user.bio || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [autoConfirm, setAutoConfirm] = useState(user.auto_confirm_loyal !== false);

  const filteredTimeSlots = duration === '1h' ? GLOBAL_TIME_SLOTS.filter(s => s.endsWith(':00')) : GLOBAL_TIME_SLOTS;
  const daysInConfigMonth = getDaysInMonth(configCalYear, configCalMonth);
 const slotsForSelectedDay = availableSlots[selectedDateConfig] || [];
  const currentMonthIndex = today.getFullYear() * 12 + today.getMonth();
const configMonthIndex = configCalYear * 12 + configCalMonth;
const isPastMonth = configMonthIndex < currentMonthIndex;
const isPrevConfigDisabled = configMonthIndex <= currentMonthIndex - 12; // volta até 12 meses

const goToMonth = (d) => {
  setConfigCalYear(d.getFullYear());
  setConfigCalMonth(d.getMonth());
  const isCurrent = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
  setSelectedDateConfig(isCurrent ? localISO(today) : formatDate(d.getFullYear(), d.getMonth(), 1));
};
const goConfigPrev = () => { if (!isPrevConfigDisabled) goToMonth(new Date(configCalYear, configCalMonth - 1, 1)); };
const goConfigNext = () => goToMonth(new Date(configCalYear, configCalMonth + 1, 1));
  const toggleSlotForDate = (date, slot) => {
    const slotsForDay = [...(availableSlots[date] || [])];
     const isOpen = slotsForDay.includes(slot);
    const updatedDaySlots = isOpen ? slotsForDay.filter(s => s !== slot) : [...slotsForDay, slot].sort();
    setAvailableSlots(prev => ({ ...prev, [date]: updatedDaySlots }));
  };

  const selectAllSlotsForDay = (date) => {
    setAvailableSlots(prev => ({ ...prev, [date]: [...filteredTimeSlots] }));
  };

  const deselectAllSlotsForDay = (date) => {
    setAvailableSlots(prev => ({ ...prev, [date]: [] }));
  };

  const markAllDaysInMonth = () => {
    setAvailableSlots(prev => {
      const next = { ...prev };
      for (let i = 1; i <= daysInConfigMonth; i++) {
        const date = formatDate(configCalYear, configCalMonth, i);
        next[date] = [...filteredTimeSlots];
      }
      return next;
    });
  };

  const unmarkAllDaysInMonth = () => {
    setAvailableSlots(prev => {
      const next = { ...prev };
      for (let i = 1; i <= daysInConfigMonth; i++) {
        const date = formatDate(configCalYear, configCalMonth, i);
        next[date] = [];
      }
      return next;
    });
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) { alert('Geolocalização não disponível'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCapturedLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        alert('Localização capturada!');
      },
      () => alert('Erro ao capturar localização.')
    );
  };

  const setServicePrice = (id, price) => setSelectedServices(prev => prev.map(s => s.id === id ? { ...s, price: price === '' ? '' : Number(price) } : s));
  const toggleService = (id, defaultPrice) => {
    const exists = selectedServices.find(s => s.id === id);
    if (exists) {
      setSelectedServices(prev => prev.filter(s => s.id !== id));
    } else {
      setSelectedServices(prev => [...prev, { id, price: defaultPrice }]);
    }
  };

  const handleUploadAvatar = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `avatar-${user.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await sb.storage
        .from('barber-photos')
        .upload(fileName, arrayBuffer, { contentType: file.type || 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = sb.storage.from('barber-photos').getPublicUrl(fileName);
      setAvatarUrl(publicUrl);
    } catch (err) {
      console.error('[handleUploadAvatar onboarding]', err);
      alert('Erro ao carregar foto: ' + (err?.message || 'tente novamente.'));
    } finally {
      setUploadingAvatar(false);
      event.target.value = '';
    }
  };

  const handleUploadWorkPhoto = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (workPhotos.length >= 10) { alert('Máximo 10 fotos.'); return; }
    setUploadingWorkPhoto(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `work-${user.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await sb.storage
        .from('barber-photos')
        .upload(fileName, arrayBuffer, { contentType: file.type || 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = sb.storage.from('barber-photos').getPublicUrl(fileName);
      setWorkPhotos(prev => [...prev, publicUrl]);
    } catch (err) {
      console.error('[handleUploadWorkPhoto onboarding]', err);
      alert('Erro: ' + (err?.message || 'tente novamente.'));
    } finally {
      setUploadingWorkPhoto(false);
      event.target.value = '';
    }
  };

  const handleRemoveWorkPhoto = (index) => {
    setWorkPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const persistProfile = async (visible) => {
    const slug = generateSlug(user.name, user.id);
    const updateData = {
      address,
      latitude: capturedLocation?.lat || null,
      longitude: capturedLocation?.lng || null,
      my_services: (selectedServices || []).map(s => ({ ...s, price: Number(s.price) || 0 })),
      custom_services: customServices,
      appointment_duration: duration,
      avatar_url: avatarUrl,
      work_photos: workPhotos,
      available_slots: availableSlots,
      is_visible: visible,
      bio: (bio || '').slice(0, 20),
      phone: phone || user.phone || null,
      auto_confirm_loyal: autoConfirm,
      onboarding_done: true,
      slug,
    };
    let payload = { ...updateData };
    for (let i = 0; i < 6; i++) {
      const { error } = await sb.from('profiles').update(payload).eq('id', user.id);
      if (!error) break;
      const m = /column "?([a-z_]+)"? .*does not exist|Could not find the '([a-z_]+)' column/i.exec(error.message || '');
      const col = m && (m[1] || m[2]);
      if (col && col in payload) { delete payload[col]; continue; }
      throw error;
    }
    return updateData;
  };

  const handleActivate = async () => {
    if (!avatarUrl) { alert('Falta sua foto de perfil. Coloque a foto para ativar seu perfil.'); setStep(4); return; }
    setActivating(true);
    try {
      await persistProfile(true);
      setIsVisible(true);
    } catch (e) {
      alert('Erro ao ativar: ' + e.message);
    } finally {
      setActivating(false);
    }
  };

  const handleCopyLink = async () => {
    try { await navigator.clipboard.writeText(myLink); }
    catch (_) {
      const ta = document.createElement('textarea'); ta.value = myLink; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (__) {}
      document.body.removeChild(ta);
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const msg = `Olá! Agora você pode agendar seu horário comigo pelo Salão Digital: ${myLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleFinish = async () => {
    if (!avatarUrl) { alert('Falta sua foto de perfil. Coloque a foto para terminar o cadastro.'); setStep(4); return; }
    setSaving(true);
    try {
      const updateData = await persistProfile(true);
      onComplete({ ...user, ...updateData });
    } catch (e) {
      alert('Erro ao salvar: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      const slug = generateSlug(user.name, user.id);
      await sb.from('profiles').update({ onboarding_done: true, slug }).eq('id', user.id);
      onSkip({ ...user, onboarding_done: true, slug });
    } catch (e) {
      onSkip({ ...user, onboarding_done: true });
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div className="onb min-h-screen bg-slate-50 flex flex-col">
      <div className="bg-white border-b border-slate-100 px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-black text-slate-900 text-base">Configure seu Perfil</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Passo {step} de {TOTAL_STEPS}</p>
          </div>
          <button onClick={handleSkip} disabled={saving} className="text-slate-400 font-bold text-xs bg-slate-100 px-4 py-2 rounded-full">
            {saving ? 'Aguarde...' : 'Pular tudo'}
          </button>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }}/>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-md mx-auto w-full pb-32">
        {step === 1 && (
          <div className="space-y-5">
            <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-2"><MapPin size={28} className="text-blue-600"/></div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 mb-1">Onde você atende?</h2>
              <p className="text-sm text-slate-500">Clientes vão encontrar você pelo endereço.</p>
            </div>
            <input type="text" value={address} onChange={e => setAddress(e.target.value)}
              placeholder="Ex: Rua das Flores, 123 — Curitiba/PR"
              className="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-4 text-sm font-medium outline-none focus:border-blue-500 transition-colors"/>
            <button onClick={handleCaptureLocation}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-sm border-2 transition-all active:scale-95 ${capturedLocation?.lat ? 'bg-green-50 border-green-500 text-green-700' : 'bg-blue-50 border-blue-200 text-blue-600 hover:border-blue-400'}`}>
              <MapPin size={18}/>{capturedLocation?.lat ? '✓ Localização capturada!' : 'Capturar Minha Localização'}
            </button>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">WhatsApp para clientes</label>
              <input type="tel" value={phone} onChange={e => setPhone(applyPhoneMask(e.target.value))} placeholder="(41) 99999-9999"
                className="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-4 font-medium outline-none focus:border-blue-500"/>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between mb-1"><span>Frase curta (bio)</span><span>{bio.length}/20</span></label>
              <input type="text" maxLength={20} value={bio} onChange={e => setBio(e.target.value)} placeholder="Ex: Especialista em fade"
                className="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-4 font-medium outline-none focus:border-blue-500"/>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mb-2"><Scissors size={28} className="text-purple-600"/></div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 mb-1">Quais serviços você oferece?</h2>
              <p className="text-sm text-slate-500">Selecione os serviços e ajuste o seu preço em cada um.</p>
            </div>
            <div className="pb-5 mb-1 border-b-2 border-dashed border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <PlusCircle size={16} className="text-purple-600"/> Serviço personalizado
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Crie um serviço que não está na lista</p>
                </div>
                <button onClick={() => setShowAddCustom(v => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1 active:scale-95 transition-all ${showAddCustom ? 'bg-red-500 text-white' : 'bg-purple-600 text-white'}`}>
                  {showAddCustom ? <><X size={14}/> Fechar</> : <><Plus size={14}/> Adicionar</>}
                </button>
              </div>
              {customServices.length > 0 && (
                <div className="space-y-2 mb-3">
                  {customServices.map(cs => (
                    <div key={cs.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-xl border border-purple-200">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{cs.name}</p>
                        <p className="text-[11px] text-slate-600">{cs.duration} · R$ {cs.price}</p>
                      </div>
                      <button onClick={() => removeCustomService(cs.id)} className="p-2 text-red-500 rounded-lg">
                        <Trash2 size={16}/>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {showAddCustom && (
                <div className="bg-white rounded-2xl p-4 border-2 border-purple-200 space-y-3">
                  <input type="text" value={newSvcName} onChange={e => setNewSvcName(e.target.value)} placeholder="Ex: Progressiva, Coloração..."
                    className="w-full bg-white border-2 border-slate-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-purple-500"/>
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">R$</span>
                      <input type="number" inputMode="decimal" value={newSvcPrice} onChange={e => setNewSvcPrice(e.target.value)} placeholder="Preço"
                        className="w-full pl-8 pr-3 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm outline-none focus:border-purple-500"/>
                    </div>
                    <select value={newSvcDuration} onChange={e => setNewSvcDuration(e.target.value)}
                      className="flex-1 bg-white border-2 border-slate-200 rounded-xl px-3 py-3 text-sm outline-none">
                      {['30min','45min','1h','1h 30min','2h'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <button onClick={addCustomService} disabled={!newSvcName.trim() || !newSvcPrice}
                    className="w-full py-3 bg-purple-600 text-white rounded-xl font-black text-sm active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                    <Plus size={16}/> Salvar serviço
                  </button>
                </div>
              )}
            </div>
            {MASTER_SERVICES.map(s => {
              const isActive = selectedServices.some(sv => sv.id === s.id);
              return (
                <button key={s.id} onClick={() => toggleService(s.id, s.defaultPrice)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-95 text-left ${isActive ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-100 bg-white text-slate-700 hover:border-slate-300'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? 'bg-white/20' : 'bg-slate-100'}`}>
                      {React.cloneElement(s.icon, { size: 16 })}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{s.name}</p>
                      <p className={`text-[10px] ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>R$ {s.defaultPrice} · {s.duration}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive && (
                      <span onClick={e => e.stopPropagation()} className="flex items-center bg-white/15 rounded-xl px-2">
                        <span className="text-[11px] font-bold">R$</span>
                        <input type="number" inputMode="decimal" value={selectedServices.find(sv => sv.id === s.id)?.price ?? ''}
                          onChange={e => setServicePrice(s.id, e.target.value)}
                          className="w-16 bg-transparent text-white font-black outline-none px-1 py-1"/>
                      </span>
                    )}
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${isActive ? 'bg-green-400 border-green-400' : 'border-slate-300'}`}>
                      {isActive && <Check size={12} className="text-white"/>}
                    </div>
                  </div>
                </button>
              );
            })}

          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-2"><Clock size={28} className="text-amber-600"/></div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 mb-1">Duração dos atendimentos</h2>
              <p className="text-sm text-slate-500">Define o intervalo mínimo entre horários.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {[
                { value: '30min', label: '30 minutos', icon: '⏱' },
                { value: '1h', label: '1 hora', icon: '🕐' },
              ].map(opt => (
                <button key={opt.value} onClick={() => setDuration(opt.value)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all active:scale-95 ${duration === opt.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:border-slate-400'}`}>
                  <p className="text-2xl mb-2">{opt.icon}</p>
                  <p className="font-black text-sm">{opt.label}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="w-14 h-14 bg-pink-100 rounded-2xl flex items-center justify-center mb-2"><Camera size={28} className="text-pink-600"/></div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 mb-1">Mostre seu trabalho</h2>
              <p className="text-sm text-slate-500">Foto de perfil e fotos dos seus cortes atraem mais clientes.</p>
            </div>

            <div className="flex flex-col items-center py-2">
              <div className="relative">
                <div className="w-28 h-28 rounded-full bg-slate-100 border-4 border-white shadow-xl overflow-hidden flex items-center justify-center">
                  {avatarUrl
                    ? <img src={avatarUrl} className="w-full h-full object-cover" alt="Foto de perfil"/>
                    : <User size={40} className="text-slate-300"/>}
                </div>
                <label htmlFor="onboarding-avatar-upload"
                  className={`absolute bottom-0 right-0 p-2.5 rounded-full cursor-pointer shadow-md transition-all
                    ${uploadingAvatar ? 'bg-slate-300' : 'bg-blue-600 hover:bg-blue-700'}`}>
                  {uploadingAvatar ? <Loader2 size={16} className="text-white animate-spin"/> : <Camera size={16} className="text-white"/>}
                </label>
                <input id="onboarding-avatar-upload" type="file" accept="image/*" className="hidden"
                  onChange={handleUploadAvatar} disabled={uploadingAvatar}/>
              </div>
              <p className={`text-[11px] font-bold mt-3 text-center ${avatarUrl ? 'text-green-600' : 'text-red-500'}`}>
                {avatarUrl ? '✓ Foto de perfil adicionada' : 'Obrigatória: toque na câmera para escolher sua foto'}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-900 text-sm">Fotos do Trabalho</h3>
                <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                  {workPhotos.length}/10
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {workPhotos.map((url, i) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                    <img src={url} alt={`Trabalho ${i + 1}`} className="w-full h-full object-cover"/>
                    <button onClick={() => handleRemoveWorkPhoto(i)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg">
                      <XCircle size={14}/>
                    </button>
                  </div>
                ))}
                {workPhotos.length < 10 && (
                  <label className={`aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all
                    ${uploadingWorkPhoto ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-blue-400'}`}>
                    {uploadingWorkPhoto
                      ? <Loader2 size={20} className="text-blue-500 animate-spin"/>
                      : <><Image size={20} className="text-slate-400 mb-1"/><span className="text-[9px] font-black text-slate-400 uppercase">Adicionar</span></>}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadWorkPhoto} disabled={uploadingWorkPhoto}/>
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-2"><CalendarDays size={28} className="text-blue-600"/></div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 mb-1">Configure sua agenda</h2>
              <p className="text-sm text-slate-500">Marque os dias e horários em que você atende. Ajuste depois quando quiser.</p>
            </div>

            <div className="flex items-center justify-between">
              <button onClick={goConfigPrev} disabled={isPrevConfigDisabled}
                className={`p-2 rounded-full transition-all ${isPrevConfigDisabled ? 'text-slate-200 cursor-not-allowed' : 'text-slate-600 hover:bg-slate-100'}`}>
                <ChevronLeft size={18}/>
              </button>
              <span className="font-black text-sm text-slate-900">{MONTH_NAMES[configCalMonth]} {configCalYear}</span>
              <button onClick={goConfigNext} className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-all">
                <ChevronRight size={18}/>
              </button>
            </div>

            <div className="flex gap-2">
              <button onClick={markAllDaysInMonth} className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95">✓ Abrir Mês</button>
              <button onClick={unmarkAllDaysInMonth} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95 hover:bg-red-600">✕ Fechar Mês</button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1">
              {['D','S','T','Q','Q','S','S'].map((d, i) => <div key={i} className="text-[10px] font-black text-slate-300 text-center py-1">{d}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: new Date(configCalYear, configCalMonth, 1).getDay() }, (_, i) => (
                <div key={`vazio-${i}`} className="aspect-square"/>
              ))}
              {Array.from({ length: daysInConfigMonth }, (_, i) => {
                const fullDate = formatDate(configCalYear, configCalMonth, i + 1);
                const isSelected = selectedDateConfig === fullDate;
                const slotsQty = (availableSlots[fullDate] || []).length;
                const isAvail = slotsQty > 0;
                const isLow = slotsQty > 0 && slotsQty < 4;
                return (
                  <button key={i} onClick={() => setSelectedDateConfig(fullDate)}
                    className={`aspect-square rounded-xl text-xs font-bold border transition-all
                      ${isSelected ? 'ring-2 ring-blue-500' : ''}
                      ${isAvail ? (isLow ? 'bg-amber-500 text-white border-amber-500' : 'bg-green-600 text-white border-green-600') : 'bg-red-500 text-white border-red-500'}`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-green-600 rounded-sm"/>
                <span className="text-[9px] text-slate-500 font-bold">Livre</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-amber-500 rounded-sm"/>
                <span className="text-[9px] text-slate-500 font-bold">Poucas vagas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-red-500 rounded-sm"/>
                <span className="text-[9px] text-slate-500 font-bold">Fechado</span>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs text-slate-900">Horários — {selectedDateConfig.split('-').reverse().join('/')}</h4>
                <div className="flex gap-1.5">
                  <button onClick={() => selectAllSlotsForDay(selectedDateConfig)} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-[9px] font-black uppercase active:scale-95">+ Todos</button>
                  <button onClick={() => deselectAllSlotsForDay(selectedDateConfig)} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-[9px] font-black uppercase active:scale-95 hover:bg-red-600">− Todos</button>
                </div>
              </div>
              <div className="h-[1px] bg-slate-200 mb-3"/>
              <div className="grid grid-cols-4 gap-2">
                {filteredTimeSlots.map(slot => {
                  const isOpen = slotsForSelectedDay.includes(slot);
                  return (
                    <button key={slot} onClick={() => toggleSlotForDate(selectedDateConfig, slot)}
                      className={`py-2 text-[10px] font-bold rounded-lg border transition-all active:scale-95
                        ${isOpen ? 'bg-green-600 text-white border-green-600 shadow-sm' : 'bg-red-500 text-white border-red-500 hover:bg-red-600'}`}>
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Confirmar clientes fiéis automaticamente</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Quem já foi atendido {LOYAL_DEFAULT_VISITS}+ vezes não precisa esperar sua confirmação.</p>
              </div>
              <div onClick={() => setAutoConfirm(v => !v)}
                className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors flex-shrink-0 ${autoConfirm ? 'bg-green-500' : 'bg-slate-300'}`}>
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${autoConfirm ? 'translate-x-6' : 'translate-x-0'}`}/>
              </div>
            </div>

          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div className="rounded-3xl p-6 text-center bg-gradient-to-br from-orange-500 to-pink-600 text-white shadow-xl">
              <p className="text-4xl mb-2">🎉</p>
              <h2 className="text-2xl font-black leading-tight">Falta pouco!</h2>
              <p className="text-sm font-bold text-white mt-1">Faça estes 2 passos para começar a receber clientes</p>
            </div>

            <div className={`rounded-3xl p-5 border-4 ${isVisible ? 'border-green-500 bg-green-600' : 'border-orange-400 bg-orange-500'} text-white shadow-lg`}>
              <div className="flex items-start gap-3 mb-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg flex-shrink-0 ${isVisible ? 'bg-white text-green-700' : 'bg-white text-orange-600'}`}>
                  {isVisible ? <Check size={22}/> : '1'}
                </div>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-widest text-white">Passo 1 {isVisible && '· Concluído'}</p>
                  <h3 className="font-black text-lg leading-tight text-white">Ative seu perfil para aparecer para os clientes</h3>
                </div>
              </div>
              {isVisible ? (
                <div className="w-full py-4 bg-white/20 rounded-2xl font-black text-base flex items-center justify-center gap-2 text-white">
                  <CheckCircle size={22}/> Perfil ativo e visível!
                </div>
              ) : (
                <button onClick={handleActivate} disabled={activating}
                  className="onb-keep-white w-full py-5 bg-white text-orange-600 rounded-2xl font-black text-xl flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all disabled:opacity-70">
                  {activating ? <Loader2 className="animate-spin" size={24}/> : <><Eye size={24}/> Ativar agora</>}
                </button>
              )}
            </div>

            <div className={`rounded-3xl p-5 border-4 border-blue-500 bg-blue-600 text-white shadow-lg ${isVisible ? '' : 'opacity-80'}`}>
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-white text-blue-700 flex items-center justify-center font-black text-lg flex-shrink-0">2</div>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-widest text-white">Passo 2</p>
                  <h3 className="font-black text-lg leading-tight text-white">Copie seu link e envie para seus clientes</h3>
                </div>
              </div>
              <div className="onb-keep-white bg-white rounded-2xl px-4 py-3 mb-3">
                <p className="onb-link-text font-black text-sm break-all select-all">{myLink}</p>
              </div>
              <button onClick={handleCopyLink}
                className="onb-keep-white w-full py-4 bg-white text-blue-700 rounded-2xl font-black text-lg flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all mb-2">
                {linkCopied ? <><Check size={22}/> Link copiado!</> : <><Copy size={22}/> Copiar meu link</>}
              </button>
              <button onClick={handleShareWhatsApp}
                className="w-full py-4 bg-green-500 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all">
                <MessageCircle size={22}/> Enviar pelo WhatsApp
              </button>
            </div>

            <button onClick={handleFinish} disabled={saving}
              className={`w-full rounded-2xl font-black flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50 ${isVisible ? 'py-5 bg-slate-900 text-white text-lg shadow-xl onb-finish' : 'py-3 bg-transparent text-slate-500 text-sm underline'}`}>
              {saving ? <Loader2 className="animate-spin" size={22}/> : (isVisible ? <><CheckCircle size={22}/> Finalizar e ir para a agenda</> : 'Pular e ir para a agenda')}
            </button>
          </div>
        )}
      </div>

      <div className="onb-bottom fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t border-slate-100 z-10">
        <div className="max-w-md mx-auto flex gap-3">
          {step > 1 && (
            <button onClick={() => setStep(s => s - 1)}
              className="flex-1 py-4 border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-sm active:scale-95 transition-all">
              ← Voltar
            </button>
          )}
          {step < TOTAL_STEPS && (
            <button onClick={() => {
                if (step === 4 && !avatarUrl) { alert('Coloque sua foto de perfil para continuar. Perfis com foto recebem muito mais clientes!'); return; }
                setStep(s => s + 1);
              }}
              className={`flex-1 py-4 rounded-2xl font-black text-sm active:scale-95 transition-all shadow-lg ${step === 4 && !avatarUrl ? 'bg-slate-300 text-slate-500' : 'bg-slate-900 text-white'}`}>
              {step === 4 && !avatarUrl ? '📷 Coloque sua foto' : 'Próximo →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// BARBER ONBOARDING — configuração inicial do perfil (endereço, serviços, etc.)
// ════════════════════════════════════════════════════════════════════════════


// ════════════════════════════════════════════════════════════════════════════
// TOP PROFESSIONALS — carrossel de destaque na home
// ════════════════════════════════════════════════════════════════════════════
const TopProfessionalsSection = ({ barbers }) => {
  const visibleBarbers = barbers.filter(b => b.is_visible && ((b.my_services || []).length > 0 || b.avatar_url));

  const topBarbers = useMemo(() => {
    const featured = visibleBarbers.filter(b => b.featured_rank).sort((a, b) => a.featured_rank - b.featured_rank);
    const others = visibleBarbers.filter(b => !b.featured_rank).sort((a, b) => getBarberRating(b) - getBarberRating(a));
    return [...featured, ...others].slice(0, 3);
  }, [visibleBarbers]);

  if (!topBarbers.length) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Melhores Profissionais</h3>
        <div className="flex items-center gap-1">
          <Star size={10} className="text-amber-400 fill-amber-400"/>
          <span className="text-[9px] font-bold text-slate-400">Top 3</span>
        </div>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {topBarbers.map(barber => {
          const rating = getBarberRating(barber);
          const specs = (barber.my_services || [])
            .slice(0, 2)
            .map(s => {
              const m = MASTER_SERVICES.find(ms => ms.id === s.id);
              return m?.name || '';
            })
            .filter(Boolean);

          return (
            <div key={barber.id} className="flex-shrink-0 w-[152px] bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="relative bg-gradient-to-br from-slate-800 to-slate-900 pt-5 pb-6 flex justify-center">
                {barber.plano_ativo && (
                  <div className="absolute top-2 right-2 bg-blue-600 rounded-full p-0.5"><Zap size={8} className="text-white"/></div>
                )}
                {barber.featured_rank && (
                  <div className="absolute top-2 left-2 bg-amber-500 rounded-full px-1.5 py-0.5 text-[8px] font-black text-white">★{barber.featured_rank}</div>
                )}
                <StoryRing rating={rating} size={72} animate>
                  {barber.avatar_url
                    ? <img src={barber.avatar_url} className="w-full h-full object-cover" alt={barber.name}/>
                    : <div className="w-full h-full flex items-center justify-center bg-slate-700"><User size={22} className="text-slate-400"/></div>}
                </StoryRing>
              </div>
              <div className="px-3 pt-3 pb-3">
                <p className="font-black text-slate-900 text-xs leading-tight truncate">{barber.name}</p>
                {barber.bio && <p className="text-[9px] text-blue-500 font-bold italic mt-0.5 truncate">"{barber.bio}"</p>}
                <div className="flex items-center gap-1.5 mt-1 mb-2">
                  <StarRating rating={rating}/>
                  <span className="text-[9px] font-black text-amber-500">{rating}</span>
                </div>
                {specs.map((s, i) => (
                  <span key={i} className="text-[8px] font-bold text-slate-500 bg-slate-50 rounded-md px-1.5 py-0.5 truncate block mb-0.5">{s}</span>
                ))}
                {barber.distanceLabel && (
                  <div className="flex items-center gap-0.5 mt-1">
                    <MapPin size={9} className="text-blue-400"/>
                    <span className="text-[9px] font-bold text-blue-500">{barber.distanceLabel}</span>
                  </div>
                )}
                {(barber.admin_tags || []).length > 0 && (
                  <div className="flex flex-wrap gap-0.5 mt-1">
                    {(barber.admin_tags || []).slice(0, 2).map((tag, i) => (
                      <span key={i} className="text-[7px] font-bold bg-purple-50 text-purple-500 border border-purple-100 px-1 py-0.5 rounded-full">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
// ⚠️ Se você já colou o DownloadAppSheet e as constantes das lojas em outro arquivo
// que compartilha o mesmo escopo, apague o bloco "POP UP DE DOWNLOAD" abaixo
// para não duplicar. Aqui só precisam existir useState, useEffect, useRef e o ícone X.

// ───────────── POP UP DE DOWNLOAD DO APP ─────────────
const APP_STORE_URL = 'https://apps.apple.com/br/app/salao-digital/id6821454030';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.rodrigosilva.salaodigital';

const DownloadAppSheet = ({ open, onClose, title, subtitle }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => setVisible(true), 50);
      return () => clearTimeout(t);
    }
    setVisible(false);
  }, [open]);

  const close = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        onClick={close}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 pb-8 shadow-2xl transition-transform duration-300 ease-out ${visible ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5" />
        <button onClick={close} className="absolute top-4 right-4 p-2 text-slate-400">
          <X size={18} />
        </button>
        <div className="max-w-md mx-auto text-center">
          <h3 className="text-xl font-black text-slate-900 mb-1">{title}</h3>
          <p className="text-sm text-slate-500 mb-5">{subtitle}</p>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 bg-slate-900 text-white rounded-2xl py-3.5 active:scale-95 transition-all"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16.37 12.64c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.19-1.73-1.35-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.1 8.78.73 1.06 1.6 2.25 2.74 2.21 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.66-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.3-.88-2.32-3.5zM14.2 6.2c.6-.74 1.01-1.76.9-2.78-.87.04-1.93.58-2.55 1.31-.56.65-1.05 1.69-.92 2.69.97.07 1.96-.49 2.57-1.22z" />
              </svg>
              <div className="text-left leading-tight">
                <p className="text-[8px] font-bold opacity-70 uppercase">Baixar na</p>
                <p className="text-sm font-black">App Store</p>
              </div>
            </a>
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 bg-slate-900 text-white rounded-2xl py-3.5 active:scale-95 transition-all"
            >
              <svg width="22" height="22" viewBox="0 0 24 24">
                <path fill="#00d2ff" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" />
                <path fill="#ffce00" d="M16.1 15.2l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1 .6 1 1.5 0 2.1l-3.7 2.1-.1 0z" />
                <path fill="#ff3a44" d="M16.2 15.1L13 12 3.6 21.4c.3.4.9.4 1.5.1l11.1-6.4" />
                <path fill="#48ff48" d="M16.2 8.9L5.1 2.5c-.6-.3-1.2-.3-1.5.1L13 12l3.2-3.1z" />
              </svg>
              <div className="text-left leading-tight">
                <p className="text-[8px] font-bold opacity-70 uppercase">Disponível no</p>
                <p className="text-sm font-black">Google Play</p>
              </div>
            </a>
          </div>

          <button onClick={close} className="text-slate-400 font-bold text-xs py-2">
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
};

// ───────────── FUNÇÕES AUXILIARES ─────────────
const timeToMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// Converte "30 min", "1h", "1h30", "1h 30min" em minutos (fallback 30)
const parseDuration = (str) => {
  if (!str) return 30;
  const s = String(str).toLowerCase();
  const h = s.match(/(\d+)\s*h/);
  const m = s.match(/(\d+)\s*(?:min|m(?!\w)|$)/) || (h ? s.match(/h\s*(\d+)/) : null);
  const total = (h ? parseInt(h[1]) * 60 : 0) + (m ? parseInt(m[1]) : 0);
  return total > 0 ? total : (parseInt(s) || 30);
};

const formatDuration = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  if (h && m) return `${h}h${String(m).padStart(2, '0')}`;
  if (h) return `${h}h`;
  return `${m} min`;
};

// Data local no formato YYYY-MM-DD (sem bug de fuso horário)
const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// "Hoje", "Amanhã" ou "sex. 12/10"
const dateLabel = (dateStr) => {
  const now = new Date();
  if (dateStr === localISO(now)) return 'Hoje';
  const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (dateStr === localISO(tom)) return 'Amanhã';
  const [y, m, d] = dateStr.split('-').map(Number);
  const wd = new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short' });
  return `${wd} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
};

const coinDiscountFor = (coins, coinValue, price) => {
  const c = Math.max(0, Math.floor(Number(coins) || 0));
  const v = Number(coinValue) || 0;
  const p = Number(price) || 0;
  if (!c || !v || !p) return { coinsUsed: 0, discount: 0 };
  const coinsUsed = Math.min(c, Math.ceil(p / v));
  const discount = Math.min(p, Math.round(coinsUsed * v * 100) / 100);
  return { coinsUsed, discount };
};

const fetchCoinsWithBarber = async (clientId, barberId) => {
  if (!clientId || !barberId) return 0;
  const [apps, subs] = await Promise.all([
    supabase.from('appointments').select('status, coins_used').eq('client_id', clientId).eq('barber_id', barberId),
    supabase.from('subscriptions').select('coins_earned').eq('client_id', clientId).eq('barber_id', barberId),
  ]);
  const rows = apps.data || [];
  const earned = rows.filter(a => a.status === 'confirmed').length + (subs.data || []).reduce((t, x) => t + (Number(x.coins_earned) || 0), 0);
  const used = rows.filter(a => a.status !== 'rejected' && a.status !== 'cancelled').reduce((t, a) => t + (Number(a.coins_used) || 0), 0);
  return Math.max(0, earned - used);
};

const PaymentChoice = ({ coins, coinValue, price, useCoins, onChange, barberName }) => {
  const { coinsUsed, discount } = coinDiscountFor(coins, coinValue, price);
  const canUse = coinsUsed > 0;
  const total = Math.max(0, (Number(price) || 0) - (useCoins ? discount : 0));
  const first = (barberName || 'o profissional').split(' ')[0];
  return (
    <div className="space-y-2">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pagamento</p>
      <div className="flex items-center gap-3 p-3 rounded-2xl border-2 border-blue-500 bg-blue-50">
        <span className="text-2xl">💵</span>
        <div className="flex-1">
          <p className="text-sm font-black text-slate-900">Pagar no local</p>
          <p className="text-[11px] text-slate-500 font-bold">Você paga direto para {first} no dia do atendimento</p>
        </div>
        <Check size={18} className="text-blue-600"/>
      </div>
      <button type="button" onClick={() => canUse && onChange(!useCoins)} disabled={!canUse}
        className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all ${useCoins ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white'} ${canUse ? 'active:scale-[0.98]' : 'opacity-60'}`}>
        <span className="text-2xl">🪙</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-slate-900">Usar minhas moedas</p>
          <p className="text-[11px] text-slate-500 font-bold">
            {!coins ? `Você ainda não tem moedas com ${first}`
              : !Number(coinValue) ? `${first} ainda não definiu o valor da moeda`
              : `${coins} ${coins === 1 ? 'moeda' : 'moedas'} com ${first} · usa ${coinsUsed} = −R$ ${discount.toFixed(2).replace('.', ',')}`}
          </p>
        </div>
        <span className={`w-12 h-6 rounded-full p-1 flex-shrink-0 transition-colors ${useCoins ? 'bg-amber-500' : 'bg-slate-300'}`}>
          <span className={`block w-4 h-4 bg-white rounded-full transition-transform ${useCoins ? 'translate-x-6' : 'translate-x-0'}`}/>
        </span>
      </button>
      <div className="flex justify-between items-center px-1 pt-1">
        <span className="text-xs font-bold text-slate-500">Total a pagar no local</span>
        <span className="text-lg font-black text-green-600">R$ {total.toFixed(2).replace('.', ',')}</span>
      </div>
    </div>
  );
};

// [AJUSTE 1] novas props: embedded (dentro do app) e clientUser (cliente logado)
const PublicBarberPage = ({ barber, embedded = false, clientUser = null }) => {
  const [bookStep,setBookStep]=useState(0), [selectedServices,setSelectedServices]=useState([]), [selectedDate,setSelectedDate]=useState(null), [selectedTime,setSelectedTime]=useState(null), [clientName,setClientName]=useState(''), [clientPhone,setClientPhone]=useState(''), [submitting,setSubmitting]=useState(false), [copied,setCopied]=useState(false);
  const [menuProducts,setMenuProducts]=useState([]), [menuCategories,setMenuCategories]=useState([]);
  const [lightbox,setLightbox]=useState(null);
  const [useCoinsPub,setUseCoinsPub]=useState(false);
  const [pubPlans,setPubPlans]=useState([]);
  const [mySubPlanIds,setMySubPlanIds]=useState([]);
  const [subBusy,setSubBusy]=useState(null);
  useEffect(()=>{
    supabase.from('subscription_plans').select('*').eq('barber_id',barber.id).eq('active',true).order('price',{ascending:true})
      .then(({data})=>setPubPlans(data||[]),()=>{});
  },[barber.id]);
  useEffect(()=>{
    if (!(clientUser && !clientUser.isGuest && clientUser.id)) return;
    supabase.from('subscriptions').select('plan_id,status').eq('barber_id',barber.id).eq('client_id',String(clientUser.id))
      .then(({data})=>setMySubPlanIds((data||[]).filter(x=>x.status==='ativa'||x.status==='pendente').map(x=>x.plan_id)),()=>{});
  },[barber.id, clientUser?.id]);
  const requestSubscription=async(plan)=>{
    if (!(clientUser && !clientUser.isGuest && clientUser.id)) { setAppPrompt('subscribe'); return; }
    if (!window.confirm(`Pedir para assinar "${plan.name}" por ${brlMoney(plan.price)}/mês?\n\n${barber.name} confirma e você paga direto com ele(a).`)) return;
    setSubBusy(plan.id);
    const today=localISO(new Date());
    const { error } = await supabase.from('subscriptions').insert({
      barber_id: barber.id, plan_id: plan.id, client_id: String(clientUser.id),
      client_name: clientUser.name || 'Cliente', client_phone: String(clientUser.phone||'').replace(/\D/g,'') || null,
      plan_name: plan.name, price: plan.price, uses_per_month: plan.uses_per_month, coins_per_use: plan.coins_per_use,
      status: 'pendente', started_at: today, renews_at: today, uses_in_cycle: 0, total_uses: 0, coins_earned: 0,
    });
    setSubBusy(null);
    if (error) { alert('Erro ao pedir assinatura: '+error.message); return; }
    setMySubPlanIds(prev=>[...prev, plan.id]);
    supabase.functions.invoke('send-push',{ body:{ mode:'sub_request', barber_id: barber.id, client_id: String(clientUser.id) } }).catch(()=>{});
    alert(`Pedido enviado! ${barber.name.split(' ')[0]} vai confirmar sua assinatura.`);
  };
  const [coinsPub,setCoinsPub]=useState(0);
  const isLoggedClient = !!(clientUser && !clientUser.isGuest && clientUser.id);
  useEffect(()=>{ if (isLoggedClient) fetchCoinsWithBarber(clientUser.id, barber.id).then(setCoinsPub); },[isLoggedClient, clientUser?.id, barber.id]);
  const [appPrompt,setAppPrompt]=useState(null); // null | 'start' | 'finish'
  const panelRef=useRef(null);
  const rating=getBarberRating(barber), badges=getBadges(barber), workPhotos=barber.work_photos||[];
  const masterServices=(barber.my_services||[]).map(s=>{ const master=MASTER_SERVICES.find(m=>m.id===s.id); return master?{...master,price:s.price}:null; }).filter(Boolean);
  const customServices=(barber.custom_services||[]).map(cs=>({...cs,icon:<Scissors size={20}/>,isCustom:true}));
  const services=[...masterServices,...customServices];
  const barberPhone=String(barber.phone||'').replace(/\D/g,'');

  // [AJUSTE 2] preenche nome e telefone quando é o cliente logado do app
  useEffect(()=>{
    if (clientUser && !clientUser.isGuest) {
      setClientName(clientUser.name||'');
      setClientPhone(applyPhoneMask(String(clientUser.phone||'')));
    }
  },[clientUser?.id]);

  // ── Cor escolhida no cardápio ──
  const theme = MENU_THEMES[barber.menu_color] || MENU_THEMES.blue;

  // ── Tags do admin (no lugar do selo "Pro") ──
  const adminTags = Array.isArray(barber.admin_tags) ? barber.admin_tags.filter(Boolean) : [];
  const otherBadges = badges.filter(b => !/^\s*pro\b/i.test(String(b.label || '')));
  const showBadges = adminTags.length > 0 ? otherBadges : badges;

  // ── Pop up de download: aparece ao abrir a página ──
  // [AJUSTE 3] não aparece quando está dentro do app
  useEffect(()=>{
    if (embedded) return;
    const t=setTimeout(()=>setAppPrompt('start'),1200);
    return()=>clearTimeout(t);
  },[]);

  // ── Pop up de download: aparece de novo quando o agendamento termina ──
  useEffect(()=>{
    if (bookStep!==4||embedded) return;
    const t=setTimeout(()=>setAppPrompt('finish'),900);
    return()=>clearTimeout(t);
  },[bookStep]);

  const appSheet=(
    <DownloadAppSheet
      open={!!appPrompt}
      onClose={()=>setAppPrompt(null)}
      title={appPrompt==='finish'?'Agendamento enviado! 🎉':appPrompt==='subscribe'?'Assine pelo app 💜':'Leve a agenda no bolso 📱'}
      subtitle={appPrompt==='finish'
        ?'Baixe o app, ganhe seu bonequinho e acompanhe seu agendamento.'
        :appPrompt==='subscribe'
          ?`Baixe o app Salão Digital, crie sua conta e assine o plano de ${barber.name.split(' ')[0]} em 1 toque.`
          :'Baixe o app, ganhe seu bonequinho e junte moedas para ganhar desconto.'}
    />
  );

  // ── Vitrine do cardápio (somente visualização) ──
  useEffect(()=>{
    let cancelled=false;
    (async()=>{
      try {
        const [p,c]=await Promise.all([
          supabase.from('products').select('*').eq('barber_id',barber.id).order('created_at',{ascending:false}),
          supabase.from('product_categories').select('*').eq('barber_id',barber.id).order('created_at',{ascending:true}),
        ]);
        if (cancelled) return;
        setMenuProducts((p.data||[]).filter(x=>x.stock===null||x.stock===undefined||x.stock>0));
        setMenuCategories(c.data||[]);
      } catch(_) {}
    })();
    return()=>{ cancelled=true; };
  },[barber.id]);

  // Ao abrir/trocar de etapa, leva o cliente até o painel de agendamento
  useEffect(()=>{
    if (bookStep>0&&bookStep<4&&panelRef.current) panelRef.current.scrollIntoView({behavior:'smooth',block:'start'});
  },[bookStep]);

  const uncategorized=menuProducts.filter(p=>!p.category_id||!menuCategories.some(c=>c.id===p.category_id));
  const menuSections=[
    ...menuCategories.map(c=>({id:c.id,name:c.name,items:menuProducts.filter(p=>p.category_id===c.id)})),
    ...(uncategorized.length?[{id:'none',name:menuCategories.length?'Outros':'Produtos',items:uncategorized}]:[]),
  ].filter(s=>s.items.length>0);

  // ── Totais dos serviços escolhidos ──
  const totalPrice = selectedServices.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
  const totalMinutes = selectedServices.reduce((acc, s) => acc + parseDuration(s.duration), 0);
  const servicesLabel = selectedServices.map(s => s.name).join(' + ');
  const isSelected = (service) => selectedServices.some(s => s.id === service.id);

  // ── Intervalo entre os horários e quantos blocos o atendimento ocupa ──
  const slotInterval = GLOBAL_TIME_SLOTS.length > 1
    ? (timeToMin(GLOBAL_TIME_SLOTS[1]) - timeToMin(GLOBAL_TIME_SLOTS[0])) || 30
    : 30;
  const slotsNeeded = Math.max(1, Math.ceil(totalMinutes / slotInterval));

  const isPastSlot = (date, time) => {
    if (!date) return false;
    const [y, m, d] = date.split('-').map(Number);
    const now = new Date();
    if (y === now.getFullYear() && (m - 1) === now.getMonth() && d === now.getDate()) {
      const [th, tm] = time.split(':').map(Number);
      return th < now.getHours() || (th === now.getHours() && tm <= now.getMinutes());
    }
    return false;
  };

  // Horário só é válido se TODOS os blocos seguidos estiverem livres
  const isTimeAvailable = (date, startIdx) => {
    const free = barber.available_slots?.[date] || [];
    const start = GLOBAL_TIME_SLOTS[startIdx];
    if (!start || isPastSlot(date, start)) return false;
    for (let i = 0; i < slotsNeeded; i++) {
      const slot = GLOBAL_TIME_SLOTS[startIdx + i];
      if (!slot) return false;
      if (timeToMin(slot) - timeToMin(start) !== i * slotInterval) return false; // sem "buracos" (ex: almoço)
      if (!free.includes(slot)) return false;
    }
    return true;
  };

  // ── Inteligência: próximo horário livre e vagas de hoje ──
  const todayStr = localISO(new Date());
  const findNextAvailable = () => {
    const dates = Object.keys(barber.available_slots || {}).filter(d => d >= todayStr).sort();
    for (const d of dates) {
      for (let idx = 0; idx < GLOBAL_TIME_SLOTS.length; idx++) {
        if (isTimeAvailable(d, idx)) return { date: d, time: GLOBAL_TIME_SLOTS[idx] };
      }
    }
    return null;
  };
  const nextAvailable = findNextAvailable();
  const freeToday = GLOBAL_TIME_SLOTS.filter((_, idx) => isTimeAvailable(todayStr, idx)).length;

  const handleShare=async()=>{
    const url=window.location.href;
    if (navigator.share) { try { await navigator.share({ title: barber.name, text: `Agende com ${barber.name}`, url }); return; } catch(_) {} }
    navigator.clipboard.writeText(url).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); });
  };

  // Adiciona/remove serviço da seleção (e zera data/hora, pois a duração mudou)
  const handleToggleService=(service)=>{
    setSelectedServices(prev => prev.some(s=>s.id===service.id) ? prev.filter(s=>s.id!==service.id) : [...prev, service]);
    setSelectedDate(null); setSelectedTime(null);
  };

  // Ao cancelar/refazer, mantém nome e telefone do cliente logado preenchidos
  const resetBooking=()=>{
    setBookStep(0); setSelectedServices([]); setSelectedDate(null); setSelectedTime(null);
    if (clientUser && !clientUser.isGuest) {
      setClientName(clientUser.name||'');
      setClientPhone(applyPhoneMask(String(clientUser.phone||'')));
    } else {
      setClientName(''); setClientPhone('');
    }
  };

  const handleSubmitBooking=async()=>{
    if (!isLoggedClient && (!clientName.trim()||!clientPhone.trim())) { alert('Preencha seu nome e WhatsApp.'); return; }
    if (selectedServices.length===0||!selectedDate||!selectedTime) { alert('Escolha serviço, data e horário.'); return; }
    setSubmitting(true);
    try {
      // Uma linha por bloco ocupado (ex: 2 serviços de 30min = 14:00 e 14:30)
      const startIdx = GLOBAL_TIME_SLOTS.indexOf(selectedTime);
      const blocks = GLOBAL_TIME_SLOTS.slice(startIdx, startIdx + slotsNeeded);
      // [AJUSTE 4] liga o agendamento ao cliente logado (é isso que conta as moedas)
      const autoStatus = await getAutoStatus(barber, (clientUser&&!clientUser.isGuest)?clientUser.id:null, clientPhone.trim());
      const nm = isLoggedClient ? (clientUser.name || clientName || 'Cliente') : clientName.trim();
      const ph = isLoggedClient ? (clientUser.phone || clientPhone || '') : clientPhone.trim();
      const base = { date:selectedDate, barber_id:barber.id, client_id:isLoggedClient?clientUser.id:null, client_name:nm, phone:ph, status:autoStatus };
      const pay = (isLoggedClient && useCoinsPub) ? coinDiscountFor(coinsPub, barber.coin_value, totalPrice) : { coinsUsed: 0, discount: 0 };
      const rows = blocks.map((t,i)=>({
        ...base,
        time: t,
        service_name: i===0 ? servicesLabel : `${servicesLabel} (continuação)`,
        price: i===0 ? totalPrice : 0,
        payment_method: 'local',
        coins_used: i===0 ? pay.coinsUsed : 0,
        coin_discount: i===0 ? pay.discount : 0
      }));
      const {error}=await supabase.from('appointments').insert(rows);
      if (error) throw error;
      setBookStep(4);
    } catch(e) { alert('Erro ao agendar: '+e.message); } finally { setSubmitting(false); }
  };

  // ───────────── TELA DE SUCESSO ─────────────
  if (bookStep===4) {
    const waMsg = encodeURIComponent(`Olá ${barber.name}! Acabei de agendar ${servicesLabel} para ${selectedDate?.split('-').reverse().join('/')} às ${selectedTime}. Meu nome é ${clientName}.`);
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-green-200 animate-bounce"><CheckCircle size={48} className="text-white"/></div>
        <h2 className="text-3xl font-black text-slate-900 mb-2">Tudo certo! 🎉</h2>
        <p className="text-slate-600 text-sm mb-1">Seu pedido foi enviado para <b>{barber.name}</b>.</p>
        <p className="text-slate-400 text-xs mb-8">Você receberá a confirmação pelo WhatsApp.</p>
        <div className="bg-white rounded-3xl p-5 w-full max-w-xs text-left space-y-3 mb-6 border border-slate-100 shadow-lg">
          <div className="flex justify-between gap-4"><span className="text-xs text-slate-400">{selectedServices.length>1?'Serviços':'Serviço'}</span><span className="text-xs font-black text-slate-900 text-right">{servicesLabel}</span></div>
          <div className="flex justify-between"><span className="text-xs text-slate-400">Quando</span><span className="text-xs font-black text-slate-900">{selectedDate&&dateLabel(selectedDate)} · {selectedTime}</span></div>
          <div className="flex justify-between"><span className="text-xs text-slate-400">Duração</span><span className="text-xs font-black text-slate-900">{formatDuration(totalMinutes)}</span></div>
          <div className="flex justify-between pt-3 border-t border-slate-100"><span className="text-xs text-slate-400">Valor</span><span className="text-sm font-black text-green-600">R$ {totalPrice}</span></div>
        </div>
        {barberPhone&&(
          <a href={`https://wa.me/55${barberPhone}?text=${waMsg}`} target="_blank" rel="noopener noreferrer"
            className="w-full max-w-xs py-3.5 bg-green-600 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg shadow-green-200 mb-3">
            <Phone size={16}/> Avisar no WhatsApp
          </a>
        )}
        <button onClick={resetBooking} className={`${theme.text} font-bold text-sm`}>Fazer outro agendamento</button>
        {appSheet}
      </div>
    );
  }

  // ───────────── PÁGINA PRINCIPAL ─────────────
  const stepNames = ['Serviços', 'Horário', 'Seus dados'];

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* ══ HERO ══ */}
      <div className={`${theme.solid} pb-10 pt-12 px-6 relative overflow-hidden`}>
        {barber.avatar_url&&<img src={barber.avatar_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 blur-2xl scale-125"/>}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/70"/>
        {/* [AJUSTE 5] esconde o "Login" quando está dentro do app */}
        {!embedded&&<a href="/" className="absolute top-3 right-4 z-20 text-[10px] font-bold text-white/60 hover:text-white transition-colors">Login</a>}

        <div className="max-w-md mx-auto relative z-10 flex flex-col items-center text-center">
          <div className="mb-4">
            <StoryRing rating={rating} size={120} animate>
              {barber.avatar_url?<img src={barber.avatar_url} className="w-full h-full object-cover" alt={barber.name}/>:<div className="w-full h-full flex items-center justify-center bg-slate-700"><User size={40} className="text-slate-400"/></div>}
            </StoryRing>
          </div>
          <h1 className="text-white font-black text-3xl leading-tight mb-1 mt-1">{barber.name}</h1>
          {barber.membro_fundador&&<p className="inline-flex items-center gap-1 bg-amber-400 text-slate-900 text-[10px] font-black px-3 py-1 rounded-full mb-2 uppercase tracking-wide">⭐ Membro Fundador</p>}
          {barber.bio&&<p className="text-white/80 text-sm font-bold italic mb-2">"{barber.bio}"</p>}
          {barber.distanceLabel&&<p className="inline-flex items-center gap-1 bg-blue-600 text-white text-xs font-black px-3 py-1 rounded-full mb-2"><MapPin size={12}/>{barber.distanceLabel}</p>}
          {barber.address&&(()=>{const q=barber.latitude&&barber.longitude?`${barber.latitude},${barber.longitude}`:barber.address;const url=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;return(
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex flex-col items-center gap-1.5 mb-3 active:scale-95 transition-all">
              <span className="text-white/70 text-xs flex items-center justify-center gap-1 underline decoration-white/30 underline-offset-2"><MapPin size={11}/>{barber.address}</span>
              <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 text-white text-[11px] font-black px-3 py-1.5 rounded-full">🗺️ Como chegar</span>
            </a>);})()}

          {/* Tags do admin + selos */}
          {(adminTags.length>0||showBadges.length>0)&&(
            <div className="flex flex-wrap gap-1.5 justify-center mb-4">
              {adminTags.map((t,i)=><span key={`tag-${i}`} className="bg-white/15 border border-white/25 text-white text-[10px] font-black px-2.5 py-1 rounded-full">{t}</span>)}
              {showBadges.map((b,i)=><span key={`b-${i}`} className={`flex items-center gap-0.5 px-2 py-1 rounded-full font-bold text-[9px] ${b.color}`}>{b.icon} {b.label}</span>)}
            </div>
          )}

          {/* Disponibilidade em tempo real */}
          {nextAvailable?(
            <div className="mb-5 flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur border border-white/15 rounded-full px-4 py-2">
                <span className="relative flex h-2.5 w-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"/><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-400"/></span>
                <span className="text-white text-xs font-bold">Próximo horário: {dateLabel(nextAvailable.date)} às {nextAvailable.time}</span>
              </div>
              {freeToday>0&&freeToday<=4&&<span className="text-amber-300 text-[11px] font-black">🔥 Só {freeToday} {freeToday>1?'horários livres':'horário livre'} hoje</span>}
            </div>
          ):(
            <div className="mb-5 bg-white/10 border border-white/15 rounded-full px-4 py-2"><span className="text-white/80 text-xs font-bold">Agenda cheia no momento</span></div>
          )}

          {/* Mini estatísticas */}
          <div className="grid grid-cols-3 gap-2 w-full max-w-xs mb-5">
            <div className="bg-white/10 rounded-2xl py-2.5"><p className="text-white font-black text-lg leading-none">{services.length}</p><p className="text-white/60 text-[9px] font-bold uppercase mt-1">Serviços</p></div>
            <div className="bg-white/10 rounded-2xl py-2.5"><p className="text-white font-black text-lg leading-none">{workPhotos.length}</p><p className="text-white/60 text-[9px] font-bold uppercase mt-1">Trabalhos</p></div>
            <div className="bg-white/10 rounded-2xl py-2.5"><p className="text-white font-black text-lg leading-none">{freeToday}</p><p className="text-white/60 text-[9px] font-bold uppercase mt-1">Vagas hoje</p></div>
          </div>

          <div className="flex gap-2 w-full max-w-xs">
            <button onClick={()=>setBookStep(1)} className={`flex-1 py-4 bg-white ${theme.text} rounded-2xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg`}><CalendarDays size={17}/> Agendar horário</button>
            {barberPhone&&(
              <a href={`https://wa.me/55${barberPhone}`} target="_blank" rel="noopener noreferrer" className="px-4 py-4 bg-green-600 text-white rounded-2xl flex items-center justify-center active:scale-95 transition-all" title="Falar no WhatsApp"><Phone size={17}/></a>
            )}
            <button onClick={handleShare} className={`px-4 py-4 rounded-2xl font-black flex items-center justify-center active:scale-95 transition-all ${copied?'bg-green-500 text-white':'bg-white/15 text-white hover:bg-white/25'}`} title="Compartilhar">
              {copied?<CheckCircle size={17}/>:<Copy size={17}/>}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4">
        {/* ══ PAINEL DE AGENDAMENTO ══ */}
        {bookStep>0&&bookStep<4&&(
          <div ref={panelRef} className="bg-white -mt-5 relative rounded-3xl border border-slate-100 shadow-xl overflow-hidden scroll-mt-4">
            <div className="px-5 pt-4 pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-black text-slate-900 text-base">{stepNames[bookStep-1]}</h3>
                <button onClick={resetBooking} className="text-slate-400 font-bold text-xs">Cancelar</button>
              </div>
              <div className="flex gap-1.5">
                {[1,2,3].map(n=><div key={n} className={`h-1.5 flex-1 rounded-full transition-all ${n<=bookStep?theme.solid:'bg-slate-100'}`}/>)}
              </div>
              <p className="text-[10px] text-slate-400 font-bold mt-2">Passo {bookStep} de 3</p>
            </div>
            <div className="p-5">
              {bookStep===1&&(
                <div>
                  <p className="text-[11px] text-slate-400 font-bold mb-3">💡 Monte seu combo: você pode marcar mais de um serviço no mesmo horário.</p>
                  <div className="space-y-2">{services.map(s=>{
                    const sel=isSelected(s);
                    return (
                      <button key={s.id} onClick={()=>handleToggleService(s)} className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-95 text-left ${sel?`${theme.border} ${theme.soft}`:'border-slate-100 hover:border-slate-300'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${sel?`${theme.solid} text-white`:'bg-slate-100'}`}>{sel?<CheckCircle size={17}/>:React.cloneElement(s.icon,{size:17})}</div>
                          <div><p className="font-bold text-sm text-slate-900">{s.name}</p><p className="text-[10px] text-slate-400">{s.duration}</p></div>
                        </div>
                        <p className="font-black text-green-600 text-sm">R$ {s.price}</p>
                      </button>
                    );
                  })}</div>
                  {selectedServices.length>0&&(
                    <div className="mt-4 bg-slate-50 rounded-2xl p-3 flex justify-between items-center border border-slate-100">
                      <div><p className="font-black text-slate-900 text-xs">{selectedServices.length} {selectedServices.length>1?'serviços':'serviço'} · {formatDuration(totalMinutes)}</p><p className="text-[10px] text-slate-400 truncate max-w-[180px]">{servicesLabel}</p></div>
                      <p className="font-black text-green-600">R$ {totalPrice}</p>
                    </div>
                  )}
                  <button onClick={()=>setBookStep(2)} disabled={selectedServices.length===0} className={`w-full mt-4 py-4 ${theme.solid} text-white rounded-2xl font-black text-sm active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed`}>
                    {selectedServices.length===0?'Selecione ao menos um serviço':`Continuar → R$ ${totalPrice}`}
                  </button>
                </div>
              )}
              {bookStep===2&&(
                <div>
                  <button onClick={()=>setBookStep(1)} className="text-xs text-slate-400 font-bold mb-4 flex items-center gap-1 text-left"><ChevronLeft size={14} className="shrink-0"/> <span>{servicesLabel} · {formatDuration(totalMinutes)} · R$ {totalPrice}</span></button>

                  {/* Atalho inteligente */}
                  {nextAvailable&&!(selectedDate===nextAvailable.date&&selectedTime===nextAvailable.time)&&(
                    <button onClick={()=>{ setSelectedDate(nextAvailable.date); setSelectedTime(nextAvailable.time); }}
                      className="w-full mb-4 py-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-2xl font-black text-xs flex items-center justify-center gap-2 active:scale-95 transition-all">
                      ⚡ Primeiro horário livre: {dateLabel(nextAvailable.date)} às {nextAvailable.time}
                    </button>
                  )}

                  <MonthCalendar availableSlots={barber.available_slots} selectedDate={selectedDate} onSelectDate={d=>{ setSelectedDate(d); setSelectedTime(null); }}/>
                  {selectedDate&&(
                    <div className="mt-5">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Horários · {dateLabel(selectedDate)}</p>
                      <div className="grid grid-cols-4 gap-2">
                        {GLOBAL_TIME_SLOTS.map((t,idx)=>{
                          const avail = isTimeAvailable(selectedDate, idx);
                          return <button key={t} disabled={!avail} onClick={()=>setSelectedTime(t)} className={`py-2.5 rounded-xl font-bold text-xs transition-all ${selectedTime===t?`${theme.solid} text-white shadow-lg scale-105`:avail?'bg-white text-slate-600 border border-slate-200 hover:border-slate-400':'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>{t}</button>;
                        })}
                      </div>
                      {slotsNeeded>1&&<p className="text-[10px] text-slate-400 mt-3">Mostrando apenas horários com {formatDuration(totalMinutes)} livres em sequência.</p>}
                      {GLOBAL_TIME_SLOTS.every((_,idx)=>!isTimeAvailable(selectedDate, idx))&&<p className="text-xs text-amber-600 font-bold mt-3">Sem horário suficiente nesse dia. Tente outra data ou remova um serviço.</p>}
                    </div>
                  )}
                  {selectedTime&&selectedDate&&<button onClick={()=>setBookStep(3)} className={`w-full mt-5 py-4 ${theme.solid} text-white rounded-2xl font-black text-sm active:scale-95 transition-all`}>Próximo → {dateLabel(selectedDate)} às {selectedTime}</button>}
                </div>
              )}
              {bookStep===3&&(
                <div className="space-y-4">
                  <button onClick={()=>setBookStep(2)} className="text-xs text-slate-400 font-bold mb-2 flex items-center gap-1"><ChevronLeft size={14}/> {selectedDate&&dateLabel(selectedDate)} às {selectedTime}</button>
                  <div className={`${theme.soft} rounded-2xl p-4`}>
                    <div className="space-y-1.5">
                      {selectedServices.map(s=>(
                        <div key={s.id} className="flex justify-between items-center"><p className="font-bold text-slate-900 text-xs">{s.name} <span className="text-slate-400 font-normal">· {s.duration}</span></p><p className="font-bold text-slate-600 text-xs">R$ {s.price}</p></div>
                      ))}
                    </div>
                    <div className="border-t border-slate-200 mt-3 pt-3 flex justify-between items-center">
                      <div><p className="font-black text-slate-900 text-sm">Total · {formatDuration(totalMinutes)}</p><p className="text-[10px] text-slate-500">{selectedDate&&dateLabel(selectedDate)} às {selectedTime}</p></div>
                      <p className="font-black text-green-600 text-lg">R$ {totalPrice}</p>
                    </div>
                  </div>
                  {isLoggedClient ? (
                    <>
                      <div className="flex items-center gap-2 px-1"><User size={14} className="text-slate-400"/><p className="text-xs font-bold text-slate-500">Agendando como <span className="text-slate-900 font-black">{clientUser.name || 'você'}</span></p></div>
                      <PaymentChoice coins={coinsPub} coinValue={barber.coin_value} price={totalPrice} useCoins={useCoinsPub} onChange={setUseCoinsPub} barberName={barber.name}/>
                    </>
                  ) : (
                    <>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Seu nome</label><input type="text" value={clientName} onChange={e=>setClientName(e.target.value)} placeholder="Nome e sobrenome" className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-slate-400 transition-colors"/></div>
                      <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">WhatsApp</label><input type="tel" value={clientPhone} onChange={e=>setClientPhone(applyPhoneMask(e.target.value))} placeholder="(41) 99999-9999" className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-slate-400 transition-colors"/></div>
                    </>
                  )}
                  <button onClick={handleSubmitBooking} disabled={submitting} className={`w-full py-4 ${theme.solid} text-white rounded-2xl font-black text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2`}>
                    {submitting?<Loader2 className="animate-spin" size={18}/>:<><CheckCircle size={18}/> Confirmar Agendamento</>}
                  </button>
                  <p className="text-center text-[10px] text-slate-400 font-bold">🔒 Seus dados são usados apenas para este agendamento.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══ ASSINATURA ══ */}
        {pubPlans.length>0&&(
          <div className="mt-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">💜 Planos de assinatura</p>
            <div className="space-y-3">
              {pubPlans.map(plan=>{
                const has=mySubPlanIds.includes(plan.id);
                return (
                  <div key={plan.id} className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-3xl p-5 text-white shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-black text-lg leading-tight">{plan.name}</p>
                        <p className="text-xs font-bold text-white/85 mt-1">
                          {Number(plan.uses_per_month)>0?`${plan.uses_per_month} ${Number(plan.uses_per_month)===1?'atendimento':'atendimentos'} por mês`:'Atendimentos ilimitados no mês'}
                          {Number(plan.coins_per_use)>0?` · 🪙 ${plan.coins_per_use} ${Number(plan.coins_per_use)===1?'moeda':'moedas'} por uso`:''}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-black text-2xl leading-none">{brlMoney(plan.price)}</p>
                        <p className="text-[10px] font-bold text-white/80">por mês</p>
                      </div>
                    </div>
                    <button onClick={()=>!has&&requestSubscription(plan)} disabled={has||subBusy===plan.id}
                      className="mt-4 w-full py-3 bg-white text-purple-700 rounded-2xl font-black text-sm active:scale-95 transition-all disabled:opacity-80 flex items-center justify-center gap-2">
                      {subBusy===plan.id?<Loader2 size={16} className="animate-spin"/>:has?'✓ Você já pediu este plano':'Quero assinar'}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400 font-bold text-center mt-2">Você paga direto para {barber.name.split(' ')[0]}. A assinatura é ativada quando ele(a) confirmar.</p>
          </div>
        )}

        {/* ══ CONVITE PARA O APP COM O BONEQUINHO ══ */}
        {!embedded&&(
          <div className="mt-8 bg-gradient-to-br from-blue-600 to-pink-600 rounded-3xl p-5 text-white shadow-lg overflow-hidden">
            <style>{BUDDY_CSS}</style>
            <div className="flex items-center gap-2">
              <div className="flex items-end -space-x-3 flex-shrink-0">
                <div className="bg-white/90 rounded-2xl p-1"><BuddyFigure gender="m" skin={BUDDY_SKINS[2]} level={3} size={34}/></div>
                <span className="text-xl font-black px-1 z-10">→</span>
                <div className="bg-white rounded-2xl p-1 buddy-jump"><BuddyFigure gender="m" skin={BUDDY_SKINS[2]} level={0} size={34} clapping/></div>
              </div>
              <div className="min-w-0 pl-2">
                <p className="font-black text-base leading-tight">Ganhe seu bonequinho!</p>
                <p className="text-[11px] font-bold text-white/90 leading-snug">No app ele fica limpinho a cada corte. Se demorar, ele fica todo bagunçado 😅</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              {[['🪙','Moedas de desconto'],['🔔','Lembrete do horário'],['💬','Chat com o profissional']].map(([i,l])=>(
                <div key={l} className="bg-white/15 rounded-xl py-2 px-1"><p className="text-lg">{i}</p><p className="text-[9px] font-black leading-tight">{l}</p></div>
              ))}
            </div>
            <button onClick={()=>setAppPrompt('start')} className="mt-4 w-full py-3 bg-white text-blue-700 rounded-2xl font-black text-sm active:scale-95 transition-all">📲 Baixar o app grátis</button>
          </div>
        )}

        <PublicReviews barberId={barber.id}/>

        {/* ══ TRABALHOS ══ */}
        {workPhotos.length>0&&(
          <div className="mt-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Trabalhos recentes</p>
            <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-4 px-4 snap-x">
              {workPhotos.map((url,i)=>(
                <button key={i} onClick={()=>setLightbox(url)} className="flex-shrink-0 snap-start w-36 h-44 rounded-3xl overflow-hidden bg-slate-200 shadow-md active:scale-95 transition-all">
                  <img src={url} alt={`Trabalho ${i+1}`} className="w-full h-full object-cover"/>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ══ SERVIÇOS ══ */}
        <div className="mt-8">
          <div className="flex items-end justify-between mb-3 px-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Serviços</p>
            <span className={`${theme.text} text-[10px] font-bold`}>toque para montar seu combo</span>
          </div>
          <div className="space-y-2">{services.map(s=>{
            const sel=isSelected(s);
            return (
              <button key={s.id} onClick={()=>handleToggleService(s)} className={`w-full rounded-2xl border-2 p-4 flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer ${sel?`${theme.soft} ${theme.border} shadow-md`:'bg-white border-transparent shadow-sm hover:border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${sel?`${theme.solid} text-white`:'bg-slate-100 text-slate-600'}`}>{React.cloneElement(s.icon,{size:18})}</div>
                  <div className="text-left"><p className="font-bold text-sm text-slate-900">{s.name}</p><p className="text-[10px] text-slate-400">⏱ {s.duration}</p></div>
                </div>
                <div className="flex items-center gap-2">
                  <p className="font-black text-green-600 text-sm">R$ {s.price}</p>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${sel?`${theme.solid} ${theme.border}`:'border-slate-200'}`}>{sel&&<CheckCircle size={13} className="text-white"/>}</div>
                </div>
              </button>
            );
          })}</div>
        </div>

        {/* ══ E ainda contamos com mais... (vitrine, só visualização, sem preço) ══ */}
        {menuSections.length>0&&(
          <div className="mt-12">
            <div className="flex items-center gap-3 mb-1">
              <div className={`h-px flex-1 ${theme.soft}`}/>
              <h2 className="text-sm font-black text-slate-900 text-center">E ainda contamos com mais...</h2>
              <div className={`h-px flex-1 ${theme.soft}`}/>
            </div>
            <p className="text-center text-[11px] text-slate-400 font-bold mb-5">Aproveite seu horário e experimente 😋</p>
            {menuSections.map(s=>(
              <div key={s.id} className="mb-6">
                <h3 className={`font-black text-sm mb-3 px-1 ${theme.text}`}>{s.name}</h3>
                <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x">
                  {s.items.map(p=>(
                    <div key={p.id} className="flex-shrink-0 snap-start w-36">
                      <div className="relative w-36 h-36 rounded-3xl bg-slate-100 overflow-hidden shadow-md">
                        {p.photo_url?<img src={p.photo_url} className="w-full h-full object-cover" alt={p.name}/>:<div className="w-full h-full flex items-center justify-center text-slate-300"><Tag size={24}/></div>}
                      </div>
                      <p className="font-black text-slate-900 text-xs mt-2 truncate">{p.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">Agendamento via</p>
          <a href="/" className="font-black text-slate-400 italic text-sm block cursor-pointer hover:opacity-80 transition-opacity">SALÃO<span className="text-blue-500">DIGITAL</span></a>
        </div>
      </div>

      {/* ══ BARRA FLUTUANTE DO COMBO ══ */}
      {bookStep===0&&selectedServices.length>0&&(
        <div className="fixed bottom-0 inset-x-0 p-4 z-40">
          <button onClick={()=>setBookStep(2)} className={`max-w-md mx-auto w-full ${theme.solid} text-white rounded-2xl py-4 px-5 flex items-center justify-between font-black text-sm shadow-2xl active:scale-95 transition-all`}>
            <span className="flex items-center gap-2"><span className="bg-white/25 w-7 h-7 rounded-full flex items-center justify-center text-xs">{selectedServices.length}</span>{formatDuration(totalMinutes)}</span>
            <span>Escolher horário · R$ {totalPrice} →</span>
          </button>
        </div>
      )}

      {/* ══ LIGHTBOX ══ */}
      {lightbox&&(
        <div className="fixed inset-0 z-[300] bg-black/90 flex items-center justify-center p-4" onClick={()=>setLightbox(null)}>
          <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white"><X size={22}/></button>
          <img src={lightbox} alt="Trabalho" className="max-w-full max-h-[85vh] rounded-2xl object-contain"/>
        </div>
      )}

      {/* ══ POP UP DE DOWNLOAD DO APP ══ */}
      {appSheet}
    </div>
  );
};

// ─── CLIENT APP ───────────────────────────────────────────────────────────────
// ─── CARDÁPIO PÚBLICO (CLIENTE) ───────────────────────────────────────────────
const PublicMenuPage = ({ slug }) => {
  const [barber, setBarber] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeCat, setActiveCat] = useState('all');
  const [cart, setCart] = useState({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [clientName, setClientName] = useState(() => { try { return localStorage.getItem('menu_client_name') || ''; } catch (_) { return ''; } });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const load = async () => {
    const { data: prof } = await supabase.from('profiles').select('id,name,avatar_url,bio,menu_color').eq('slug', slug).maybeSingle();
    if (!prof) { setNotFound(true); setLoading(false); return; }
    setBarber(prof);
    const [p, c] = await Promise.all([
      supabase.from('products').select('*').eq('barber_id', prof.id).order('created_at', { ascending: false }),
      supabase.from('product_categories').select('*').eq('barber_id', prof.id).order('created_at', { ascending: true }),
    ]);
    setProducts(p.data || []); setCategories(c.data || []); setLoading(false);
  };
  useEffect(() => { load(); }, [slug]);

  const theme = MENU_THEMES[barber?.menu_color] || MENU_THEMES.blue;
  const hasStock = (p) => p.stock === null || p.stock === undefined || p.stock > 0;

  const add = (p) => setCart(prev => {
    const cur = prev[p.id] || 0;
    if (p.stock !== null && p.stock !== undefined && cur >= p.stock) return prev;
    return { ...prev, [p.id]: cur + 1 };
  });
  const remove = (p) => setCart(prev => {
    const cur = prev[p.id] || 0;
    const n = { ...prev };
    if (cur <= 1) delete n[p.id]; else n[p.id] = cur - 1;
    return n;
  });

  const cartItems = products.filter(p => cart[p.id]).map(p => ({ ...p, qty: cart[p.id] }));
  const total = cartItems.reduce((s, i) => s + Number(i.price) * i.qty, 0);
  const count = cartItems.reduce((s, i) => s + i.qty, 0);
  const visible = activeCat === 'all' ? products : products.filter(p => p.category_id === activeCat);

  const submit = async () => {
    if (!clientName.trim()) { alert('Digite seu nome.'); return; }
    setSending(true);
    try { localStorage.setItem('menu_client_name', clientName.trim()); } catch (_) {}
    const { error } = await supabase.rpc('place_menu_order', {
      p_barber: String(barber.id),
      p_client: clientName.trim(),
      p_items: cartItems.map(i => ({ product_id: String(i.id), qty: i.qty })),
    });
    setSending(false);
    if (error) { alert(error.message); load(); return; }
    setCart({}); setShowCheckout(false); setDone(true); load();
  };

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><Loader2 className="animate-spin text-slate-400" size={28}/></div>;
  if (notFound) return <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-center"><p className="text-slate-500 font-bold">Cardápio não encontrado.</p></div>;

  if (done) return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6"><CheckCircle size={40} className="text-green-600"/></div>
      <h2 className="text-2xl font-black text-slate-900 mb-2">Pedido enviado!</h2>
      <p className="text-slate-500 text-sm mb-8">{barber.name} já recebeu o seu pedido.</p>
      <button onClick={() => setDone(false)} className={`px-6 py-3 ${theme.solid} text-white rounded-xl font-black text-sm active:scale-95 transition-all`}>Fazer outro pedido</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <div className={`${theme.solid} px-6 pt-10 pb-8 text-center`}>
        <div className="w-20 h-20 rounded-full overflow-hidden bg-white/20 mx-auto mb-3 border-4 border-white/40">
          {barber.avatar_url ? <img src={barber.avatar_url} className="w-full h-full object-cover" alt={barber.name}/>
            : <div className="w-full h-full flex items-center justify-center"><User size={30} className="text-white"/></div>}
        </div>
        <h1 className="text-white font-black text-xl leading-tight">{barber.name}</h1>
        <p className="text-white/80 text-xs font-bold uppercase tracking-widest mt-1">Cardápio</p>
      </div>

      <div className="max-w-md mx-auto px-4">
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto py-4">
            {[{ id: 'all', name: 'Todos' }, ...categories].map(c => (
              <button key={c.id} onClick={() => setActiveCat(c.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-black transition-all ${activeCat === c.id ? `${theme.solid} text-white` : 'bg-white border border-slate-200 text-slate-500'}`}>{c.name}</button>
            ))}
          </div>
        )}

        {visible.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-16">Nenhum produto disponível.</p>
        ) : (
          <div className="space-y-3 mt-2">
            {visible.map(p => {
              const qty = cart[p.id] || 0;
              const ok = hasStock(p);
              return (
                <div key={p.id} className={`flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-3 ${ok ? '' : 'opacity-50'}`}>
                  <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                    {p.photo_url ? <img src={p.photo_url} className="w-full h-full object-cover" alt={p.name}/>
                      : <div className="w-full h-full flex items-center justify-center text-slate-300"><Tag size={22}/></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-900 text-sm leading-tight">{p.name}</p>
                    <p className={`font-black text-sm mt-1 ${theme.text}`}>R$ {Number(p.price).toFixed(2)}</p>
                    {!ok && <p className="text-[10px] font-black text-red-500 uppercase mt-0.5">Esgotado</p>}
                  </div>
                  {ok && (qty === 0 ? (
                    <button onClick={() => add(p)} className={`w-10 h-10 rounded-full ${theme.solid} text-white text-xl font-black active:scale-90 transition-all`}>+</button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => remove(p)} className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-black active:scale-90">−</button>
                      <span className="w-5 text-center font-black text-sm">{qty}</span>
                      <button onClick={() => add(p)} className={`w-8 h-8 rounded-full ${theme.solid} text-white font-black active:scale-90`}>+</button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {count > 0 && !showCheckout && (
        <div className="fixed bottom-0 inset-x-0 p-4 z-40">
          <button onClick={() => setShowCheckout(true)} className={`max-w-md mx-auto w-full ${theme.solid} text-white rounded-2xl py-4 px-5 flex items-center justify-between font-black text-sm shadow-xl active:scale-95 transition-all`}>
            <span>🛒 {count} {count > 1 ? 'itens' : 'item'}</span>
            <span>Ver pedido · R$ {total.toFixed(2)}</span>
          </button>
        </div>
      )}

      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-slate-900/70" onClick={() => setShowCheckout(false)}/>
          <div className="relative bg-white w-full max-w-md rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto">
            <h3 className="font-black text-slate-900 text-lg mb-4">Seu pedido</h3>
            <div className="space-y-2 mb-4">
              {cartItems.map(i => (
                <div key={i.id} className="flex justify-between text-sm">
                  <span className="text-slate-700">{i.qty}x {i.name}</span>
                  <span className="font-bold text-slate-900">R$ {(Number(i.price) * i.qty).toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="font-black text-slate-900">Total</span>
                <span className={`font-black ${theme.text}`}>R$ {total.toFixed(2)}</span>
              </div>
            </div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Seu nome</label>
            <input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="Como podemos te chamar?"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-slate-400 mb-4"/>
            <button onClick={submit} disabled={sending || !clientName.trim()}
              className={`w-full py-4 ${theme.solid} text-white rounded-xl font-black text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2`}>
              {sending ? <Loader2 className="animate-spin" size={18}/> : 'Enviar pedido'}
            </button>
            <button onClick={() => setShowCheckout(false)} className="w-full text-slate-400 font-bold text-xs mt-3">Voltar ao cardápio</button>
          </div>
        </div>
      )}
    </div>
  );
};
const COIN_COST_FREE_CUT = 10;   // moedas para trocar por 1 corte (igual ao LOYALTY_REDEEM_COINS do profissional)
const DEFAULT_COIN_VALUE = 5;    // usado SÓ na demonstração (FAKE_BONUS_COINS). O valor real vem de barber.coin_value
const FAKE_BONUS_COINS = 0;      // coloque 7, por exemplo, para ver a tela de moedas "cheia"

const normText = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const isContinuationApp = (a) => typeof a?.service_name === 'string' && a.service_name.endsWith(' (continuação)');
const brlMoney = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
const clientTimeToMin = (t) => { const [h, m] = String(t || '00:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const CLIENT_SUB_STATUS = {
  pendente:  { l: 'Aguardando', c: 'bg-blue-100 text-blue-700' },
  ativa:     { l: 'Ativa',     c: 'bg-green-100 text-green-700' },
  pausada:   { l: 'Pausada',   c: 'bg-amber-100 text-amber-700' },
  cancelada: { l: 'Cancelada', c: 'bg-slate-200 text-slate-500' },
};

// Nuvenzinha com a bio do profissional
const BioCloud = ({ text, inline = false, index = 0 }) => {
  if (!text) return inline ? null : <div className="h-7" />;
  return (
    <div className={`flex flex-col ${inline ? 'items-start' : 'items-center'} max-w-full`}>
      <div className="cloud-float relative bg-white border border-sky-100 rounded-full px-3 py-1 shadow-sm max-w-full"
        style={{ animationDelay: `${(index % 5) * 0.6}s` }}>
        <p className="text-[10px] font-bold italic text-blue-600 truncate">"{text}"</p>
      </div>
      {!inline && (
        <div className="flex flex-col items-center mt-0.5">
          <span className="w-1.5 h-1.5 bg-white border border-sky-100 rounded-full" />
          <span className="w-1 h-1 bg-white border border-sky-100 rounded-full mt-0.5" />
        </div>
      )}
    </div>
  );
};

const ProAvatar = ({ barber, size = 56 }) => (
  <StoryRing rating={getBarberRating(barber)} size={size}>
    {barber.avatar_url
      ? <img src={barber.avatar_url} className="w-full h-full object-cover" alt={barber.name} />
      : <div className="w-full h-full flex items-center justify-center bg-slate-200"><User size={Math.round(size / 3)} className="text-slate-400" /></div>}
  </StoryRing>
);

// Card do carrossel da home
const ProCarouselCard = ({ barber, onOpen, index, isDark }) => {
  const rating = getBarberRating(barber);
  const dk = isDark ? { color: '#ffffff' } : undefined;
  return (
    <button onClick={() => onOpen(barber)}
      className="flex-shrink-0 snap-start w-[152px] bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden active:scale-95 transition-all text-left">
      <div className="relative bg-gradient-to-br from-slate-800 to-slate-900 pt-4 pb-6 flex flex-col items-center">
        {barber.featured_rank && (
          <div className="absolute top-2 left-2 bg-amber-500 rounded-full px-1.5 py-0.5 text-[8px] font-black text-white">★{barber.featured_rank}</div>
        )}
        <BioCloud text={barber.bio} index={index} />
        <div className="mt-1"><ProAvatar barber={barber} size={72} /></div>
      </div>
      <div className="px-3 pt-3 pb-3">
        <p className="font-black text-slate-900 text-xs leading-tight truncate" style={dk}>{barber.name}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <StarRating rating={rating} />
          <span className="text-[9px] font-black text-amber-500">{rating}</span>
        </div>
        {barber.distanceLabel && (
          <div className="flex items-center gap-0.5 mt-1.5">
            <MapPin size={9} className="text-blue-400" />
            <span className="text-[9px] font-bold text-blue-500">{barber.distanceLabel}</span>
          </div>
        )}
        <p className="mt-2 text-[9px] font-black text-blue-600 uppercase tracking-tight flex items-center gap-0.5">Ver perfil <ChevronRight size={10} /></p>
      </div>
    </button>
  );
};

// Card da assinatura do cliente (somente leitura: quem registra os usos é o profissional)
const ClientSubscriptionCard = ({ sub, barber, isDark, onOpenPro }) => {
  const dk = isDark ? { color: '#ffffff' } : undefined;
  const today = localISO(new Date());
  const limited = Number(sub.uses_per_month) > 0;
  const used = Number(sub.uses_in_cycle) || 0;
  const left = limited ? Math.max(0, Number(sub.uses_per_month) - used) : null;
  const pct = limited ? Math.min(100, (used / Number(sub.uses_per_month)) * 100) : 0;
  const overdue = sub.status === 'ativa' && sub.renews_at && sub.renews_at < today;
  const st = overdue ? { l: 'Vencida', c: 'bg-red-100 text-red-600' } : (CLIENT_SUB_STATUS[sub.status] || CLIENT_SUB_STATUS.ativa);
  const renewLabel = sub.renews_at ? sub.renews_at.split('-').reverse().join('/') : '—';
  const border = overdue ? 'border-l-red-500' : sub.status === 'ativa' ? 'border-l-purple-500' : 'border-l-slate-300';

  return (
    <div className={`bg-white rounded-2xl border border-slate-100 border-l-4 ${border} shadow-sm p-4`}>
      <div className="flex items-center gap-3 mb-3">
        {barber
          ? <ProAvatar barber={barber} size={44} />
          : <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center"><User size={16} className="text-slate-400" /></div>}
        <div className="flex-1 min-w-0">
          <p className="font-black text-slate-900 text-sm truncate" style={dk}>{sub.plan_name}</p>
          <p className="text-[10px] text-purple-600 font-bold truncate">com {barber?.name || 'Profissional'} · {brlMoney(sub.price)}/mês</p>
        </div>
        <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase flex-shrink-0 ${st.c}`}>{st.l}</span>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold text-slate-500">Usos neste ciclo</span>
          <span className="text-[10px] font-black text-slate-900" style={dk}>
            {limited ? `${used}/${sub.uses_per_month}` : `${used} · ilimitado`}
          </span>
        </div>
        {limited && (
          <>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${left === 0 ? 'bg-red-400' : 'bg-gradient-to-r from-purple-400 to-purple-600'}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 mt-1">
              {left === 0 ? 'Você usou todos os cortes deste ciclo' : `Restam ${left} ${left === 1 ? 'uso' : 'usos'} neste ciclo`}
            </p>
          </>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
          <p className="text-sm font-black" style={{ color: '#0f172a' }}>{sub.total_uses || 0}</p>
          <p className="text-[8px] font-bold text-slate-400 uppercase">Usos total</p>
        </div>
        <div className="bg-amber-50 rounded-xl p-2 text-center border border-amber-100">
          <p className="text-sm font-black text-amber-600">🪙 {sub.coins_earned || 0}</p>
          <p className="text-[8px] font-bold text-amber-600 uppercase">Moedas</p>
        </div>
        <div className={`rounded-xl p-2 text-center border ${overdue ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
          <p className="text-sm font-black" style={{ color: overdue ? '#ef4444' : '#0f172a' }}>{renewLabel.split('/').slice(0, 2).join('/')}</p>
          <p className="text-[8px] font-bold text-slate-400 uppercase">{overdue ? 'Venceu' : 'Renova'}</p>
        </div>
      </div>

      {overdue && (
        <p className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mt-3">
          Sua assinatura venceu em {renewLabel}. Fale com seu profissional para renovar.
        </p>
      )}
      {barber && (
        <button onClick={() => onOpenPro(barber)} className="w-full mt-3 py-2.5 bg-purple-50 text-purple-600 rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95 transition-all">
          Ver perfil e agendar
        </button>
      )}
    </div>
  );
};

// ─── CLIENT APP ───────────────────────────────────────────────────────────────
const BUDDY_SKINS = ['#f9d7b5', '#e8b98f', '#c68b5e', '#8d5a3b', '#5c3a24'];
const BUDDY_DAYS_DIRTY = 13;

const buddyDaysSinceCare = (apps) => {
  const valid = (apps || []).filter(a => a.status !== 'rejected' && a.status !== 'cancelled');
  if (!valid.length) return BUDDY_DAYS_DIRTY;
  const last = Math.max(...valid.map(a => new Date(a.created_at || `${a.date}T${a.time || '12:00'}`).getTime()).filter(n => !isNaN(n)));
  if (!isFinite(last)) return BUDDY_DAYS_DIRTY;
  return Math.max(0, Math.floor((Date.now() - last) / 86400000));
};

const isViradaSeason = () => { const d = new Date(); const m = d.getMonth(), day = d.getDate(); return (m === 11 && day >= 26) || (m === 0 && day <= 1); };
const VIRADA_MOOD = [
  'Tô no estilo pra virada! 🥂✨',
  'Já tá no estilo pra virada? Agenda aí! 🥂',
  'A virada tá chegando e eu tô bagunçado! ✂️🥂',
  'Socorro! Não dá pra virar o ano assim! Agenda 🙏',
];
const buddyMoodText = (level) => isViradaSeason() ? VIRADA_MOOD[level] : BUDDY_MOOD[level].t;

const buddyLevel = (days) => days < 6 ? 0 : days < 9 ? 1 : days < BUDDY_DAYS_DIRTY ? 2 : 3;

const BUDDY_MOOD = [
  { t: 'Tô limpinho e no estilo! ✨', c: '#16a34a' },
  { t: 'Tô começando a ficar bagunçado…', c: '#ca8a04' },
  { t: 'Preciso de um trato logo! ✂️', c: '#ea580c' },
  { t: 'Socorro! Tô todo sujo! Agenda aí 🙏', c: '#dc2626' },
];

const BuddyShoe = ({ x, shoe, skin }) => {
  if (shoe === 'salto') return (
    <g>
      <path d={`M${x - 4} 90 L${x + 4.5} 92.2 Q${x + 7} 93 ${x + 6.5} 95.2 L${x - 1.5} 95.2 Q${x - 2.5} 93 ${x - 4} 93 Z`} fill="#dc2626"/>
      <rect x={x - 4.6} y="92.6" width="1.8" height="4.4" rx="0.6" fill="#7f1d1d"/>
    </g>
  );
  if (shoe === 'sapatilha') return (
    <g>
      <ellipse cx={x + 1.2} cy="94" rx="5.6" ry="2.4" fill="#f472b6"/>
      <path d={`M${x - 3} 93.2 q4 -2 8 0`} stroke={skin} strokeWidth="1.4" fill="none"/>
      <circle cx={x + 3.6} cy="92.8" r="1.1" fill="#fff"/>
    </g>
  );
  if (shoe === 'sandalia') return (
    <g>
      <ellipse cx={x + 1.2} cy="94" rx="5.2" ry="2.1" fill={skin}/>
      <rect x={x - 4.2} y="95.2" width="11" height="1.8" rx="0.9" fill="#92400e"/>
      <path d={`M${x - 2.5} 94.5 L${x + 1.5} 92.2 L${x + 5} 94.5`} stroke="#b45309" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
    </g>
  );
  return (
    <g>
      <path d={`M${x - 4} 90.5 h6.5 q5 0 5.2 3.6 q0 1.8 -1.8 1.8 h-9.6 q-1.6 0 -1.6 -1.8 Z`} fill="#3f2a1d"/>
      <path d={`M${x - 4} 95.3 h11`} stroke="#1c120b" strokeWidth="1.2"/>
      <circle cx={x + 2} cy="91.8" r="0.7" fill="#d6c3b0"/>
    </g>
  );
};

const BuddyFigure = ({ gender = 'm', skin = BUDDY_SKINS[1], outfit = 'normal', shoe, level = 0, size = 72, walking = false, clapping = false, sitting = false }) => {
  const female = gender === 'f';
  const ano = outfit === 'anonovo';
  const natal = outfit === 'natal';
  const salao = outfit === 'salao';
  const shoeOk = female ? ['salto', 'sapatilha'] : ['sapato', 'sandalia'];
  const shoeType = shoeOk.includes(shoe) ? shoe : shoeOk[female ? 1 : 0];
  const shirt = natal ? '#dc2626' : ano ? '#ffffff' : salao ? '#111827' : female ? '#db2777' : '#2563eb';
  const shirtDark = natal ? '#991b1b' : ano ? '#cbd5e1' : salao ? '#3b82f6' : female ? '#9d174d' : '#1d4ed8';
  const pants = natal ? '#166534' : ano ? '#e2e8f0' : '#1e293b';
  const hair = female ? '#4a2a17' : '#2b1a10';
  const dirt = '#6b4f2a';
  const idle = !walking && !clapping && !sitting;
  const spots = [[30, 62], [40, 70], [27, 74], [44, 58], [35, 80], [22, 64]].slice(0, level * 2);
  const legL = sitting ? 'buddy-sit-l' : walking ? 'buddy-leg-l' : idle && !female ? 'buddy-idle-leg-l' : '';
  const legR = sitting ? 'buddy-sit-r' : walking ? 'buddy-leg-r' : idle && !female ? 'buddy-idle-leg-r' : '';
  const armR = clapping ? 'buddy-arm-r-clap' : walking ? 'buddy-arm-r' : idle && female ? 'buddy-wave' : '';
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 70 100" style={{ overflow: 'visible' }}>
      {level >= 3 && (
        <g className="buddy-stink" stroke="#84cc16" strokeWidth="2" fill="none" opacity="0.8">
          <path d="M10 22 q4 -6 0 -12 q-4 -6 0 -12"/>
          <path d="M60 24 q4 -6 0 -12 q-4 -6 0 -12"/>
        </g>
      )}
      <ellipse cx="35" cy="97" rx="15" ry="2.2" fill="#0f172a" opacity="0.12"/>

      {female && (
        <path d={level >= 2
          ? 'M15 30 q-1 -21 20 -21 q21 0 20 21 l3 24 q-3 3 -7 1 l-3 -4 l-2 4 l-3 -15 h-16 l-3 15 l-2 -4 l-3 4 q-4 2 -7 -1 Z'
          : 'M16 30 q0 -21 19 -21 q19 0 19 21 l1 23 q-4 4 -9 2 l-1 -15 h-20 l-1 15 q-5 2 -9 -2 Z'} fill={hair}/>
      )}

      <g className={legL} style={{ transformOrigin: '30.5px 76px' }}>
        <rect x="27" y="75" width="7" height="17" rx="3" fill={female ? skin : pants}/>
        <BuddyShoe x={30.5} shoe={shoeType} skin={skin}/>
      </g>
      <g className={legR} style={{ transformOrigin: '39.5px 76px' }}>
        <rect x="36" y="75" width="7" height="17" rx="3" fill={female ? skin : pants}/>
        <BuddyShoe x={39.5} shoe={shoeType} skin={skin}/>
      </g>

      <rect x="31" y="44" width="8" height="9" rx="3" fill={skin}/>
      <rect x="31" y="47" width="8" height="3" fill="#000" opacity="0.08"/>

      {female ? (
        <g>
          <path d="M23 52 q12 -4.5 24 0 l1.5 12 h-27 Z" fill={shirt} stroke={ano ? shirtDark : 'none'} strokeWidth="0.8"/>
          <path d="M21.5 63 h27 l6 17 q-19.5 5 -39 0 Z" fill={shirt} stroke={ano ? shirtDark : 'none'} strokeWidth="0.8"/>
          <path d="M22 63.5 h26" stroke={shirtDark} strokeWidth="1.6"/>
          <path d="M30.5 52.5 q4.5 4 9 0" stroke={shirtDark} strokeWidth="1.3" fill="none"/>
        </g>
      ) : (
        <g>
          <path d="M22 53 q13 -5.5 26 0 l1.5 24 q-14.5 4.5 -29 0 Z" fill={shirt} stroke={ano ? shirtDark : 'none'} strokeWidth="0.8"/>
          <path d="M30 51.8 l5 6 l5 -6" stroke={shirtDark} strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
          <path d="M23 70 q12 3 24 0" stroke={shirtDark} strokeWidth="0.8" fill="none" opacity="0.5"/>
        </g>
      )}
      {natal && <rect x={female ? 16 : 21} y={female ? 76 : 73} width={female ? 38 : 28} height="4.5" rx="2" fill="#fff"/>}
      {ano && <><rect x={female ? 22 : 21} y={female ? 62 : 71} width={female ? 26 : 28} height="3.5" rx="1.75" fill="#f59e0b"/>{!female && <><circle cx="35" cy="61" r="1.4" fill="#f59e0b"/><circle cx="35" cy="66" r="1.4" fill="#f59e0b"/></>}</>}

      {salao && (
        <g>
          <rect x="28.5" y={female ? 55 : 58} width="13" height="9" rx="2.5" fill="#2563eb"/>
          <circle cx="32.2" cy={female ? 61.6 : 64.6} r="1.5" fill="none" stroke="#fff" strokeWidth="1"/>
          <circle cx="37.8" cy={female ? 61.6 : 64.6} r="1.5" fill="none" stroke="#fff" strokeWidth="1"/>
          <path d={female ? 'M33.2 60.4 L38.6 56.6 M36.8 60.4 L31.4 56.6' : 'M33.2 63.4 L38.6 59.6 M36.8 63.4 L31.4 59.6'} stroke="#fff" strokeWidth="1.1" strokeLinecap="round"/>
          {!female && <rect x="21" y="71" width="28" height="2.4" fill="#2563eb"/>}
        </g>
      )}
      {level >= 2 && <path d="M26 64 l4 4 l-4 4 M44 60 l-4 3 l4 4" stroke="#fef3c7" strokeWidth="1.5" fill="none"/>}
      {level >= 3 && <><rect x="38" y="68" width="7" height="6" fill="#a16207" opacity="0.8"/><rect x="25" y="56" width="6" height="5" fill="#a16207" opacity="0.8"/></>}

      <g className={clapping ? 'buddy-arm-l-clap' : walking ? 'buddy-arm-l' : ''} style={{ transformOrigin: '22px 55px' }}>
        <rect x="14" y="60" width="7" height="13" rx="3.5" fill={skin}/>
        <rect x="13.5" y="53" width="9" height="11" rx="4.5" fill={shirt} stroke={ano ? shirtDark : 'none'} strokeWidth="0.8"/>
        <circle cx="17.5" cy="74.5" r="3.6" fill={skin}/>
      </g>
      <g className={armR} style={{ transformOrigin: '48px 55px' }}>
        <rect x="49" y="60" width="7" height="13" rx="3.5" fill={skin}/>
        <rect x="47.5" y="53" width="9" height="11" rx="4.5" fill={shirt} stroke={ano ? shirtDark : 'none'} strokeWidth="0.8"/>
        <circle cx="52.5" cy="74.5" r="3.6" fill={skin}/>
      </g>
      {spots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2 + (i % 2)} fill={dirt} opacity="0.75"/>)}

      <circle cx="18.5" cy="32" r="3.6" fill={skin}/>
      <circle cx="51.5" cy="32" r="3.6" fill={skin}/>
      <circle cx="35" cy="30" r="17" fill={skin}/>
      <ellipse cx="35" cy="40" rx="11" ry="5" fill="#000" opacity="0.04"/>
      <circle cx="25.5" cy="37" r="3" fill="#fb7185" opacity="0.28"/>
      <circle cx="44.5" cy="37" r="3" fill="#fb7185" opacity="0.28"/>
      {level >= 1 && <circle cx="24" cy="40" r="2.5" fill={dirt} opacity="0.6"/>}
      {level >= 2 && <circle cx="45" cy="22" r="3" fill={dirt} opacity="0.6"/>}
      {level >= 3 && <><circle cx="41" cy="42" r="2.5" fill={dirt} opacity="0.7"/><path d="M27 43 q3 2 6 0" stroke={dirt} strokeWidth="2" fill="none"/></>}

      {female
        ? (level === 0
            ? <path d="M17.5 29 q1 -16 17.5 -16 q16.5 0 17.5 16 q-5 -7 -11 -8.5 q-4 5.5 -11 6.5 q-7 1 -13 2 Z" fill={hair}/>
            : <path d="M17 30 q1 -17 18 -17 q17 0 18 17 l-3 -3 l-2 4 l-3 -6 l-3 4 l-4 -6 l-3 5 l-4 -5 l-3 5 l-3 -4 l-2 4 Z" fill={hair}/>)
        : (level === 0
            ? <path d="M18 28 q0 -16 17 -16 q17 0 17 15 q-2 -3 -5 -4 q-4 4 -12 4 q-8 0 -12 3 q-3 1 -5 -2 Z" fill={hair}/>
            : level === 1
              ? <path d="M17 29 q1 -17 18 -17 q17 0 18 17 l-4 -4 l-3 5 l-4 -6 l-4 5 l-4 -6 l-4 5 l-4 -5 l-3 5 Z" fill={hair}/>
              : <path d="M15 31 l-2 -14 l7 6 l1 -12 l6 8 l4 -12 l4 11 l6 -10 l2 12 l8 -6 l-2 14 l-4 -4 l-3 5 l-4 -6 l-4 5 l-4 -6 l-4 5 l-4 -5 l-3 5 Z" fill={hair}/>)}
      {!female && level === 0 && <><rect x="17.5" y="28" width="2.6" height="6" rx="1.3" fill={hair}/><rect x="49.9" y="28" width="2.6" height="6" rx="1.3" fill={hair}/></>}

      {natal && (
        <g>
          <path d="M15 20 Q35 -4 55 20 Z" fill="#dc2626"/>
          <path d="M50 12 Q62 8 62 22" stroke="#dc2626" strokeWidth="5" fill="none" strokeLinecap="round"/>
          <circle cx="62" cy="24" r="4" fill="#fff"/>
          <rect x="13" y="17" width="44" height="6" rx="3" fill="#fff"/>
        </g>
      )}
      {ano && (
        <g>
          <path d="M25 16 L35 -9 L45 16 Z" fill="#f59e0b"/>
          <path d="M30 4 L40 4 M27.5 11 L42.5 11" stroke="#fde68a" strokeWidth="2.4"/>
          <circle cx="35" cy="-10" r="3.4" fill="#ec4899"/>
          <circle cx="8" cy="10" r="1.8" fill="#ec4899"/><circle cx="62" cy="6" r="1.8" fill="#3b82f6"/><circle cx="4" cy="30" r="1.5" fill="#f59e0b"/><circle cx="66" cy="34" r="1.5" fill="#22c55e"/>
        </g>
      )}

      <path d="M25 26 q3.5 -2.2 7 0" stroke={hair} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M38 26 q3.5 -2.2 7 0" stroke={hair} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <ellipse cx="28.5" cy="31.5" rx="2.9" ry="3.5" fill="#1f2937"/>
      <ellipse cx="41.5" cy="31.5" rx="2.9" ry="3.5" fill="#1f2937"/>
      <circle cx="29.5" cy="30.2" r="1.1" fill="#fff"/>
      <circle cx="42.5" cy="30.2" r="1.1" fill="#fff"/>
      {female && <><path d="M25.2 29 l-1.8 -1.6 M25.6 30.6 l-2.2 -0.4" stroke="#1f2937" strokeWidth="0.9" strokeLinecap="round"/><path d="M44.8 29 l1.8 -1.6 M44.4 30.6 l2.2 -0.4" stroke="#1f2937" strokeWidth="0.9" strokeLinecap="round"/></>}
      {ano && <g fill="none" stroke="#f59e0b" strokeWidth="1.8"><circle cx="28.5" cy="31.5" r="5.4"/><circle cx="41.5" cy="31.5" r="5.4"/><path d="M33.9 31.5 h2.2"/></g>}
      <path d="M34.2 35 q0.8 1.6 1.6 0" stroke="#000" strokeWidth="0.9" fill="none" opacity="0.35" strokeLinecap="round"/>
      {level === 0 || clapping
        ? <path d="M29.5 39 q5.5 5.5 11 0 Z" fill="#7f1d1d"/>
        : level >= 2
          ? <path d="M29.5 42 q5.5 -4.5 11 0" stroke="#1f2937" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
          : <path d="M30.5 40.5 h9" stroke="#1f2937" strokeWidth="1.8" strokeLinecap="round"/>}
      {(level === 0 || clapping) && <path d="M32 41.6 q3 1.6 6 0" stroke="#fda4af" strokeWidth="1.4" fill="none" strokeLinecap="round"/>}
      {female && <path d={level === 0 || clapping ? 'M29.5 39 q5.5 5.5 11 0' : 'M30.5 40.5 h9'} stroke="#e11d48" strokeWidth="0.9" fill="none" opacity="0.6"/>}
      {level === 0 && !clapping && <text x="56" y="10" fontSize="10">✨</text>}
      {level >= 3 && <text x="54" y="46" fontSize="9" className="buddy-fly">🪰</text>}
    </svg>
  );
};

const BUDDY_CSS = `
  @keyframes buddyLeg { 0%,100% { transform: rotate(18deg) } 50% { transform: rotate(-18deg) } }
  @keyframes buddyArm { 0%,100% { transform: rotate(-20deg) } 50% { transform: rotate(20deg) } }
  @keyframes buddyClapL { 0%,100% { transform: rotate(-150deg) } 50% { transform: rotate(-120deg) } }
  @keyframes buddyClapR { 0%,100% { transform: rotate(150deg) } 50% { transform: rotate(120deg) } }
  @keyframes buddyBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
  @keyframes buddyJump { 0%,100% { transform: translateY(0) } 40% { transform: translateY(-22px) } }
  @keyframes buddyStink { 0% { opacity: .2; transform: translateY(4px) } 50% { opacity: .9 } 100% { opacity: .2; transform: translateY(-4px) } }
  @keyframes buddyFly { 0%,100% { transform: translate(0,0) } 25% { transform: translate(4px,-5px) } 75% { transform: translate(-4px,3px) } }
  @keyframes buddyPop { 0% { transform: scale(.6); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
  .buddy-leg-l { animation: buddyLeg .5s ease-in-out infinite }
  .buddy-leg-r { animation: buddyLeg .5s ease-in-out infinite reverse }
  .buddy-arm-l { animation: buddyArm .5s ease-in-out infinite reverse }
  .buddy-arm-r { animation: buddyArm .5s ease-in-out infinite }
  .buddy-arm-l-clap { animation: buddyClapL .25s ease-in-out infinite }
  .buddy-arm-r-clap { animation: buddyClapR .25s ease-in-out infinite }
  .buddy-bob { animation: buddyBob .5s ease-in-out infinite }
  .buddy-jump { animation: buddyJump .5s ease-in-out infinite }
  .buddy-stink { animation: buddyStink 1.6s ease-in-out infinite }
  .buddy-fly { animation: buddyFly .4s linear infinite }
  .buddy-pop { animation: buddyPop .25s ease-out }
  @keyframes buddySwing { 0%,100% { transform: rotate(-8deg) } 50% { transform: rotate(14deg) } }
  .buddy-sit-l { animation: buddySwing 1.2s ease-in-out infinite }
  .buddy-sit-r { animation: buddySwing 1.2s ease-in-out infinite .3s }
  @keyframes buddyWave { 0%,55%,100% { transform: rotate(0deg) } 62% { transform: rotate(-155deg) } 70% { transform: rotate(-125deg) } 78% { transform: rotate(-155deg) } 86% { transform: rotate(-125deg) } 93% { transform: rotate(-150deg) } }
  .buddy-wave { animation: buddyWave 3.2s ease-in-out infinite }
  @keyframes buddyIdleLeg { 0%,100% { transform: rotate(-7deg) } 50% { transform: rotate(7deg) } }
  .buddy-idle-leg-l { animation: buddyIdleLeg 1.4s ease-in-out infinite }
  .buddy-idle-leg-r { animation: buddyIdleLeg 1.4s ease-in-out infinite reverse }
  @media (prefers-reduced-motion: reduce) { .buddy-leg-l,.buddy-leg-r,.buddy-arm-l,.buddy-arm-r,.buddy-bob,.buddy-stink,.buddy-fly,.buddy-wave,.buddy-idle-leg-l,.buddy-idle-leg-r { animation: none } }
`;

const loadBuddyPrefs = (user) => {
  const def = { gender: 'm', skin: BUDDY_SKINS[1], outfit: 'normal', hidden: false };
  try {
    const saved = JSON.parse(localStorage.getItem(`buddy_${user?.id || 'guest'}`) || 'null');
    return { ...def, ...(user?.buddy || {}), ...(saved || {}) };
  } catch (_) { return { ...def, ...(user?.buddy || {}) }; }
};

const showBuddySharePreview = (dataUrl, text, fileName) => {
  const old = document.getElementById('buddy-share-preview');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.id = 'buddy-share-preview';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;gap:14px;font-family:system-ui,-apple-system,sans-serif';
  const img = document.createElement('img');
  img.src = dataUrl;
  img.alt = 'Meu bonequinho';
  img.style.cssText = 'max-width:100%;max-height:62vh;border-radius:24px;box-shadow:0 10px 40px rgba(0,0,0,.5);-webkit-touch-callout:default;user-select:auto';
  const hint = document.createElement('p');
  hint.textContent = 'Segure a imagem para salvar ou compartilhar 📲';
  hint.style.cssText = 'color:#fff;font-weight:800;font-size:14px;text-align:center;margin:0';
  const wa = document.createElement('a');
  wa.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  wa.target = '_blank';
  wa.rel = 'noreferrer';
  wa.textContent = 'Mandar o link no WhatsApp';
  wa.style.cssText = 'background:#22c55e;color:#fff;font-weight:900;font-size:15px;padding:14px 22px;border-radius:16px;text-decoration:none;width:100%;max-width:340px;text-align:center';
  const close = document.createElement('button');
  close.textContent = 'Fechar';
  close.style.cssText = 'background:transparent;color:#cbd5e1;font-weight:800;font-size:14px;border:0;padding:8px';
  close.onclick = () => wrap.remove();
  wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  if (fileName) {
    const dl = document.createElement('a');
    dl.href = dataUrl;
    dl.download = fileName;
    dl.textContent = 'Baixar imagem para imprimir';
    dl.style.cssText = 'background:#2563eb;color:#fff;font-weight:900;font-size:15px;padding:14px 22px;border-radius:16px;text-decoration:none;width:100%;max-width:340px;text-align:center';
    wrap.append(img, hint, dl, wa, close);
  } else {
    wrap.append(img, hint, wa, close);
  }
  document.body.appendChild(wrap);
};

const buddySvgToImage = async (svgEl) => {
  const clone = svgEl.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', '460');
  clone.setAttribute('height', '644');
  clone.querySelectorAll('text').forEach(t => t.remove());
  clone.querySelectorAll('[class]').forEach(n => n.removeAttribute('class'));
  const xml = new XMLSerializer().serializeToString(clone);
  const load = (src) => new Promise((res, rej) => { const im = new window.Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  try {
    return await load('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml))));
  } catch (_) {
    const url = window.URL.createObjectURL(new window.Blob([xml], { type: 'image/svg+xml' }));
    try { return await load(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
  }
};

const loadImg = (src) => new Promise((resolve, reject) => {
  const im = new window.Image();
  im.crossOrigin = 'anonymous';
  im.onload = () => resolve(im);
  im.onerror = () => reject(new Error('imagem'));
  im.src = src;
});

const PLAQ_COLORS = { blue: '#2563eb', green: '#16a34a', gray: '#64748b', pink: '#ec4899', black: '#0f172a' };

const gerarPlaquinha = async (barber) => {
  const slug = barber.slug || generateSlug(barber.name || 'profissional', barber.id);
  const url = getPublicUrl(slug);
  const W = 1748, H = 2480;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const cor = PLAQ_COLORS[barber.menu_color] || PLAQ_COLORS.blue;
  x.fillStyle = cor; x.fillRect(0, 0, W, H);
  let av = null;
  if (barber.avatar_url) { try { av = await loadImg(barber.avatar_url); } catch (_) {} }
  if (av) {
    x.save();
    x.globalAlpha = 0.28;
    x.filter = 'blur(40px)';
    const s0 = Math.max(W / av.width, H / av.height) * 1.25;
    x.drawImage(av, (W - av.width * s0) / 2, (H - av.height * s0) / 2, av.width * s0, av.height * s0);
    x.restore();
  }
  const sh = x.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(0,0,0,0.15)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.40)'); sh.addColorStop(1, 'rgba(0,0,0,0.72)');
  x.fillStyle = sh; x.fillRect(0, 0, W, H);

  x.textAlign = 'center';
  x.fillStyle = 'rgba(255,255,255,0.85)';
  x.font = 'italic 900 70px system-ui, -apple-system, sans-serif';
  x.fillText('SALÃO DIGITAL', W / 2, 150);

  let y = 230;
  const r = 190, cx = W / 2, cy = y + r;
  x.beginPath(); x.arc(cx, cy, r + 16, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill();
  if (av) {
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.closePath(); x.clip();
    const s1 = Math.max((2 * r) / av.width, (2 * r) / av.height);
    x.drawImage(av, cx - (av.width * s1) / 2, cy - (av.height * s1) / 2, av.width * s1, av.height * s1);
    x.restore();
  } else {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = '#334155'; x.fill();
    x.fillStyle = '#fff'; x.font = '900 180px system-ui, -apple-system, sans-serif';
    x.fillText(String(barber.name || '?').trim().charAt(0).toUpperCase(), cx, cy + 64);
  }
  y = cy + r + 140;
  x.fillStyle = '#ffffff';
  x.font = '900 112px system-ui, -apple-system, sans-serif';
  x.fillText(String(barber.name || 'Profissional').trim().slice(0, 24), W / 2, y);
  x.fillStyle = 'rgba(255,255,255,0.85)';
  x.font = '800 64px system-ui, -apple-system, sans-serif';
  x.fillText('Agende seu próximo horário pelo app', W / 2, y + 100);
  y += 170;

  const q = 860;
  const qr = await loadImg(`https://api.qrserver.com/v1/create-qr-code/?size=${q}x${q}&margin=0&data=${encodeURIComponent(url)}`);
  const qx = (W - q) / 2, qy = y + 70;
  x.fillStyle = '#ffffff';
  x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 60; x.shadowOffsetY = 20;
  x.beginPath(); x.roundRect ? x.roundRect(qx - 70, qy - 70, q + 140, q + 140, 70) : x.rect(qx - 70, qy - 70, q + 140, q + 140); x.fill();
  x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
  x.drawImage(qr, qx, qy, q, q);
  y = qy + q + 200;

  x.fillStyle = '#ffffff';
  x.font = '900 78px system-ui, -apple-system, sans-serif';
  x.fillText('📷 Aponte a câmera do celular', W / 2, y);
  x.fillStyle = 'rgba(255,255,255,0.85)';
  x.font = '700 54px system-ui, -apple-system, sans-serif';
  x.fillText('Agende em segundos, ganhe moedas de desconto', W / 2, y + 100);
  x.fillText('e fique sabendo quando abrir horário ✂️', W / 2, y + 170);
  x.fillStyle = 'rgba(255,255,255,0.6)';
  x.font = '700 46px system-ui, -apple-system, sans-serif';
  x.fillText(url.replace(/^https?:\/\//, ''), W / 2, H - 90);

  const dataUrl = c.toDataURL('image/png');
  const nomeArq = `plaquinha-${slug}.png`;
  const text = `Agende comigo pelo app: ${url}`;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new window.File([blob], nomeArq, { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  showBuddySharePreview(dataUrl, text, nomeArq);
};

const gerarStoryAgenda = async (barber) => {
  const slug = barber.slug || generateSlug(barber.name || 'profissional', barber.id);
  const url = getPublicUrl(slug);
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const cor = PLAQ_COLORS[barber.menu_color] || PLAQ_COLORS.blue;
  x.fillStyle = cor; x.fillRect(0, 0, W, H);
  let av = null;
  if (barber.avatar_url) { try { av = await loadImg(barber.avatar_url); } catch (_) {} }
  if (av) {
    x.save(); x.globalAlpha = 0.3; x.filter = 'blur(30px)';
    const s0 = Math.max(W / av.width, H / av.height) * 1.25;
    x.drawImage(av, (W - av.width * s0) / 2, (H - av.height * s0) / 2, av.width * s0, av.height * s0);
    x.restore();
  }
  const sh = x.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(0,0,0,0.10)'); sh.addColorStop(0.55, 'rgba(0,0,0,0.40)'); sh.addColorStop(1, 'rgba(0,0,0,0.75)');
  x.fillStyle = sh; x.fillRect(0, 0, W, H);
  x.textAlign = 'center';

  const r = 130, cx = W / 2, cy = 330;
  x.beginPath(); x.arc(cx, cy, r + 12, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill();
  if (av) {
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.closePath(); x.clip();
    const s1 = Math.max((2 * r) / av.width, (2 * r) / av.height);
    x.drawImage(av, cx - (av.width * s1) / 2, cy - (av.height * s1) / 2, av.width * s1, av.height * s1);
    x.restore();
  } else {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = '#334155'; x.fill();
    x.fillStyle = '#fff'; x.font = '900 120px system-ui, -apple-system, sans-serif';
    x.fillText(String(barber.name || '?').trim().charAt(0).toUpperCase(), cx, cy + 42);
  }
  x.fillStyle = '#fff';
  x.font = '800 54px system-ui, -apple-system, sans-serif';
  x.fillText(String(barber.name || 'Profissional').trim().slice(0, 26), W / 2, 560);


  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const hoje = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const agora = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const slots = barber.available_slots || {};
  const dias = Object.keys(slots).filter(d => d >= hoje && (slots[d] || []).length).sort();
  let titulo = '', horas = [], ultimos = false;
  for (const d of dias) {
    const livres = (slots[d] || []).filter(t => d > hoje || t > agora).sort();
    if (livres.length) {
      const amanha = new Date(now); amanha.setDate(amanha.getDate() + 1);
      const amanhaStr = `${amanha.getFullYear()}-${pad(amanha.getMonth() + 1)}-${pad(amanha.getDate())}`;
      titulo = d === hoje ? 'Horários livres hoje' : d === amanhaStr ? 'Horários livres amanhã' : `Horários livres ${d.split('-').reverse().slice(0, 2).join('/')}`;
      horas = livres.slice(0, 6);
      ultimos = d === hoje && livres.length <= 4;
      if (ultimos) titulo = livres.length === 1 ? '🔥 Último horário de hoje!' : '🔥 Últimos horários de hoje!';
      break;
    }
  }
  const fitLine = (txt, yy, max) => {
    let size = max;
    x.font = `900 ${size}px system-ui, -apple-system, sans-serif`;
    while (x.measureText(txt).width > W - 140 && size > 60) { size -= 6; x.font = `900 ${size}px system-ui, -apple-system, sans-serif`; }
    x.fillText(txt, W / 2, yy);
  };
  if (ultimos) {
    fitLine('ÚLTIMAS', 780, 150);
    fitLine('VAGAS 🔥', 930, 150);
  } else {
    fitLine('AGENDA', 780, 150);
    fitLine('ABERTA ✂️', 930, 150);
  }
  let y = 1060;
  if (horas.length) {
    x.fillStyle = ultimos ? '#fde68a' : 'rgba(255,255,255,0.9)';
    x.font = '800 52px system-ui, -apple-system, sans-serif';
    x.fillText(titulo, W / 2, y);
    y += 50;
    const cols = Math.min(3, horas.length), bw = 280, bh = 120, gap = 30;
    horas.forEach((h, i) => {
      const row = Math.floor(i / 3), col = i % 3;
      const n = Math.min(3, horas.length - row * 3);
      const startX = (W - (n * bw + (n - 1) * gap)) / 2;
      const bx = startX + col * (bw + gap), by = y + row * (bh + gap);
      x.fillStyle = ultimos ? '#fef3c7' : '#ffffff';
      x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 36) : x.rect(bx, by, bw, bh); x.fill();
      x.fillStyle = ultimos ? '#c2410c' : cor; x.font = '900 68px system-ui, -apple-system, sans-serif';
      x.fillText(h.slice(0, 5), bx + bw / 2, by + 84);
    });
    y += Math.ceil(horas.length / 3) * (bh + gap) + 40;
    void cols;
  } else {
    x.fillStyle = 'rgba(255,255,255,0.9)';
    x.font = '800 56px system-ui, -apple-system, sans-serif';
    x.fillText('Garanta seu horário', W / 2, y + 20);
    y += 100;
  }

  x.fillStyle = 'rgba(255,255,255,0.85)';
  x.font = '800 42px system-ui, -apple-system, sans-serif';
  x.fillText('via @salaodigital.app', W / 2, H - 250);
  x.fillStyle = '#ffffff';
  x.font = '900 52px system-ui, -apple-system, sans-serif';
  x.fillText('Agende pelo link 👇', W / 2, H - 160);
  x.fillStyle = 'rgba(255,255,255,0.75)';
  x.font = '700 40px system-ui, -apple-system, sans-serif';
  x.fillText(url.replace(/^https?:\/\//, ''), W / 2, H - 95);

  const dataUrl = c.toDataURL('image/png');
  const nomeArq = `story-agenda-${slug}.png`;
  const text = ultimos ? `🔥 Últimos horários de hoje! Agende comigo: ${url} · @salaodigital.app` : `Agenda aberta! Agende comigo: ${url} · @salaodigital.app`;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new window.File([blob], nomeArq, { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  showBuddySharePreview(dataUrl, text, nomeArq);
};

const PlaquinhaButton = ({ barber }) => {
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState(false);
  const gerar = async (tipo) => {
    setBusy(tipo);
    try { tipo === 'story' ? await gerarStoryAgenda(barber) : await gerarPlaquinha(barber); }
    catch (e) { alert('Não foi possível gerar a imagem agora. Tente de novo.'); }
    setBusy('');
  };
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:scale-[0.98] transition-all">
        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 text-white"><span className="text-lg">🪧</span></div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-slate-900 text-sm">Divulgar meu link</p>
          <p className="text-[10px] font-bold text-slate-500">Plaquinha para o espelho ou imagem para os stories</p>
        </div>
        <ChevronRight size={16} className={`text-slate-400 flex-shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}/>
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-2 px-3 pb-3">
          <button onClick={() => gerar('plaq')} disabled={!!busy} className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-left active:scale-95 disabled:opacity-60">
            <p className="text-xl">{busy === 'plaq' ? '⏳' : '🖨️'}</p>
            <p className="text-xs font-black text-blue-800 mt-1">Plaquinha com QR</p>
            <p className="text-[9px] font-bold text-blue-600">Imprima e cole no espelho</p>
          </button>
          <button onClick={() => gerar('story')} disabled={!!busy} className="p-3 rounded-xl bg-pink-50 border border-pink-100 text-left active:scale-95 disabled:opacity-60">
            <p className="text-xl">{busy === 'story' ? '⏳' : '📱'}</p>
            <p className="text-xs font-black text-pink-700 mt-1">Story "Agenda aberta"</p>
            <p className="text-[9px] font-bold text-pink-600">Com seus próximos horários livres</p>
          </button>
          <p className="col-span-2 text-[10px] font-bold text-slate-500 text-center pt-1">No story, marque <a href="https://instagram.com/salaodigital.app" target="_blank" rel="noopener noreferrer" className="text-pink-600 font-black">@salaodigital.app</a> 💈</p>
        </div>
      )}
    </div>
  );
};

const shareBuddyImage = async (svgEl, name, gender = 'm') => {
  const fem = gender === 'f';
  if (!svgEl) throw new Error('sem desenho');
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#2563eb'); g.addColorStop(1, '#db2777');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 137) % W, (i * 241) % H, 6 + (i % 5) * 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = '900 72px system-ui, -apple-system, sans-serif';
  ctx.fillText(fem ? 'Tô arrasando! E você? ✨' : 'Tô na régua! E o seu? ✨', W / 2, 190);
  ctx.font = '700 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(name ? `${name.split(' ')[0]} acabou de agendar` : 'Acabei de agendar', W / 2, 260);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(W / 2, 680, 330, 0, Math.PI * 2); ctx.fill();
  const img = await buddySvgToImage(svgEl);
  ctx.drawImage(img, W / 2 - 230, 360, 460, 644);
  ctx.fillStyle = '#fff';
  ctx.font = '900 64px system-ui, -apple-system, sans-serif';
  ctx.fillText('✂️ Salão Digital', W / 2, 1150);
  ctx.font = '700 40px system-ui, -apple-system, sans-serif';
  ctx.fillText('salaodigital.app.br', W / 2, 1220);
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('📸 @salaodigital.app', W / 2, 1290);
  const text = fem
    ? 'Minha bonequinha tá arrasando, e a sua? ✨ Baixa o Salão Digital e monta a sua: https://salaodigital.app.br · @salaodigital.app'
    : 'Meu bonequinho tá na régua, e o seu? ✨ Baixa o Salão Digital e monta o seu: https://salaodigital.app.br · @salaodigital.app';
  const dataUrl = canvas.toDataURL('image/png');
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new window.File([blob], 'meu-bonequinho-salao-digital.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  showBuddySharePreview(dataUrl, text);
};

const ClientBuddy = ({ user, apps, celebrate = false, onBook, bottomOffset = 96 }) => {
  const [prefs, setPrefs] = useState(() => loadBuddyPrefs(user));
  const [x, setX] = useState(() => Math.max(10, (typeof window !== 'undefined' ? window.innerWidth : 360) / 2 - 36));
  const [dir, setDir] = useState(1);
  const [walking, setWalking] = useState(true);
  const [drag, setDrag] = useState(null);
  const [perch, setPerch] = useState(null);
  const [perchPos, setPerchPos] = useState(null);
  const [hopping, setHopping] = useState(false);
  const [edgeWalk, setEdgeWalk] = useState(false);
  const perchRef = useRef(null);
  const perchPosRef = useRef(null);
  const edgeRef = useRef({ walking: false, dir: 1 });
  const hop = () => { setHopping(true); setTimeout(() => setHopping(false), 650); };
  const leavePerch = () => {
    const pp = perchPosRef.current;
    if (pp) { const nx = Math.min(Math.max(8, pp.left), window.innerWidth - 90); xRef.current = nx; setX(nx); }
    perchPosRef.current = null;
    perchRef.current = null; setPerch(null); setPerchPos(null); setEdgeWalk(false); edgeRef.current.walking = false;
  };
  const BUDDY_W = 66, BUDDY_H = 92;
  const [dy, setDy] = useState(0);
  const [bubble, setBubble] = useState(null);
  const [showSheet, setShowSheet] = useState(false);
  const [clap, setClap] = useState(false);
  const xRef = useRef(x);
  const shareRef = useRef(null);
  const [sharing, setSharing] = useState(false);
  const doShare = async () => {
    setSharing(true);
    try {
      await shareBuddyImage(shareRef.current?.querySelector('svg'), user?.name, prefs.gender);
      if (!prefs.salaoUnlocked) { save({ salaoUnlocked: true, outfit: 'salao' }); setTimeout(() => alert('🎉 Você liberou a roupa exclusiva do Salão Digital! Seu bonequinho já está usando.'), 400); }
    }
    catch (e) { alert('Não foi possível gerar a imagem agora. (' + ((e && e.message) || 'erro') + ')'); }
    setSharing(false);
  };
  const dirRef = useRef(dir);
  const walkRef = useRef(true);
  const days = buddyDaysSinceCare(apps);
  const level = buddyLevel(days);

  const save = (next) => {
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    try { localStorage.setItem(`buddy_${user?.id || 'guest'}`, JSON.stringify(merged)); } catch (_) {}
    if (user?.id && !user?.isGuest) {
      const { hidden, ...look } = merged;
      supabase.from('profiles').update({ buddy: look }).eq('id', user.id).then(() => {}, () => {});
    }
  };

  useEffect(() => { xRef.current = x; }, [x]);
  useEffect(() => { dirRef.current = dir; }, [dir]);
  useEffect(() => { walkRef.current = walking && !drag && !clap && !perchRef.current; }, [walking, drag, clap, perch]);

  const findPerch = () => {
    const vh = window.innerHeight, vw = window.innerWidth;
    const els = Array.from(document.querySelectorAll('.rounded-2xl, .rounded-3xl, input, textarea, button.rounded-xl'))
      .filter(el => {
        if (el.closest('[data-buddy]') || el.closest('nav') || el.closest('header')) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 120 && r.height >= 36 && r.top > 130 && r.top < vh - 180 && r.left >= 0 && r.right <= vw + 1;
      });
    if (!els.length) return null;
    const el = els[Math.floor(Math.random() * els.length)];
    const r = el.getBoundingClientRect();
    const side = Math.random();
    const offset = side < 0.35 ? 6 : side > 0.65 ? r.width - BUDDY_W - 6 : Math.random() * (r.width - BUDDY_W);
    return { el, offset: Math.max(0, offset) };
  };

  useEffect(() => {
    if (prefs.hidden || clap) return;
    const iv = setInterval(() => {
      if (drag) return;
      const r = Math.random();
      if (perchRef.current) {
        if (r < 0.35) {
          edgeRef.current = { walking: !edgeRef.current.walking, dir: Math.random() < 0.5 ? -1 : 1 };
          setEdgeWalk(edgeRef.current.walking);
        } else if (r < 0.65) {
          const p = findPerch();
          if (p && p.el !== perchRef.current.el) { hop(); edgeRef.current.walking = false; setEdgeWalk(false); perchRef.current = p; setPerch(p); }
        } else if (r < 0.85) {
          hop(); leavePerch();
        }
        return;
      }
      if (r < 0.6) {
        const p = findPerch();
        if (p) { hop(); perchRef.current = p; setPerch(p); }
      }
    }, 5000);
    return () => clearInterval(iv);
  }, [prefs.hidden, clap, drag]);

  useEffect(() => {
    if (!perch) return;
    let raf, last = performance.now();
    const follow = (now) => {
      const dt = Math.min(0.05, ((now || performance.now()) - last) / 1000);
      last = now || performance.now();
      const r = perch.el.getBoundingClientRect();
      if (edgeRef.current.walking && !drag) {
        const maxOff = Math.max(0, r.width - BUDDY_W);
        let o = perch.offset + edgeRef.current.dir * 26 * dt;
        if (o <= 0) { o = 0; edgeRef.current.dir = 1; setDir(1); }
        if (o >= maxOff) { o = maxOff; edgeRef.current.dir = -1; setDir(-1); }
        perch.offset = o;
      }
      const vh = window.innerHeight;
      if (!document.body.contains(perch.el) || r.top < 70 || r.top > vh - 120) {
        hop(); leavePerch();
        return;
      }
      const sitting = !edgeRef.current.walking;
      const np = { left: r.left + perch.offset, top: r.top - BUDDY_H + (sitting ? 18 : 4) };
      perchPosRef.current = np;
      setPerchPos(np);
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [perch]);

  useEffect(() => { if (clap && perchRef.current) { perchRef.current = null; setPerch(null); setPerchPos(null); } }, [clap]);

  useEffect(() => {
    if (prefs.hidden) return;
    let raf, last = performance.now();
    const speed = level >= 3 ? 18 : 34;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (walkRef.current) {
        const maxX = window.innerWidth - 90;
        let nx = xRef.current + dirRef.current * speed * dt;
        if (nx > maxX) { nx = maxX; setDir(-1); }
        if (nx < 8) { nx = 8; setDir(1); }
        xRef.current = nx;
        setX(nx);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const pause = setInterval(() => {
      setWalking(w => !w ? true : Math.random() > 0.35);
      if (Math.random() > 0.7) setDir(d => -d);
    }, 3500);
    return () => { cancelAnimationFrame(raf); clearInterval(pause); };
  }, [prefs.hidden, level]);

  useEffect(() => {
    if (prefs.hidden) return;
    const t1 = setTimeout(() => setBubble(buddyMoodText(level)), 1500);
    const t2 = setTimeout(() => setBubble(null), 6000);
    const iv = setInterval(() => {
      setBubble(buddyMoodText(level));
      setTimeout(() => setBubble(null), 4500);
    }, 45000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearInterval(iv); };
  }, [level, prefs.hidden]);

  useEffect(() => {
    if (!celebrate) return;
    if (prefs.hidden) save({ hidden: false });
    setClap(true);
    setBubble('Eba! Vou ficar limpinho! 👏✨');
    const t = setTimeout(() => { setClap(false); setBubble(null); }, 5000);
    return () => clearTimeout(t);
  }, [celebrate]);

  const onDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    let startDy = 0;
    if (perchRef.current && perchPos) { startDy = perchPos.top - (window.innerHeight - bottomOffset - BUDDY_H); leavePerch(); setDy(startDy); }
    setDrag({ sx: e.clientX, sy: e.clientY, ox: xRef.current, oy: startDy, moved: false });
  };
  const onMove = (e) => {
    if (!drag) return;
    const mx = e.clientX - drag.sx, my = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(mx, my) < 6) return;
    if (!drag.moved) setDrag(d => ({ ...d, moved: true }));
    const nx = drag.ox + mx;
    xRef.current = nx;
    setX(nx);
    setDy((drag.oy || 0) + my);
  };
  const onUp = () => {
    if (!drag) return;
    const wasMoved = drag.moved;
    setDrag(null);
    setDy(0);
    if (!wasMoved) { setShowSheet(true); return; }
    const w = window.innerWidth;
    if (xRef.current < -30 || xRef.current > w - 40) { save({ hidden: true }); return; }
    const clamped = Math.min(Math.max(8, xRef.current), w - 90);
    xRef.current = clamped;
    setX(clamped);
  };

  const pct = Math.round(Math.min(1, days / BUDDY_DAYS_DIRTY) * 100);

  return (
    <>
      <style>{BUDDY_CSS}</style>
      {prefs.hidden ? (
        <button onClick={() => save({ hidden: false })} title="Mostrar meu bonequinho"
          className="fixed right-0 z-[60] bg-white border border-slate-200 border-r-0 rounded-l-2xl shadow-lg pl-2 pr-1 py-1 active:scale-95 transition-all"
          style={{ bottom: bottomOffset + 10 }}>
          <BuddyFigure {...prefs} level={level} size={26}/>
        </button>
      ) : (
        <div data-buddy className="fixed z-[60] select-none touch-none"
          style={perchPos
            ? { left: perchPos.left, top: perchPos.top, transition: hopping ? 'left .6s ease-out, top .6s cubic-bezier(.3,-0.6,.6,1)' : 'none' }
            : { left: x, top: window.innerHeight - bottomOffset - BUDDY_H + dy, transition: drag ? 'none' : hopping ? 'left .6s ease-out, top .6s cubic-bezier(.3,-0.6,.6,1)' : 'top .2s' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {bubble && (
            <div className="buddy-pop absolute bottom-full mb-1 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white border-2 rounded-2xl px-3 py-1.5 text-[11px] font-black shadow-lg"
              style={{ borderColor: clap ? '#16a34a' : BUDDY_MOOD[level].c, color: clap ? '#16a34a' : BUDDY_MOOD[level].c }}>
              {bubble}
            </div>
          )}
          {clap && <div className="absolute -top-6 left-0 right-0 text-center text-lg buddy-jump">🎉</div>}
          <div className={clap || hopping ? 'buddy-jump' : (walking && !drag && !perchPos) || edgeWalk ? 'buddy-bob' : ''} style={{ transform: `scaleX(${dir})` }}>
            <BuddyFigure {...prefs} level={clap ? 0 : level} size={66} walking={((walking && !perchPos) || edgeWalk) && !drag && !clap && !hopping} clapping={clap} sitting={!!perchPos && !edgeWalk && !clap && !hopping}/>
          </div>
        </div>
      )}

      {showSheet && (
        <div className="fixed inset-0 z-[700] flex items-end justify-center" onClick={() => setShowSheet(false)}>
          <div className="absolute inset-0 bg-black/40"/>
          <div className="relative bg-white w-full max-w-md rounded-t-3xl p-5 pb-8 space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto"/>
            <div className="flex items-center gap-4">
              <div className="bg-slate-50 rounded-2xl p-2 flex-shrink-0"><BuddyFigure {...prefs} level={level} size={64}/></div>
              <div className="flex-1 min-w-0">
                <p className="text-lg font-black text-slate-900">Seu bonequinho</p>
                <p className="text-xs font-black" style={{ color: BUDDY_MOOD[level].c }}>{buddyMoodText(level)}</p>
                <div className="mt-2 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${100 - pct}%`, background: BUDDY_MOOD[level].c }}/>
                </div>
                <p className="text-[10px] text-slate-500 font-bold mt-1">
                  {days >= BUDDY_DAYS_DIRTY ? 'Faz 13 dias ou mais sem cuidado' : `Último cuidado há ${days} ${days === 1 ? 'dia' : 'dias'}`}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Personagem</p>
              <div className="grid grid-cols-2 gap-2">
                {[['m', 'Homem'], ['f', 'Mulher']].map(([v, l]) => (
                  <button key={v} onClick={() => save({ gender: v, shoe: v === 'f' ? 'sapatilha' : 'sapato' })}
                    className={`py-2.5 rounded-xl text-sm font-black border-2 ${prefs.gender === v ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>{l}</button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Cor de pele</p>
              <div className="flex gap-3">
                {BUDDY_SKINS.map(c => (
                  <button key={c} onClick={() => save({ skin: c })} aria-label="Cor de pele"
                    className={`w-10 h-10 rounded-full border-4 ${prefs.skin === c ? 'border-blue-600 scale-110' : 'border-white shadow'} transition-all`} style={{ background: c }}/>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Roupa</p>
              <div className="grid grid-cols-2 gap-2">
                {[['normal', '👕 Normal'], ['anonovo', '🥂 Ano Novo']].map(([v, l]) => (
                  <button key={v} onClick={() => save({ outfit: v })}
                    className={`py-2.5 rounded-xl text-sm font-black border-2 ${prefs.outfit === v ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>{l}</button>
                ))}
                <button onClick={() => prefs.salaoUnlocked ? save({ outfit: 'salao' }) : alert('Compartilhe seu bonequinho uma vez para liberar a roupa exclusiva do Salão Digital! 💈')}
                  className={`col-span-2 py-2.5 rounded-xl text-sm font-black border-2 ${prefs.outfit === 'salao' ? 'border-blue-600 bg-blue-50 text-blue-700' : prefs.salaoUnlocked ? 'border-slate-200 text-slate-600' : 'border-dashed border-slate-300 text-slate-400'}`}>
                  {prefs.salaoUnlocked ? '💈 Salão Digital (exclusiva)' : '🔒 Salão Digital · compartilhe para liberar'}
                </button>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Sapato</p>
              <div className="grid grid-cols-2 gap-2">
                {(prefs.gender === 'f' ? [['sapatilha', '🩰 Sapatilha'], ['salto', '👠 Salto']] : [['sapato', '👞 Sapato'], ['sandalia', '🩴 Sandália']]).map(([v, l]) => {
                  const atual = prefs.shoe || (prefs.gender === 'f' ? 'sapatilha' : 'sapato');
                  return (
                    <button key={v} onClick={() => save({ shoe: v })}
                      className={`py-2.5 rounded-xl text-sm font-black border-2 ${atual === v ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>{l}</button>
                  );
                })}
              </div>
            </div>

            <div ref={shareRef} style={{ position: 'absolute', left: -9999, top: 0 }} aria-hidden="true"><BuddyFigure {...prefs} level={0} size={200} clapping/></div>
            <button onClick={doShare} disabled={sharing}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-pink-600 text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              {sharing ? <Loader2 size={16} className="animate-spin"/> : <Share2 size={16}/>} Compartilhar meu bonequinho
            </button>
            {!prefs.salaoUnlocked && <p className="text-[11px] text-blue-600 font-black text-center -mt-1">💈 Compartilhe e libere a roupa exclusiva do Salão Digital</p>}
            <p className="text-[11px] text-slate-500 font-bold text-center">Ele só fica limpinho quando você agenda um horário. Arraste para o lado para esconder.</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { setShowSheet(false); save({ hidden: true }); }} className="py-3 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm">Esconder</button>
              <button onClick={() => { setShowSheet(false); onBook && onBook(); }} className="py-3 rounded-2xl bg-blue-600 text-white font-black text-sm">✂️ Agendar agora</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const ReviewStars = ({ value, onChange, size = 28 }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map(n => (
      <button key={n} type="button" onClick={() => onChange && onChange(n)}
        className="active:scale-90 transition-all" style={{ fontSize: size, lineHeight: 1, color: n <= value ? '#f59e0b' : '#cbd5e1' }}>★</button>
    ))}
  </div>
);

const ReviewBox = ({ app, user, barberName, onDone }) => {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!stars) { alert('Escolha de 1 a 5 estrelas.'); return; }
    setBusy(true);
    const { error } = await supabase.from('reviews').insert({
      appointment_id: app.id, barber_id: app.barber_id, client_id: user.id,
      client_name: (user.name || 'Cliente').split(' ')[0], stars, comment: comment.trim().slice(0, 200) || null,
    });
    setBusy(false);
    if (error && !String(error.message || '').includes('duplicate')) { alert('Não foi possível enviar agora. Tente de novo.'); return; }
    onDone && onDone(app.id, stars);
  };
  return (
    <div className="mt-3 bg-amber-50 border border-amber-100 rounded-2xl p-3">
      <p className="text-[11px] font-black text-amber-800 mb-2">Como foi com {barberName || 'o profissional'}?</p>
      <ReviewStars value={stars} onChange={setStars}/>
      <textarea value={comment} onChange={e => setComment(e.target.value)} maxLength={200} rows={2} placeholder="Conte como foi (opcional)"
        className="w-full mt-2 px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm text-slate-900 outline-none resize-none"/>
      <button onClick={send} disabled={busy || !stars}
        className="w-full mt-2 py-2.5 bg-amber-500 text-white rounded-xl text-xs font-black active:scale-95 transition-all disabled:opacity-50">{busy ? 'Enviando...' : 'Enviar avaliação'}</button>
    </div>
  );
};

const PublicReviews = ({ barberId }) => {
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!barberId) return;
    supabase.from('reviews').select('id, client_name, stars, comment, created_at').eq('barber_id', barberId)
      .order('created_at', { ascending: false }).limit(20).then(({ data }) => setList(data || []));
  }, [barberId]);
  if (!list || !list.length) return null;
  const avg = list.reduce((a, r) => a + r.stars, 0) / list.length;
  const withText = list.filter(r => r.comment).slice(0, 5);
  return (
    <div className="mt-8">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">⭐ Avaliações dos clientes</p>
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
        <div className="flex items-center gap-3 mb-1">
          <p className="text-3xl font-black text-slate-900">{avg.toFixed(1)}</p>
          <div>
            <ReviewStars value={Math.round(avg)} size={16}/>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">{list.length} {list.length === 1 ? 'avaliação' : 'avaliações'}{list.length === 20 ? ' recentes' : ''}</p>
          </div>
        </div>
        {withText.map(r => (
          <div key={r.id} className="mt-3 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-slate-800">{r.client_name || 'Cliente'}</p>
              <span className="text-[11px] text-amber-500 font-black">{'★'.repeat(r.stars)}</span>
            </div>
            <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const clientKeyOf = (a) => a.client_id ? `id:${a.client_id}` : ((a.phone || '').replace(/\D/g, '') ? `ph:${(a.phone || '').replace(/\D/g, '')}` : `nm:${(a.client_name || a.client || '').trim().toLowerCase()}`);

const isBirthdayNear = (birthday, dateStr, before = 3, after = 7) => {
  if (!birthday || !dateStr) return false;
  const md = String(birthday).slice(-5);
  const [y] = dateStr.split('-').map(Number);
  const d = new Date(`${dateStr}T12:00:00`);
  for (const yy of [y - 1, y, y + 1]) {
    const b = new Date(`${yy}-${md}T12:00:00`);
    if (isNaN(b)) continue;
    const diff = Math.round((d - b) / 86400000);
    if (diff >= -before && diff <= after) return true;
  }
  return false;
};

const useClientAvatars = (ids) => {
  const [map, setMap] = useState({});
  const key = [...new Set((ids || []).filter(Boolean).map(String))].sort().join(',');
  useEffect(() => {
    if (!key) return;
    supabase.from('profiles').select('id, avatar_url, birthday').in('id', key.split(',')).then(({ data }) => {
      const m = {}; (data || []).forEach(p => { m[String(p.id)] = p; }); setMap(m);
    });
  }, [key]);
  return map;
};

const ClientFace = ({ name, url, size = 40 }) => (
  url
    ? <img src={url} alt="" className="rounded-full object-cover flex-shrink-0 border-2 border-white shadow-sm" style={{ width: size, height: size }}/>
    : <div className="rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center flex-shrink-0 font-black text-blue-700" style={{ width: size, height: size, fontSize: size * 0.38 }}>
        {(name || '?').trim().charAt(0).toUpperCase()}
      </div>
);

const AgendaTimeline = ({ items, nowDateStr, nowTimeStr, avatars, noShowCounts, noShowLocal, onRemind, onCancel, onNoShow, dk, isDark }) => {
  const [open, setOpen] = useState(false);
  const fmtDay = (d) => {
    if (d === nowDateStr) return 'Hoje';
    const t = new Date(`${nowDateStr}T12:00:00`); t.setDate(t.getDate() + 1);
    if (d === localISO(t)) return 'Amanhã';
    return new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  };
  const valid = items.filter(a => a.date && a.time);
  const future = valid.filter(a => a.date > nowDateStr || (a.date === nowDateStr && a.time > nowTimeStr));
  const todayPast = valid.filter(a => a.date === nowDateStr && a.time <= nowTimeStr);
  const first5 = future.slice(0, 5);
  const shown = open ? [...todayPast, ...future] : first5;
  const extra = future.length - first5.length + todayPast.length;
  const groups = [];
  shown.forEach(a => {
    const g = groups[groups.length - 1];
    if (g && g.date === a.date) g.items.push(a); else groups.push({ date: a.date, items: [a] });
  });

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-black text-slate-900 text-base" style={dk}>Próximos atendimentos</h3>
        <span className="ml-auto bg-blue-100 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-full">{future.length}</span>
      </div>
      {!shown.length ? (
        <div className="py-8 text-center bg-white border border-slate-100 rounded-2xl">
          <p className="text-3xl mb-1">🗓️</p>
          <p className="text-slate-500 text-sm font-bold">Nenhum atendimento marcado.</p>
          <p className="text-slate-400 text-[11px]">Mande seu link para os clientes agendarem.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(g => (
            <div key={g.date}>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">{fmtDay(g.date)}</p>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
                {g.items.map((app, idx) => {
                  const nome = app.client_name || app.client || 'Cliente';
                  const past = app.date === nowDateStr && app.time <= nowTimeStr;
                  const [h, m] = app.time.split(':').map(Number);
                  const nowMin = Number(nowTimeStr.slice(0, 2)) * 60 + Number(nowTimeStr.slice(3, 5));
                  const soon = app.date === nowDateStr && !past && (h * 60 + m) - nowMin <= 120;
                  const av = app.client_id ? avatars[String(app.client_id)] : null;
                  const faltas = noShowCounts[clientKeyOf(app)] || 0;
                  const marcadoFalta = app.no_show || noShowLocal.has(app.id);
                  const aniver = av?.birthday && isBirthdayNear(av.birthday, app.date);
                  return (
                    <div key={app.id || idx} className={`flex items-center gap-3 p-3 ${past ? 'opacity-60' : ''}`}>
                      <div className={`w-14 text-center flex-shrink-0 rounded-xl py-1.5 ${soon ? 'bg-orange-100' : 'bg-slate-50'}`}>
                        <p className={`text-base font-black leading-none ${soon ? 'text-orange-600' : 'text-slate-900'}`} style={soon ? undefined : dk}>{app.time.slice(0, 5)}</p>
                        {soon && <p className="text-[8px] font-black text-orange-500 uppercase mt-0.5">em breve</p>}
                      </div>
                      <ClientFace name={nome} url={av?.avatar_url} size={38}/>
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-slate-900 text-sm truncate" style={dk}>{nome}</p>
                        <p className="text-[10px] text-slate-400 font-bold truncate">{app.service_name || app.service || 'Serviço'}{Number(app.price) > 0 ? ` · R$ ${Number(app.price).toFixed(0)}` : ''}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {app.isManual && <span className="text-[8px] font-black bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">MANUAL</span>}
                          {app.client_response === 'confirmado' && <span className="text-[8px] font-black bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">✅ CONFIRMOU</span>}
                          {faltas > 0 && <span className="text-[8px] font-black bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">{faltas} {faltas === 1 ? 'FALTA' : 'FALTAS'}</span>}
                          {aniver && <span className="text-[8px] font-black bg-pink-100 text-pink-600 px-1.5 py-0.5 rounded-full">🎂 ANIVERSÁRIO</span>}
                          {Number(app.birthday_pct) > 0 && <span className="text-[8px] font-black bg-pink-100 text-pink-600 px-1.5 py-0.5 rounded-full">−{app.birthday_pct}% ANIVERSÁRIO</span>}
                        </div>
                      </div>
                      {past ? (
                        !app.isManual && (marcadoFalta
                          ? <span className="text-[9px] font-black text-red-500 flex-shrink-0">Não veio</span>
                          : <button onClick={() => onNoShow(app)} className="flex-shrink-0 px-2.5 py-2 rounded-xl bg-slate-100 text-slate-600 text-[9px] font-black active:scale-95">Não veio</button>)
                      ) : (
                        <div className="flex gap-1.5 flex-shrink-0">
                          <button onClick={() => onRemind(app)} title="Lembrar no WhatsApp" className="w-9 h-9 rounded-xl bg-green-50 text-green-600 flex items-center justify-center active:scale-90"><Phone size={15}/></button>
                          <button onClick={() => onCancel(app)} title="Cancelar horário" className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center active:scale-90"><X size={15}/></button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      {extra > 0 && (
        <button onClick={() => setOpen(!open)} className="w-full mt-3 py-3 rounded-2xl bg-blue-50 text-blue-700 text-xs font-black flex items-center justify-center gap-1.5 active:scale-[0.98]">
          {open ? <><ChevronUp size={14}/> Mostrar só os próximos 5</> : <><ChevronDown size={14}/> Ver o resto ({extra})</>}
        </button>
      )}
      <p className="text-[9px] text-slate-400 mt-2 text-center font-bold">📞 lembra pelo WhatsApp · ✕ cancela e avisa o cliente · "Não veio" marca falta</p>
    </section>
  );
};

const FreeSlotsBanner = ({ me, isGuest, nowDateStr, nowTimeStr }) => {
  const [state, setState] = useState('idle');
  const [msg, setMsg] = useState('');
  const livres = ((me?.available_slots || {})[nowDateStr] || []).filter(t => t > nowTimeStr).sort();
  if (isGuest || !livres.length || !me?.is_visible) return null;
  const lista = livres.slice(0, 4).join(', ') + (livres.length > 4 ? '…' : '');
  const enviar = async () => {
    if (!window.confirm(`Avisar seus clientes que você tem ${livres.length} ${livres.length === 1 ? 'horário livre' : 'horários livres'} hoje?\n\nIsso usa 1 dos seus avisos da semana.`)) return;
    setState('sending');
    try {
      const { data, error } = await supabase.functions.invoke('send-push', { body: {
        mode: 'barber_broadcast', barber_id: me.id, barber_password: me.password || '',
        title: 'Horário livre hoje! ✂️',
        body: `Tenho ${livres.length === 1 ? 'um horário' : 'horários'} hoje: ${lista}. Agende pelo app antes que acabe!`.slice(0, 140),
      } });
      let j = data || {};
      if (error) { try { j = (await error.context?.json?.()) || {}; } catch (_) {} }
      if (error || j.error) throw new Error(j.error || error?.message);
      setState('done'); setMsg(`Aviso enviado! Chegou em ${Number(j.sent) || 0} ${Number(j.sent) === 1 ? 'celular' : 'celulares'}.`);
    } catch (e) { setState('idle'); alert('Não foi possível avisar: ' + e.message); }
  };
  return (
    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 shadow-lg text-white">
      <p className="font-black text-sm">🟢 Tem horário livre hoje?</p>
      <p className="text-[11px] font-bold text-white/90 mt-0.5">Você ainda tem {livres.length} {livres.length === 1 ? 'vaga' : 'vagas'}: {lista}</p>
      {state === 'done'
        ? <p className="mt-3 text-xs font-black bg-white/20 rounded-xl px-3 py-2">✓ {msg}</p>
        : <button onClick={enviar} disabled={state === 'sending'} className="mt-3 w-full py-2.5 bg-white text-emerald-700 rounded-xl text-xs font-black active:scale-95 disabled:opacity-60">
            {state === 'sending' ? 'Enviando…' : '📣 Avisar meus clientes agora'}
          </button>}
    </div>
  );
};

const ClientProfileView = ({ user, onPatchUser, onBack }) => {
  const [avatar, setAvatar] = useState(user?.avatar_url || '');
  const [birthday, setBirthday] = useState(user?.birthday || '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `cliente-${user.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('barber-photos').upload(fileName, await file.arrayBuffer(), { contentType: file.type || 'image/jpeg' });
      if (error) throw error;
      setAvatar(supabase.storage.from('barber-photos').getPublicUrl(fileName).data.publicUrl);
    } catch (err) { alert('Erro ao enviar foto: ' + (err?.message || 'tente de novo.')); }
    setBusy(false);
  };
  const save = async () => {
    setBusy(true);
    const patch = { avatar_url: avatar || null, birthday: birthday || null };
    const { error } = await supabase.from('profiles').update(patch).eq('id', user.id);
    setBusy(false);
    if (error) { alert('Não foi possível salvar: ' + error.message); return; }
    onPatchUser && onPatchUser(patch);
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-slate-500 font-bold text-sm flex items-center gap-1"><ArrowLeft size={16}/> Voltar</button>
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 text-center">
        <div className="relative w-24 h-24 mx-auto">
          <ClientFace name={user?.name} url={avatar} size={96}/>
          <label className="absolute -bottom-1 -right-1 w-9 h-9 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg cursor-pointer active:scale-90">
            {busy ? <Loader2 size={16} className="animate-spin"/> : <Camera size={16}/>}
            <input type="file" accept="image/*" className="hidden" onChange={upload}/>
          </label>
        </div>
        <p className="font-black text-slate-900 text-lg mt-3">{user?.name}</p>
        <p className="text-[11px] text-slate-400 font-bold">Foto opcional: ajuda o profissional a te reconhecer</p>
        {avatar && <button onClick={() => setAvatar('')} className="text-[10px] font-black text-red-500 mt-1">Remover foto</button>}
      </div>
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
        <p className="text-sm font-black text-slate-900">🎂 Seu aniversário</p>
        <p className="text-[11px] text-slate-500 font-bold mb-3">Avisamos uns dias antes e você pode ganhar desconto com seu profissional.</p>
        <input type="date" value={birthday} onChange={e => setBirthday(e.target.value)}
          className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900"/>
      </div>
      <button onClick={save} disabled={busy} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm active:scale-95 disabled:opacity-60">
        {saved ? '✓ Salvo!' : busy ? 'Salvando…' : 'Salvar'}
      </button>
    </div>
  );
};

const TrocarSenhaCard = ({ user, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [conf, setConf] = useState('');
  const [ver, setVer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const salvar = async () => {
    setMsg(null);
    if (nova.length < 4) { setMsg({ t: 'A nova senha precisa ter pelo menos 4 caracteres.', ok: false }); return; }
    if (nova !== conf) { setMsg({ t: 'A confirmação não bate com a nova senha.', ok: false }); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc('trocar_senha', { p_id: user.id, p_atual: atual, p_nova: nova });
    setBusy(false);
    if (error) { setMsg({ t: 'Não foi possível trocar agora. Tente de novo.', ok: false }); return; }
    if (data === 'senha_errada') { setMsg({ t: 'A senha atual está errada.', ok: false }); return; }
    if (data !== 'ok') { setMsg({ t: 'Não foi possível trocar agora. Tente de novo.', ok: false }); return; }
    try { const saved = JSON.parse(localStorage.getItem('salao_user_data') || 'null'); if (saved && saved.id === user.id) localStorage.setItem('salao_user_data', JSON.stringify({ ...saved, password: nova })); } catch (_) {}
    onChanged && onChanged(nova);
    setAtual(''); setNova(''); setConf('');
    setMsg({ t: '✓ Senha trocada! Use a nova senha no próximo login.', ok: true });
  };
  const inp = 'w-full bg-slate-50 p-3 rounded-xl border-2 border-slate-200 text-sm font-medium outline-none focus:border-blue-400';
  return (
    <section className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5">
        <span className="font-bold text-slate-900 flex items-center gap-2">🔒 Trocar senha</span>
        <ChevronRight size={16} className={`text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}/>
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-3">
          <input type={ver ? 'text' : 'password'} value={atual} onChange={e => setAtual(e.target.value)} placeholder="Senha atual" className={inp}/>
          <input type={ver ? 'text' : 'password'} value={nova} onChange={e => setNova(e.target.value)} placeholder="Nova senha" className={inp}/>
          <input type={ver ? 'text' : 'password'} value={conf} onChange={e => setConf(e.target.value)} placeholder="Repita a nova senha" className={inp}/>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500"><input type="checkbox" checked={ver} onChange={e => setVer(e.target.checked)}/> Mostrar senhas</label>
          {msg && <p className={`text-xs font-bold rounded-xl px-3 py-2 ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.t}</p>}
          <button onClick={salvar} disabled={busy || !atual || !nova || !conf} className="w-full py-3 bg-slate-900 text-white rounded-xl font-black text-sm active:scale-95 disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
        </div>
      )}
    </section>
  );
};

const WaitlistJoin = (
{ barber, user, defaultDate }) => {
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const [date, setDate] = useState(defaultDate || todayIso());
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  useEffect(() => { if (defaultDate) setDate(defaultDate); }, [defaultDate]);
  if (!barber || !user || user.isGuest) return null;
  const join = async () => {
    if (!date) return;
    setBusy(true);
    const { error } = await supabase.from('waitlist').upsert(
      { barber_id: barber.id, client_id: user.id, client_name: user.name || 'Cliente', date, notified_at: null },
      { onConflict: 'barber_id,client_id,date' }
    );
    setBusy(false);
    if (error) { alert('Não foi possível entrar na lista agora. Tente de novo.'); return; }
    setDone(date);
  };
  return (
    <div className="mt-5 bg-purple-50 border border-purple-100 rounded-2xl p-4">
      <p className="text-sm font-black text-purple-800">📋 Lista de espera</p>
      {done ? (
        <p className="text-xs font-bold text-purple-700 mt-1">Pronto! Se abrir um horário com {barber.name} em {done.split('-').reverse().join('/')}, você recebe um aviso na hora.</p>
      ) : (
        <>
          <p className="text-[11px] font-bold text-purple-700 mt-1 mb-3">Não achou horário no dia que queria? Entre na lista e avisamos se alguém desmarcar.</p>
          <div className="flex gap-2">
            <input type="date" value={date} min={todayIso()} onChange={e => setDate(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-purple-200 bg-white text-sm font-bold text-slate-900"/>
            <button onClick={join} disabled={busy || !date}
              className="px-4 py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black active:scale-95 transition-all disabled:opacity-50">{busy ? '...' : 'Me avise'}</button>
          </div>
        </>
      )}
    </div>
  );
};

const ClientApp = ({ user, barbers, onLogout, onBookingSubmit, appointments, onUpdateStatus, MASTER_SERVICES: MS, isDark, onToggleDark, onPatchUser }) => {
  const emptyBooking = { service: null, barber: null, price: null, date: null, time: null };
  const [view, setView] = useState('home'); // home | search | wallet | history | booking | success | profile | chats
  const [chatWith, setChatWith] = useState(null);
  const [unreadClientChats, reloadClientUnread] = useUnreadChats(user?.id, 'client', !!user?.isGuest);
  const [step, setStep] = useState(1);
  const [bookingData, setBookingData] = useState(emptyBooking);
  const [userCoords, setUserCoords] = useState(null);
  const [query, setQuery] = useState('');
  const [profileBarber, setProfileBarber] = useState(null);
  const [profileBack, setProfileBack] = useState('home');
  const [subs, setSubs] = useState([]);                       // assinaturas do cliente
  const [presence, setPresence] = useState({});
  const [reviewed, setReviewed] = useState({});
  const [reviewOpen, setReviewOpen] = useState(null);
  useEffect(() => {
    if (!user?.id || user?.isGuest) return;
    supabase.from('reviews').select('appointment_id, stars').eq('client_id', user.id).then(({ data }) => {
      const m = {}; (data || []).forEach(r => { m[r.appointment_id] = r.stars; }); setReviewed(m);
    });
  }, [user?.id]);
  const markReviewed = (id, stars) => { setReviewed(r => ({ ...r, [id]: stars })); setReviewOpen(null); };
  const [rescheduleInfo, setRescheduleInfo] = useState(null); // { ids, date, time } do horário que está sendo trocado

  // Texto branco no modo noite (nomes e títulos que ficavam escuros em cima do fundo escuro)
  const dk = isDark ? { color: '#ffffff' } : undefined;

  const handleDeleteAccount = async () => {
    if (!window.confirm("Deseja realmente excluir sua conta? Todos os seus dados serão apagados permanentemente.")) return;
    try { await supabase.from('appointments').delete().eq('client_id', user.id); await supabase.from('profiles').delete().eq('id', user.id); alert("Conta removida."); onLogout(); }
    catch (error) { alert("Erro ao excluir. Tente novamente."); }
  };

  const homeBanners = useBanners('home_gallery');
  const [useCoinsApp, setUseCoinsApp] = useState(false);
  const successBuddyRef = useRef(null);
  const [geoStatus, setGeoStatus] = useState('loading');
  const requestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) { setGeoStatus('unavailable'); return; }
    setGeoStatus('loading');
    const ok = pos => { setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGeoStatus('ok'); };
    navigator.geolocation.getCurrentPosition(ok, err => {
      console.warn('GPS:', err.message);
      navigator.geolocation.getCurrentPosition(ok, err2 => {
        setGeoStatus(err2.code === 1 ? 'denied' : 'error');
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }, []);
  useEffect(() => { requestLocation(); }, [requestLocation]);

  const LocationBanner = () => {
    if (geoStatus === 'ok') return null;
    if (geoStatus === 'loading') return (
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 text-xs font-bold text-blue-700"><Loader2 size={14} className="animate-spin" /> Buscando sua localização para mostrar quem está mais perto…</div>
    );
    return (
      <button onClick={requestLocation} className="w-full flex items-center gap-3 bg-blue-600 text-white rounded-2xl px-4 py-3 text-left active:scale-[0.98] transition-all shadow-md">
        <MapPin size={20} className="flex-shrink-0" />
        <span className="flex-1">
          <span className="block text-sm font-black">Ativar localização</span>
          <span className="block text-[11px] font-bold text-white/90">{geoStatus === 'denied' ? 'Permita a localização nas configurações do celular e toque aqui de novo' : 'Toque para ver a distância de cada profissional'}</span>
        </span>
        <ChevronRight size={18} />
      </button>
    );
  };

  useEffect(() => {
    if (user?.id && !user?.isGuest) setupPushNotifications(user.id);
  }, [user?.id]);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  // Saiu do fluxo de agendamento sem confirmar → o reagendamento é descartado e o horário antigo continua valendo
  useEffect(() => {
    if (view !== 'booking' && view !== 'profile') setRescheduleInfo(null);
  }, [view]);

  // ── Assinaturas: vincula as que o profissional cadastrou pelo telefone e carrega as do cliente ──
  const loadSubs = useCallback(async () => {
    if (!user?.id || user?.isGuest) return;
    try {
      try { await supabase.rpc('claim_my_subscriptions'); } catch (_) {} // se a função ainda não existe, segue sem ela
      const { data, error } = await supabase.from('subscriptions').select('*').eq('client_id', String(user.id)).order('created_at', { ascending: false });
      if (error) throw error;
      setSubs(data || []);
    } catch (e) {
      console.warn('Assinaturas indisponíveis:', e?.message || e); // tabelas ainda não criadas: a seção simplesmente não aparece
    }
  }, [user?.id, user?.isGuest]);

  useEffect(() => { if (view === 'home' || view === 'wallet') loadSubs(); }, [view, loadSubs]);

  const processedBarbers = useMemo(() => (barbers || []).filter(b => b.is_visible).map(b => {
    const dist = calculateDistance(userCoords?.lat, userCoords?.lng, b.latitude, b.longitude);
    const label = formatDistance(dist);
    return { ...b, distance: dist, distanceLabel: label ? `${label} de você` : null };
  }).sort((a, b) => { if (a.distance === null) return 1; if (b.distance === null) return -1; return a.distance - b.distance; }), [barbers, userCoords]);

  const featuredPros = useMemo(() => {
    const list = processedBarbers.filter(b => (b.my_services || []).length > 0 || b.avatar_url);
    return [...list].sort((a, b) => {
      const fa = a.featured_rank || 99, fb = b.featured_rank || 99;
      if (fa !== fb) return fa - fb;
      return getBarberRating(b) - getBarberRating(a);
    }).slice(0, 10);
  }, [processedBarbers]);

  const searchResults = useMemo(() => {
    const q = normText(query);
    if (!q) return [];
    return processedBarbers.filter(b => normText(b.name).includes(q));
  }, [query, processedBarbers]);

  // ── Moedas: 1 corte confirmado = 1 moeda + moedas extras das assinaturas ──
  const myApps = useMemo(
    () => (appointments || []).filter(a => String(a.client_id) === String(user?.id) && !isContinuationApp(a)),
    [appointments, user?.id]
  );
  const pendingCoins = myApps.filter(a => a.status === 'pending').length;

  const coinsByPro = useMemo(() => {
    const map = {};
    const ensure = (id) => {
      if (!map[id]) {
        const b = (barbers || []).find(x => String(x.id) === id);
        // coinValue 0 = o profissional ainda não definiu quanto vale a moeda
        map[id] = { id, barber: b || null, name: b?.name || 'Profissional', coins: 0, subCoins: 0, coinValue: Number(b?.coin_value) || 0 };
      }
      return map[id];
    };
    myApps.filter(a => a.status === 'confirmed').forEach(a => { ensure(String(a.barber_id)).coins += 1; });
    myApps.filter(a => Number(a.coins_used) > 0 && a.status !== 'rejected' && a.status !== 'cancelled').forEach(a => { ensure(String(a.barber_id)).coins -= Number(a.coins_used); });
    subs.forEach(s => {
      const c = Number(s.coins_earned) || 0;
      if (c > 0) { const e = ensure(String(s.barber_id)); e.coins += c; e.subCoins += c; }
    });
    let list = Object.values(map);
    if (FAKE_BONUS_COINS > 0 && list.length === 0) {
      list = [{ id: 'demo', barber: null, name: 'Profissional Demo', coins: FAKE_BONUS_COINS, subCoins: 0, coinValue: DEFAULT_COIN_VALUE }];
    }
    list.forEach(x => { x.coins = Math.max(0, x.coins); });
    return list.sort((a, b) => b.coins - a.coins);
  }, [myApps, barbers, subs]);

  const totalCoins = coinsByPro.reduce((s, p) => s + p.coins, 0);
  const totalCoinsValue = coinsByPro.reduce((s, p) => s + p.coins * p.coinValue, 0);
  const bestCoins = coinsByPro[0]?.coins || 0;
  const missingForCut = Math.max(0, COIN_COST_FREE_CUT - bestCoins);
  const activeSubs = subs.filter(s => s.status === 'ativa');
  const homeSub = activeSubs[0] || null;

  // Próximo horário: compara data E hora (antes um horário de hoje que já passou continuava aparecendo)
  const nextApp = useMemo(() => {
    const nowDt = new Date();
    return myApps
      .filter(a => (a.status === 'pending' || a.status === 'confirmed') && a.date && a.time && new Date(`${a.date}T${a.time}`) >= nowDt)
      .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))[0] || null;
  }, [myApps]);

  const LOW_AVAILABILITY_THRESHOLD = 3;
  const availableTimesToday = useMemo(() => {
    if (!bookingData.date || !bookingData.barber) return [];
    const daySlots = bookingData.barber?.available_slots?.[bookingData.date] || [];
    const now = new Date();
    const [y, m, d] = bookingData.date.split('-').map(Number);
    const isToday = y === now.getFullYear() && (m - 1) === now.getMonth() && d === now.getDate();
    return GLOBAL_TIME_SLOTS.filter(t => {
      if (!daySlots.includes(t)) return false;
      if (isToday) {
        const [th, tm] = t.split(':').map(Number);
        if (th < now.getHours() || (th === now.getHours() && tm <= now.getMinutes())) return false;
      }
      return true;
    });
  }, [bookingData.date, bookingData.barber]);

  // ── Ações ──
  const openProfile = (barber, from) => {
    setProfileBarber(barber);
    setProfileBack(from);
    setView('profile');
    window.scrollTo(0, 0);
  };
  const closeProfile = () => { setView(profileBack); };

  const startBooking = () => { setRescheduleInfo(null); setBookingData(emptyBooking); setStep(1); setView('booking'); };

  const handleRedeemFake = () => {
    alert('Em breve! Quando o profissional ativar as moedas, você poderá trocar por cortes 💈');
  };

  // Devolve o id do atendimento + os das linhas "(continuação)" dele (serviços que ocupam mais de um horário)
  const getMyBlockIds = (app) => {
    const ids = [app.id];
    if (!app.time) return ids;
    const step30 = GLOBAL_TIME_SLOTS.length > 1 ? (clientTimeToMin(GLOBAL_TIME_SLOTS[1]) - clientTimeToMin(GLOBAL_TIME_SLOTS[0])) || 30 : 30;
    const conts = (appointments || []).filter(c =>
      isContinuationApp(c) && c.time && c.date === app.date &&
      String(c.barber_id) === String(app.barber_id) &&
      (String(c.client_id) === String(app.client_id) || (c.client_name && c.client_name === app.client_name))
    );
    const used = new Set();
    let last = app.time;
    while (true) {
      const next = conts.find(c => !used.has(c.id) && clientTimeToMin(c.time) - clientTimeToMin(last) === step30);
      if (!next) break;
      used.add(next.id);
      ids.push(next.id);
      last = next.time;
    }
    return ids;
  };

  // Reagendar: o horário antigo SÓ é cancelado depois que o novo for confirmado
  const startReschedule = (app, professional) => {
    if (!professional) { alert('Este profissional não está disponível no momento.'); return; }
    if (!window.confirm('Reagendar? Seu horário atual só será cancelado quando você confirmar o novo.')) return;
    const serviceObj = MS.find(s => s.name === app.service_name) || { id: `custom-${app.id}`, name: app.service_name || 'Serviço', duration: '' };
    setRescheduleInfo({ ids: getMyBlockIds(app), date: app.date, time: app.time });
    setBookingData({ service: serviceObj, barber: professional, price: app.price, date: null, time: null });
    setView('booking'); setStep(3);
  };

  const handleFinish = async () => {
    try {
      if (user?.isGuest) { alert("Para realizar um agendamento real, por favor crie sua conta!"); onLogout(); return; }
      if (!bookingData.date || !bookingData.time) { alert("Por favor, selecione o dia e o horário antes de confirmar."); return; }
      const coinsHere = coinsByPro.find(p => String(p.id) === String(bookingData.barber?.id))?.coins || 0;
      const pay = useCoinsApp ? coinDiscountFor(coinsHere, bookingData.barber?.coin_value, bookingData.price) : { coinsUsed: 0, discount: 0 };
      const payload = { date: bookingData.date, time: bookingData.time, barber_id: bookingData.barber?.id, client_id: user?.id, client_name: user?.name || "Cliente", phone: user?.phone || "Sem telefone", service_name: bookingData.service?.name || "Serviço", price: Number(bookingData.price) || 0, status: 'pending', payment_method: 'local', coins_used: pay.coinsUsed, coin_discount: pay.discount, birthday_pct: (user?.birthday && isBirthdayNear(user.birthday, bookingData.date) ? Number(bookingData.barber?.birthday_discount ?? 10) || 0 : 0) };
      if (!payload.barber_id) { alert("Erro: profissional não encontrado."); return; }
      if (payload.status === 'pending') payload.status = await getAutoStatus(bookingData.barber, user?.id, user?.phone);
      const { error } = await supabase.from('appointments').insert([payload]);
      if (error) throw error;
      // Novo horário salvo → agora sim cancela o antigo (se era um reagendamento)
      if (rescheduleInfo?.ids?.length && typeof onUpdateStatus === 'function') {
        for (const id of rescheduleInfo.ids) {
          try { await onUpdateStatus(id, 'rejected'); } catch (e) { console.error('Erro ao cancelar horário antigo:', e); }
        }
      }
      setRescheduleInfo(null);
      setUseCoinsApp(false);
      setView('success');
    } catch (error) { alert("Falha ao agendar: " + error.message); }
  };

  // ───────────── PERFIL DO PROFISSIONAL (a página do link, dentro do app) ─────────────
  if (chatWith) return <ChatWindow role="client" barberId={chatWith.id} clientId={user.id} barberName={chatWith.name} clientName={user?.name} otherAvatar={chatWith.avatar_url} isGuest={!!user?.isGuest} onClose={() => { setChatWith(null); reloadClientUnread(); }}/>;
  if (view === 'profile' && profileBarber) {
    return (
      <div className="relative">
        <button onClick={closeProfile}
          className="fixed left-4 z-[500] flex items-center gap-1.5 pl-2.5 pr-4 py-2.5 bg-white text-slate-900 rounded-full shadow-xl border border-slate-100 font-black text-xs active:scale-95 transition-all"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
          <ArrowLeft size={16} /> Voltar
        </button>
        <PublicBarberPage key={profileBarber.id} barber={profileBarber} embedded clientUser={user} />
        {!user?.isGuest && <ClientBuddy user={user} apps={myApps} onBook={startBooking} bottomOffset={130}/>}
      </div>
    );
  }

  // ───────────── SUCESSO ─────────────
  if (view === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-green-200 animate-bounce"><CheckCircle size={48} className="text-white" /></div>
        <h2 className="text-3xl font-black text-slate-900 mb-2">Agendamento enviado! 🎉</h2>
        <p className="text-slate-500 text-sm mb-6">{bookingData.barber?.name || 'O profissional'} vai confirmar em breve.</p>
        <div className="w-full max-w-xs bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4 flex items-center gap-3 text-left">
          <span className="text-3xl">🪙</span>
          <p className="text-xs font-bold text-amber-700">Quando o corte for confirmado, você ganha 1 moeda!</p>
        </div>
        <div className="w-full max-w-xs bg-gradient-to-br from-blue-600 to-pink-600 rounded-3xl p-4 mb-6 text-white flex items-center gap-3 text-left">
          <div ref={successBuddyRef} className="bg-white/95 rounded-2xl p-1 flex-shrink-0 buddy-jump"><BuddyFigure {...loadBuddyPrefs(user)} level={0} size={44} clapping/></div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black">Seu bonequinho tá no estilo! ✨</p>
            <button onClick={async () => { try { await shareBuddyImage(successBuddyRef.current?.querySelector('svg'), user?.name, loadBuddyPrefs(user).gender); } catch (e) { alert('Não foi possível gerar a imagem agora. (' + ((e && e.message) || 'erro') + ')'); } }}
              className="mt-2 px-3 py-2 bg-white text-blue-700 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all"><Share2 size={14}/> Compartilhar</button>
          </div>
        </div>
        <ClientBuddy user={user} apps={myApps} celebrate bottomOffset={20} onBook={startBooking}/>
        <div className="w-full max-w-xs space-y-3">
          <button onClick={() => { setBookingData(emptyBooking); setStep(1); setView('home'); }}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm active:scale-95 transition-all shadow-lg">Voltar ao início</button>
          <button onClick={() => { setBookingData(emptyBooking); setStep(1); setView('history'); }}
            className="w-full py-3 text-blue-600 font-bold text-sm">Ver meus agendamentos</button>
        </div>
      </div>
    );
  }

  const firstName = ((user?.name || '').split(' ')[0]) || 'Cliente';
  const showNav = ['home', 'search', 'wallet', 'history', 'chats'].includes(view);
  const stepTitles = ['Escolha o serviço', 'Escolha o profissional', 'Data e hora'];
  const navTabs = ['wallet', 'search', 'home', 'chats', 'history'];
  const navLabels = { home: 'Início', search: 'Buscar', chats: 'Chat', wallet: 'Moedas', history: 'Agenda' };
  const navIcons = { home: Home, search: Search, chats: MessageCircle, wallet: Gift, history: Calendar };

  // Linha de profissional (busca)
  const renderProRow = (b, i) => (
    <button key={b.id} onClick={() => openProfile(b, 'search')}
      className="w-full flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-3 active:scale-[0.98] transition-all text-left">
      <ProAvatar barber={b} size={60} />
      <div className="flex-1 min-w-0">
        <p className="font-black text-slate-900 text-sm truncate" style={dk}>{b.name}</p>
        <div className="mt-1"><BioCloud text={b.bio} inline index={i} /></div>
        <div className="flex items-center gap-2 mt-1.5">
          <StarRating rating={getBarberRating(b)} />
          {b.distanceLabel && <span className="text-[10px] font-black text-blue-500 flex items-center gap-0.5"><MapPin size={9} />{b.distanceLabel}</span>}
        </div>
      </div>
      <ChevronRight size={18} className="text-slate-300 flex-shrink-0" />
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-36">
      <style>{`
        @keyframes cloudFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        .cloud-float { animation: cloudFloat 4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .cloud-float { animation: none; } }
      `}</style>

      {/* ══ HEADER ══ */}
      <header className="bg-white px-5 py-3.5 flex justify-between items-center border-b border-slate-100 sticky top-0 z-20">
        <h1 className="font-black italic text-lg text-slate-900">SALÃO<span className="text-blue-600">DIGITAL</span></h1>
        <div className="flex items-center gap-2.5">
          <button onClick={() => setView('search')} title="Buscar profissional"
            className="w-[34px] h-[34px] rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-90 transition-all"><Search size={16} /></button>
          {!user?.isGuest && <button onClick={() => setView('meuperfil')} title="Meu perfil" className="active:scale-90 transition-all"><ClientFace name={user?.name} url={user?.avatar_url} size={34}/></button>}
          {!user?.isGuest && <button onClick={() => setView('suporte')} title="Suporte"
            className="w-[34px] h-[34px] rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-90 transition-all"><Headphones size={16} /></button>}
          <button onClick={() => setView('avisos')} title="Avisos dos profissionais"
            className="w-[34px] h-[34px] rounded-full bg-slate-100 flex items-center justify-center text-slate-600 active:scale-90 transition-all"><Bell size={16} /></button>
          <DarkModeToggle isDark={isDark} onToggle={onToggleDark} />
          <button onClick={onLogout} className="text-red-500 font-bold text-xs flex items-center gap-1"><LogOut size={14} /> {user?.isGuest ? 'Entrar' : 'Sair'}</button>
        </div>
      </header>

      <main className="p-5 max-w-md mx-auto">

        {/* ══════════ HOME ══════════ */}
        {view === 'home' && (
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-black p-6 text-white shadow-xl">
              <div className="absolute -top-12 -right-12 w-44 h-44 bg-blue-600/30 rounded-full blur-3xl" />
              <div className="relative">
                <p className="text-white/50 text-xs font-bold mb-0.5">Bem-vindo de volta</p>
                <h2 className="text-2xl font-black italic mb-4">Olá, {firstName}</h2>
                <button onClick={() => setView('wallet')}
                  className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full pl-2.5 pr-3 py-1.5 mb-5 active:scale-95 transition-all">
                  <span className="text-base">🪙</span>
                  <span className="text-xs font-black">{totalCoins} {totalCoins === 1 ? 'moeda' : 'moedas'}</span>
                  <ChevronRight size={12} className="text-white/60" />
                </button>
                <div className="flex gap-2">
                  <button onClick={startBooking}
                    className="flex-1 py-3.5 bg-white text-slate-900 rounded-2xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg">
                    <CalendarDays size={17} /> Agendar horário
                  </button>
                  <button onClick={() => setView('history')} title="Meus agendamentos"
                    className="px-4 py-3.5 bg-white/10 text-white rounded-2xl flex items-center justify-center active:scale-95 transition-all hover:bg-white/20">
                    <History size={17} />
                  </button>
                </div>
              </div>
            </div>

            {/* Busca */}
            <button onClick={() => setView('search')}
              className="w-full flex items-center gap-3 bg-white border-2 border-slate-100 rounded-2xl px-4 py-3.5 shadow-sm active:scale-[0.98] transition-all text-left">
              <Search size={18} className="text-slate-400" />
              <span className="text-sm font-bold text-slate-400">Buscar profissional pelo nome</span>
            </button>

            {/* Próximo agendamento */}
            {nextApp && (() => {
              const pro = (barbers || []).find(b => String(b.id) === String(nextApp.barber_id));
              const confirmedNext = nextApp.status === 'confirmed';
              return (
                <section>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Seu próximo horário</p>
                  <div className={`bg-white rounded-2xl border shadow-sm p-4 flex items-center gap-3 border-l-4 ${confirmedNext ? 'border-slate-100 border-l-green-500' : 'border-slate-100 border-l-orange-400'}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-slate-900 text-sm truncate" style={dk}>{nextApp.service_name}</p>
                      <p className="text-[11px] text-blue-600 font-bold truncate">com {pro?.name || 'Profissional'}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5"><Clock size={10} /> {dateLabel(nextApp.date)} às {nextApp.time}</p>
                    </div>
                    <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase ${confirmedNext ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-600'}`}>
                      {confirmedNext ? 'Confirmado' : 'Pendente'}
                    </span>
                  </div>
                  {confirmedNext && !user?.isGuest && (() => {
                    const startMs = new Date(`${nextApp.date}T${nextApp.time}`).getTime();
                    if (!(startMs - Date.now() <= 3 * 3600000)) return null;
                    const resp = presence[nextApp.id] || nextApp.client_response;
                    if (resp === 'confirmado') return <p className="mt-2 text-[11px] font-black text-green-600 px-1">✅ Você confirmou presença. Até já!</p>;
                    const confirmar = async () => {
                      setPresence(p => ({ ...p, [nextApp.id]: 'confirmado' }));
                      await supabase.from('appointments').update({ client_response: 'confirmado' }).eq('id', nextApp.id);
                    };
                    const naoVou = async () => {
                      if (!window.confirm('Avisar que você não vai conseguir ir? O horário será liberado para outra pessoa.')) return;
                      const ids = getMyBlockIds(nextApp);
                      const { error } = await supabase.rpc('cliente_nao_vou', { p_ids: ids, p_client: user.id });
                      if (error) { alert('Não foi possível avisar agora. Tente de novo.'); return; }
                      if (typeof onUpdateStatus === 'function') for (const id of ids) { try { await onUpdateStatus(id, 'rejected'); } catch (_) {} }
                    };
                    return (
                      <div className="mt-2 bg-amber-50 border border-amber-100 rounded-2xl p-3">
                        <p className="text-[11px] font-black text-amber-800 mb-2">⏰ Seu horário está chegando. Vai conseguir ir?</p>
                        <div className="flex gap-2">
                          <button onClick={confirmar} className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-xs font-black active:scale-95 transition-all">✅ Confirmo</button>
                          <button onClick={naoVou} className="flex-1 py-2.5 bg-white border border-red-200 text-red-600 rounded-xl text-xs font-black active:scale-95 transition-all">Não vou conseguir</button>
                        </div>
                        <p className="text-[9px] font-bold text-amber-700 mt-2">Se você não responder, seu horário continua confirmado.</p>
                      </div>
                    );
                  })()}
                </section>
              );
            })()}

            {!user?.isGuest && (() => {
              const toRate = myApps.filter(a => a.status === 'confirmed' && a.date && a.time && !reviewed[a.id]
                && new Date(`${a.date}T${a.time}`).getTime() + 30 * 60000 < Date.now()
                && new Date(`${a.date}T${a.time}`).getTime() > Date.now() - 14 * 86400000)
                .sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`))[0];
              if (!toRate) return null;
              const pro = (barbers || []).find(b => String(b.id) === String(toRate.barber_id));
              return (
                <section>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Avalie seu último atendimento</p>
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                    <p className="font-black text-slate-900 text-sm" style={dk}>{toRate.service_name}</p>
                    <p className="text-[11px] text-blue-600 font-bold">com {pro?.name || 'Profissional'} · {dateLabel(toRate.date)}</p>
                    <ReviewBox app={toRate} user={user} barberName={pro?.name} onDone={markReviewed}/>
                  </div>
                </section>
              );
            })()}

            {/* Minha assinatura (aparece só para quem é assinante) */}
            {homeSub && (() => {
              const pro = (barbers || []).find(b => String(b.id) === String(homeSub.barber_id));
              const limited = Number(homeSub.uses_per_month) > 0;
              const used = Number(homeSub.uses_in_cycle) || 0;
              const left = limited ? Math.max(0, Number(homeSub.uses_per_month) - used) : null;
              return (
                <button onClick={() => setView('wallet')}
                  className="w-full text-left bg-white rounded-2xl border border-slate-100 border-l-4 border-l-purple-500 shadow-sm p-4 flex items-center gap-3 active:scale-[0.98] transition-all">
                  <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0"><Award size={18} className="text-purple-600" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-900 text-sm truncate" style={dk}>{homeSub.plan_name}</p>
                    <p className="text-[11px] text-purple-600 font-bold truncate">com {pro?.name || 'Profissional'}</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                      {limited ? (left === 0 ? 'Cortes do ciclo todos usados' : `Restam ${left} ${left === 1 ? 'uso' : 'usos'} neste ciclo`) : 'Cortes ilimitados neste ciclo'}
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 flex-shrink-0" />
                </button>
              );
            })()}

            {/* Moedas (mini) */}
            <button onClick={() => setView('wallet')}
              className="w-full text-left bg-gradient-to-br from-amber-400 to-orange-400 rounded-3xl p-5 shadow-lg shadow-amber-100 active:scale-[0.98] transition-all">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-white/25 rounded-2xl flex items-center justify-center text-2xl">🪙</div>
                  <div>
                    <p className="text-white font-black text-sm">Suas moedas</p>
                    <p className="text-white/80 text-[10px] font-bold">{coinsByPro[0] && bestCoins > 0 ? `${bestCoins} com ${coinsByPro[0].name} · só vale com ele(a)` : 'Cada corte vale 1 moeda com aquele profissional'}</p>
                  </div>
                </div>
                <p className="text-white font-black text-3xl">{totalCoins}</p>
              </div>
              <p className="text-white/95 text-[11px] font-bold">
                {bestCoins > 0 ? '💸 Use como desconto na hora de agendar' : 'Agende e ganhe moedas para ter desconto'}
              </p>
            </button>

            {/* Galeria */}
            <section>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Galeria</p>
              <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 snap-x">
                {(homeBanners && homeBanners.length ? homeBanners : homeBanners === null ? [] : [{ id: 'f1', image_url: imgMp }, { id: 'f2', image_url: imgMao }]).map((bn) => (
                  <div key={bn.id} onClick={() => openBannerLink(bn.link_url)} className={`snap-start w-[280px] h-[190px] bg-slate-200 rounded-3xl overflow-hidden flex-shrink-0 shadow-md ${bn.link_url ? 'cursor-pointer active:scale-[0.98] transition-all' : ''}`}>
                    <img src={bn.image_url} alt="Galeria" className="w-full h-full object-cover" />
                  </div>
                ))}
                {homeBanners === null && <div className="snap-start w-[280px] h-[190px] bg-slate-200 rounded-3xl flex-shrink-0 animate-pulse" />}
              </div>
            </section>

            {/* Profissionais */}
            {featuredPros.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3 px-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Profissionais</p>
                  <button onClick={() => setView('search')} className="text-[10px] font-black text-blue-600 flex items-center gap-1"><Search size={10} /> Buscar</button>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-3 -mx-5 px-5 snap-x">
                  {featuredPros.map((b, i) => <ProCarouselCard key={b.id} barber={b} index={i} isDark={isDark} onOpen={(x) => openProfile(x, 'home')} />)}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ══════════ BUSCA ══════════ */}
        {view === 'search' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-slate-900" style={dk}>Buscar profissional</h2>
              <p className="text-xs text-slate-400 mt-0.5">Digite o nome e abra o perfil dele aqui mesmo</p>
            </div>
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input autoFocus type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Nome do profissional"
                className="w-full pl-11 pr-11 py-4 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-blue-500 shadow-sm transition-colors" />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center"><X size={14} /></button>
              )}
            </div>

            {normText(query) ? (
              searchResults.length === 0 ? (
                <div className="py-14 text-center bg-white border-2 border-dashed border-slate-200 rounded-3xl">
                  <Search size={26} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-black text-slate-500">Nenhum profissional encontrado</p>
                  <p className="text-[11px] text-slate-400 mt-1">Confira se o nome está certinho</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">{searchResults.length} {searchResults.length === 1 ? 'resultado' : 'resultados'}</p>
                  {searchResults.map((b, i) => renderProRow(b, i))}
                </div>
              )
            ) : (
              <div className="space-y-2.5">
                <LocationBanner />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1"><MapPin size={10} /> {geoStatus === 'ok' ? 'Mais perto de você primeiro' : 'Profissionais'}</p>
                {processedBarbers.length === 0
                  ? <p className="text-center text-slate-400 text-sm py-10">Nenhum profissional disponível ainda.</p>
                  : processedBarbers.slice(0, 30).map((b, i) => renderProRow(b, i))}
              </div>
            )}
          </div>
        )}

        {/* ══════════ MOEDAS + ASSINATURAS ══════════ */}
        {view === 'wallet' && (
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 p-6 text-white shadow-xl shadow-amber-100">
              <div className="absolute -bottom-10 -right-6 text-[140px] opacity-20 leading-none select-none">🪙</div>
              <div className="relative">
                <p className="text-white/80 text-xs font-bold">Suas moedas</p>
                <p className="text-5xl font-black my-1">{totalCoins}</p>
                <p className="text-white/90 text-xs font-bold">
                  {totalCoins === 0 ? 'Faça seu primeiro corte e comece a juntar'
                    : 'Cada moeda só pode ser usada com o profissional que deu'}
                </p>
                {pendingCoins > 0 && (
                  <span className="inline-block mt-3 bg-white/25 rounded-full px-3 py-1 text-[10px] font-black">
                    +{pendingCoins} {pendingCoins === 1 ? 'moeda a caminho' : 'moedas a caminho'} (aguardando confirmação)
                  </span>
                )}
              </div>
            </div>

            {/* Minhas assinaturas (só aparece para quem é assinante) */}
            {subs.length > 0 && (
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Minhas assinaturas</p>
                <div className="space-y-3">
                  {subs.map(s => (
                    <ClientSubscriptionCard
                      key={s.id}
                      sub={s}
                      barber={(barbers || []).find(b => String(b.id) === String(s.barber_id)) || null}
                      isDark={isDark}
                      onOpenPro={(b) => openProfile(b, 'wallet')}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-black text-slate-900 text-sm mb-3" style={dk}>Como funciona</h3>
              <div className="space-y-3">
                {[
                  { icon: '✂️', t: 'Cada corte confirmado vale 1 moeda' },
                  { icon: '💎', t: 'Quem tem assinatura ganha moedas extras a cada uso do plano' },
                  { icon: '💰', t: 'Cada profissional define quanto vale a moeda dele' },
                  { icon: '💸', t: 'Na hora de agendar, ligue "Usar minhas moedas" e o desconto já sai do valor' },
                  { icon: '✅', t: 'O profissional já recebe o valor certo a cobrar, com o desconto aplicado' },
                ].map((r, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-base flex-shrink-0">{r.icon}</div>
                    <p className="text-xs font-bold text-slate-600">{r.t}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Moedas por profissional</p>
              {coinsByPro.length === 0 ? (
                <div className="py-10 text-center bg-white border-2 border-dashed border-slate-200 rounded-3xl">
                  <p className="text-3xl mb-1">🪙</p>
                  <p className="text-sm font-black text-slate-500">Nenhuma moeda ainda</p>
                  <button onClick={startBooking} className="mt-3 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black active:scale-95 transition-all">Agendar agora</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {coinsByPro.map(p => {
                    const pct = Math.min(100, (p.coins / COIN_COST_FREE_CUT) * 100);
                    const canRedeem = p.coins >= COIN_COST_FREE_CUT;
                    return (
                      <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                        <div className="flex items-center gap-3 mb-3">
                          {p.barber ? <ProAvatar barber={p.barber} size={48} /> : <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center"><User size={18} className="text-slate-400" /></div>}
                          <div className="flex-1 min-w-0">
                            <p className="font-black text-slate-900 text-sm truncate" style={dk}>{p.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold">
                              {p.coinValue > 0 ? `Cada moeda vale ${brlMoney(p.coinValue)}` : 'Valor da moeda ainda não definido'}
                            </p>
                            <p className="text-[10px] text-amber-600 font-black">🔒 Só vale com {p.name.split(' ')[0]}</p>
                            {p.subCoins > 0 && (
                              <p className="text-[10px] text-purple-600 font-bold">💎 {p.subCoins} {p.subCoins === 1 ? 'moeda' : 'moedas'} da assinatura</p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-black text-xl text-amber-500">🪙 {p.coins}</p>
                          </div>
                        </div>
                        {p.coinValue > 0 && p.coins > 0 && (
                          <p className="text-[11px] text-green-700 font-black mb-3 bg-green-50 border border-green-100 rounded-xl px-3 py-2">
                            💸 Vale até {brlMoney(p.coinValue * p.coins)} de desconto no seu próximo horário com {p.name.split(' ')[0]}
                          </p>
                        )}
                        <button onClick={() => p.barber ? openProfile(p.barber, 'wallet') : startBooking()} disabled={p.coins <= 0}
                          className={`w-full py-3 rounded-xl text-xs font-black transition-all ${p.coinValue > 0 ? '' : 'mt-3 '}${p.coins > 0 ? 'bg-amber-500 text-white active:scale-95 shadow-md shadow-amber-100' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                          {p.coins > 0 ? `✂️ Agendar com ${p.name.split(' ')[0]} usando desconto` : `Agende com ${p.name.split(' ')[0]} para ganhar moedas`}
                        </button>
                        {p.barber && (
                          <button onClick={() => openProfile(p.barber, 'wallet')} className="w-full mt-2 text-[10px] font-black text-blue-600 py-1">Ver perfil</button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════ HISTÓRICO ══════════ */}
        {view === 'history' && (
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-xl font-black text-slate-900" style={dk}>Meus agendamentos</h2>
                <p className="text-xs text-slate-400 mt-0.5">{myApps.length} {myApps.length === 1 ? 'registro' : 'registros'}</p>
              </div>
              <button onClick={handleDeleteAccount} className="text-[9px] text-red-400 font-bold uppercase tracking-tighter border-b border-red-100 pb-0.5">Excluir conta</button>
            </div>
            {myApps.length === 0 ? (
              <div className="py-12 text-center bg-white border-2 border-dashed border-slate-200 rounded-3xl">
                <CalendarDays size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-black text-slate-500">Ainda não tem agendamentos</p>
                <button onClick={startBooking} className="mt-3 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black active:scale-95 transition-all">Agendar agora</button>
              </div>
            ) : (
              <div className="space-y-3">
                {[...myApps].sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`)).map(app => {
                  const professional = (barbers || []).find(b => String(b.id) === String(app.barber_id));
                  const st = app.status === 'confirmed'
                    ? { l: 'Confirmado', c: 'bg-green-100 text-green-700', b: 'border-l-green-500' }
                    : app.status === 'rejected'
                      ? { l: 'Cancelado', c: 'bg-slate-200 text-slate-500', b: 'border-l-slate-300' }
                      : { l: 'Pendente', c: 'bg-orange-100 text-orange-600', b: 'border-l-orange-400' };
                  const canReschedule = app.status === 'pending' || app.status === 'confirmed';
                  const isPastDone = app.status === 'confirmed' && app.date && app.time && new Date(`${app.date}T${app.time}`).getTime() + 30 * 60000 < Date.now();
                  const myStars = reviewed[app.id];
                  return (
                    <div key={app.id} className={`bg-white p-4 rounded-2xl border border-slate-100 border-l-4 ${st.b} shadow-sm`}>
                      <div className="flex justify-between items-start gap-2 mb-3">
                        <div className="min-w-0">
                          <p className="font-black text-slate-900 text-sm truncate" style={dk}>{app.service_name}</p>
                          <p className="text-[11px] text-blue-600 font-bold truncate">com {professional?.name || 'Profissional'}</p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5"><Clock size={10} />{app.date?.split('-').reverse().join('/')} às {app.time}</p>
                        </div>
                        <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase flex-shrink-0 ${st.c}`}>{st.l}</span>
                      </div>
                      <div className="flex gap-2">
                        {professional && (
                          <button onClick={() => openProfile(professional, 'history')}
                            className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-tight flex items-center justify-center gap-1 active:scale-95 transition-all"><User size={12} /> Ver perfil</button>
                        )}
                        {professional && !user?.isGuest && (
                          <button onClick={() => setChatWith(professional)}
                            className="flex-1 py-2.5 bg-green-50 text-green-600 rounded-xl text-[10px] font-black uppercase tracking-tight flex items-center justify-center gap-1 active:scale-95 transition-all"><MessageCircle size={12}/> Conversar</button>
                        )}
                        {isPastDone && !user?.isGuest && !myStars && (
                          <button onClick={() => setReviewOpen(reviewOpen === app.id ? null : app.id)}
                            className="flex-1 py-2.5 bg-amber-50 text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-tight flex items-center justify-center gap-1 active:scale-95 transition-all"><Star size={12}/> Avaliar</button>
                        )}
                        {canReschedule && !isPastDone && (
                          <button onClick={() => startReschedule(app, professional)}
                            className="flex-1 py-2.5 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-tight flex items-center justify-center gap-1 active:scale-95 transition-all"><CalendarDays size={12} /> Reagendar</button>
                        )}
                      </div>
                      {myStars ? <p className="mt-2 text-[11px] font-black text-amber-500">{'★'.repeat(myStars)} <span className="text-slate-400">Você avaliou</span></p> : null}
                      {reviewOpen === app.id && !myStars && <ReviewBox app={app} user={user} barberName={professional?.name} onDone={markReviewed}/>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {view === 'meuperfil' && <ClientProfileView user={user} onPatchUser={onPatchUser} onBack={() => setView('home')}/>}

        {view === 'suporte' && (
          <div className="space-y-4">
            <button onClick={() => setView('home')} className="text-slate-500 font-bold text-sm flex items-center gap-1"><ArrowLeft size={16}/> Voltar</button>
            <SupportChat user={user} isGuest={!!user?.isGuest} role="client"/>
          </div>
        )}

        {view === 'avisos' && (
          <div className="space-y-4">
            <button onClick={() => setView('home')} className="text-slate-500 font-bold text-sm flex items-center gap-1"><ArrowLeft size={16}/> Voltar</button>
            <ClientBroadcastPrefs user={user} barbers={barbers} appointments={appointments}/>
          </div>
        )}

        {view === 'chats' && (
          <ChatInbox role="client" me={user} isGuest={!!user?.isGuest} people={(barbers || []).filter(b => b.is_visible)} onUnreadChange={reloadClientUnread}/>
        )}

        {/* ══════════ AGENDAMENTO (PASSOS) ══════════ */}
        {view === 'booking' && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <button onClick={() => (step === 1 ? setView('home') : setStep(step - 1))}
                className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 active:scale-90 transition-all flex-shrink-0"><ArrowLeft size={16} /></button>
              <div className="flex-1">
                <h3 className="font-black text-slate-900 text-lg leading-tight" style={dk}>{stepTitles[step - 1]}</h3>
                <p className="text-[10px] text-slate-400 font-bold">Passo {step} de 3</p>
              </div>
            </div>
            <div className="flex gap-1.5 mb-5">
              {[1, 2, 3].map(n => <div key={n} className={`h-1.5 flex-1 rounded-full transition-all ${n <= step ? 'bg-blue-600' : 'bg-slate-200'}`} />)}
            </div>

            {/* Aviso de reagendamento */}
            {rescheduleInfo && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2">
                <AlertCircle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] font-bold text-amber-700 leading-snug">
                  Reagendando o horário de {rescheduleInfo.date?.split('-').reverse().join('/')} às {rescheduleInfo.time}. Ele só será cancelado quando você confirmar o novo.
                </p>
              </div>
            )}

            {/* PASSO 1 — serviço */}
            {step === 1 && (
              <div className="relative">
                <div className="pb-24 space-y-2.5">
                  {MS.map(s => {
                    const sel = bookingData.service?.id === s.id;
                    return (
                      <button key={s.id} onClick={() => setBookingData({ ...bookingData, service: s })}
                        className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-[0.98] text-left ${sel ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-transparent bg-white shadow-sm'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${sel ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{s.icon}</div>
                          <div>
                            <p className="font-bold text-sm text-slate-900" style={sel ? undefined : dk}>{s.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold">⏱ {s.duration}</p>
                          </div>
                        </div>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${sel ? 'bg-blue-600 border-blue-600' : 'border-slate-200'}`}>{sel && <Check size={13} className="text-white" />}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-100 z-50">
                  <div className="max-w-md mx-auto">
                    <button onClick={() => setStep(2)} disabled={!bookingData.service}
                      className={`w-full py-4 rounded-2xl font-black text-sm transition-all ${bookingData.service ? 'bg-slate-900 text-white active:scale-95 shadow-lg' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>
                      {bookingData.service ? `Continuar: ${bookingData.service.name}` : 'Selecione um serviço'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PASSO 2 — profissional (com nuvenzinha de bio + ver perfil) */}
            {step === 2 && (
              <div className="relative">
                <div className="pb-24">
                  <div className="mb-3"><LocationBanner /></div>
                  {geoStatus === 'ok' && <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 mb-2 flex items-center gap-1"><MapPin size={10} /> Mais perto de você primeiro</p>}
                  {(() => {
                    const list = processedBarbers.filter(b => b.my_services?.some(s => s.id === bookingData.service?.id));
                    if (list.length === 0) return (
                      <div className="py-14 text-center bg-white border-2 border-dashed border-slate-200 rounded-3xl">
                        <User size={26} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-black text-slate-500">Nenhum profissional faz esse serviço ainda</p>
                        <button onClick={() => setStep(1)} className="mt-3 text-xs font-black text-blue-600">Escolher outro serviço</button>
                      </div>
                    );
                    return (
                      <div className="grid grid-cols-2 gap-3">
                        {list.map((b, i) => {
                          const displayPrice = b.my_services?.find(s => s.id === bookingData.service?.id)?.price || 0;
                          const isSel = bookingData.barber?.id === b.id;
                          return (
                            <div key={b.id} onClick={() => setBookingData({ ...bookingData, barber: b, price: displayPrice })}
                              className={`relative flex flex-col items-center p-3 pt-4 rounded-3xl border-2 transition-all cursor-pointer ${isSel ? 'border-slate-900 bg-slate-50 shadow-lg' : 'border-transparent bg-white shadow-sm'}`}>
                              {isSel && <div className="absolute top-2.5 right-2.5 text-green-500"><CheckCircle size={18} /></div>}
                              <BioCloud text={b.bio} index={i} />
                              <div className="mt-1 mb-2"><ProAvatar barber={b} size={68} /></div>
                              <p className="font-black text-sm truncate w-full text-center text-slate-900 mt-1" style={isSel ? undefined : dk}>{b.name}</p>
                              <div className="mt-1"><StarRating rating={getBarberRating(b)} /></div>
                              <BadgeList barber={b} small />
                              {b.distanceLabel
                                ? <p className="mt-1.5 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center gap-1"><MapPin size={10} />{b.distanceLabel}</p>
                                : (b.latitude ? null : <p className="text-[9px] text-slate-400 font-bold mt-1.5">Sem endereço no mapa</p>)}
                              <p className="mt-2 text-green-600 font-black text-base">R$ {displayPrice}</p>
                              <button onClick={(e) => { e.stopPropagation(); openProfile(b, 'booking'); }}
                                className="mt-2.5 w-full py-2 rounded-xl bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-tight flex items-center justify-center gap-1 active:scale-95 transition-all">
                                <User size={11} /> Ver perfil
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-100 z-50">
                  <div className="max-w-md mx-auto">
                    <button onClick={() => setStep(3)} disabled={!bookingData.barber}
                      className={`w-full py-4 rounded-2xl font-black text-sm transition-all ${bookingData.barber ? 'bg-slate-900 text-white active:scale-95 shadow-lg' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>
                      {bookingData.barber ? `Continuar com ${bookingData.barber.name}` : 'Selecione um profissional'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PASSO 3 — data e hora */}
            {step === 3 && (
              <div className="relative">
                <div className="pb-24">
                  {bookingData.barber && (
                    <div className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-3 mb-4">
                      <ProAvatar barber={bookingData.barber} size={52} />
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-slate-900 text-sm truncate" style={dk}>{bookingData.barber.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold truncate">{bookingData.service?.name} · R$ {bookingData.price}</p>
                        <div className="mt-1"><BioCloud text={bookingData.barber.bio} inline /></div>
                      </div>
                      <button onClick={() => openProfile(bookingData.barber, 'booking')}
                        className="px-3 py-2 rounded-xl bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-tight active:scale-95 transition-all flex-shrink-0">Ver perfil</button>
                    </div>
                  )}

                  <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
                    <MonthCalendar availableSlots={bookingData.barber?.available_slots} selectedDate={bookingData.date}
                      onSelectDate={dateStr => setBookingData({ ...bookingData, date: dateStr, time: null })} />
                  </div>

                  <div className="mt-5">
                    {bookingData.date ? <>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Horários · {dateLabel(bookingData.date)}</p>
                      <div className="grid grid-cols-4 gap-2">
                        {GLOBAL_TIME_SLOTS.map(t => {
                          let isPast = false;
                          const [y, m, d] = bookingData.date.split('-').map(Number);
                          const now = new Date();
                          if (y === now.getFullYear() && (m - 1) === now.getMonth() && d === now.getDate()) {
                            const [th, tm] = t.split(':').map(Number);
                            if (th < now.getHours() || (th === now.getHours() && tm <= now.getMinutes())) isPast = true;
                          }
                          const isAvail = bookingData.barber?.available_slots?.[bookingData.date]?.includes(t) && !isPast;
                          const isLow = isAvail && availableTimesToday.length <= LOW_AVAILABILITY_THRESHOLD;
                          const slotColor = bookingData.time === t ? 'bg-slate-900 text-white shadow-lg scale-105'
                            : !isAvail ? 'bg-red-50 text-red-300 border border-red-100 cursor-not-allowed'
                            : isLow ? 'bg-amber-50 text-amber-700 border border-amber-200 hover:border-amber-400'
                            : 'bg-green-50 text-green-700 border border-green-200 hover:border-green-400';
                          return <button key={t} disabled={!isAvail} onClick={() => setBookingData({ ...bookingData, time: t })} className={`py-2.5 rounded-xl font-bold text-xs transition-all ${slotColor}`}>{t}</button>;
                        })}
                      </div>
                    </> : (
                      <div className="p-6 bg-white rounded-2xl border-2 border-dashed border-slate-200 text-center">
                        <Calendar size={24} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-xs text-slate-400 font-bold">Selecione um dia acima primeiro</p>
                      </div>
                    )}
                  </div>

                  {!rescheduleInfo && <WaitlistJoin barber={bookingData.barber} user={user} defaultDate={bookingData.date}/>}

                  {bookingData.time && bookingData.date && (
                    <div className="mt-6 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                      <p className="text-[10px] text-amber-600 font-black uppercase mb-1">Resumo</p>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm" style={{ color: '#0f172a' }}>{bookingData.service?.name}</span>
                        <span className="font-black text-green-600">R$ {bookingData.price}</span>
                      </div>
                      {user?.birthday && isBirthdayNear(user.birthday, bookingData.date) && Number(bookingData.barber?.birthday_discount ?? 10) > 0 && (
                        <p className="mt-2 text-[11px] font-black text-pink-600 bg-pink-50 border border-pink-100 rounded-xl px-3 py-2">🎂 Feliz aniversário! Você ganha {Number(bookingData.barber?.birthday_discount ?? 10)}% de desconto, aplicado na hora de pagar.</p>
                      )}
                      <p className="text-xs text-slate-500 mt-1">Com {bookingData.barber?.name} · {dateLabel(bookingData.date)} às {bookingData.time}</p>
                      <p className="text-[10px] text-amber-700 font-bold mt-2">🪙 Você ganha 1 moeda quando o corte for confirmado</p>
                    </div>
                  )}
                  {bookingData.time && bookingData.date && !rescheduleInfo && (
                    <div className="mt-4 bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
                      <PaymentChoice coins={coinsByPro.find(p => String(p.id) === String(bookingData.barber?.id))?.coins || 0}
                        coinValue={bookingData.barber?.coin_value} price={bookingData.price}
                        useCoins={useCoinsApp} onChange={setUseCoinsApp} barberName={bookingData.barber?.name}/>
                    </div>
                  )}
                </div>
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-100 z-50">
                  <div className="max-w-md mx-auto">
                    <button onClick={handleFinish} disabled={!bookingData.time || !bookingData.date}
                      className={`w-full py-4 rounded-2xl font-black text-sm transition-all ${bookingData.time && bookingData.date ? 'bg-blue-600 text-white active:scale-95 shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>
                      {rescheduleInfo ? 'Confirmar novo horário' : 'Confirmar agendamento'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {!user?.isGuest && <ClientBuddy user={user} apps={myApps} onBook={startBooking} bottomOffset={showNav ? 150 : 175}/>}
      {showNav && (
        <ArcNavBar activeTab={view} setActiveTab={setView} tabs={navTabs} tabLabels={navLabels} tabIcons={navIcons}
          badges={{ history: myApps.filter(a => a.status === 'pending').length, chats: unreadClientChats }} />
      )}
    </div>
  );
};


// ─── CLIENTE FIEL: confirmação automática ────────────────────────────────────
// Se o profissional deixou ativo (padrão = ativo) e o cliente já tem N atendimentos
// confirmados/concluídos com ele, o novo agendamento já nasce confirmado.
const LOYAL_DEFAULT_VISITS = 3;
const getAutoStatus = async (barber, clientId, phone) => {
  try {
    if (!barber || barber.auto_confirm_loyal === false) return 'pending';
    const min = Number(barber.loyal_min_visits) || LOYAL_DEFAULT_VISITS;
    const digits = String(phone || '').replace(/\D/g, '');
    let q = supabase.from('appointments').select('id,client_id,phone,service_name')
      .eq('barber_id', barber.id).in('status', ['confirmed', 'completed']);
    const ors = [];
    if (clientId) ors.push(`client_id.eq.${clientId}`);
    if (digits.length >= 8) ors.push(`phone.eq.${phone}`);
    if (!ors.length) return 'pending';
    q = q.or(ors.join(','));
    const { data, error } = await q.limit(200);
    if (error) return 'pending';
    const visits = (data || []).filter(a => !String(a.service_name || '').includes('(continuação)')).length;
    return visits >= min ? 'confirmed' : 'pending';
  } catch (_) { return 'pending'; }
};

// ─── CHAT PROFISSIONAL ↔ CLIENTE ──────────────────────────────────────────────
// Tabela: chat_messages (ver supabase/chat_e_admin.sql)
const fmtChatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), now = new Date();
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === now.toDateString() ? hm : `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hm}`;
};

const useUnreadChats = (myId, role, disabled) => {
  const [count, setCount] = useState(0);
  const load = useCallback(async () => {
    if (!myId || disabled) return;
    const col = role === 'barber' ? 'barber_id' : 'client_id';
    const { count: c, error } = await supabase.from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq(col, myId).neq('sender_role', role).is('read_at', null);
    if (!error) setCount(c || 0);
  }, [myId, role, disabled]);
  useEffect(() => {
    if (!myId || disabled) return;
    load();
    const col = role === 'barber' ? 'barber_id' : 'client_id';
    const ch = supabase.channel(`unread-${role}-${myId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `${col}=eq.${myId}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [myId, role, disabled, load]);
  return [count, load];
};

const ChatWindow = ({ role, barberId, clientId, barberName, clientName, otherAvatar, onClose, isGuest }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const otherName = role === 'barber' ? (clientName || 'Cliente') : (barberName || 'Profissional');

  const markRead = useCallback(async () => {
    if (isGuest) return;
    await supabase.from('chat_messages').update({ read_at: new Date().toISOString() })
      .eq('barber_id', barberId).eq('client_id', clientId).neq('sender_role', role).is('read_at', null);
  }, [barberId, clientId, role, isGuest]);

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('chat_messages').select('*')
      .eq('barber_id', barberId).eq('client_id', clientId).order('created_at', { ascending: true }).limit(500);
    if (e) setError('Não foi possível carregar a conversa. (' + e.message + ')');
    else { setMessages(data || []); setError(''); }
    setLoading(false);
    markRead();
  }, [barberId, clientId, markRead]);

  useEffect(() => {
    if (isGuest) { setLoading(false); return; }
    load();
    const ch = supabase.channel(`chat-${barberId}-${clientId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `barber_id=eq.${barberId}` }, (p) => {
        if (String(p.new.client_id) !== String(clientId)) return;
        setMessages(prev => prev.some(m => m.id === p.new.id) ? prev : [...prev, p.new]);
        if (p.new.sender_role !== role) markRead();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `barber_id=eq.${barberId}` }, (p) => {
        if (String(p.new.client_id) !== String(clientId)) return;
        setMessages(prev => prev.map(m => m.id === p.new.id ? p.new : m));
      })
      .subscribe();
    const poll = setInterval(load, 5000); // segurança caso o realtime esteja desligado
    return () => { supabase.removeChannel(ch); clearInterval(poll); };
  }, [barberId, clientId, role, isGuest, load, markRead]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  // trava o scroll do fundo enquanto o chat está aberto
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);

  const send = async () => {
    const msg = text.trim();
    if (!msg || sending) return;
    if (!barberId || !clientId) { alert('Não foi possível identificar a conversa. Saia e entre novamente.'); return; }
    if (isGuest) { alert('Crie sua conta para enviar mensagens.'); return; }
    setSending(true);
    const { data, error: e } = await supabase.from('chat_messages').insert([{
      barber_id: String(barberId), client_id: String(clientId), sender_role: role, message: msg,
      barber_name: barberName || null, client_name: clientName || null,
    }]).select().single();
    setSending(false);
    if (e) { alert('Erro ao enviar: ' + e.message); return; }
    setText('');
    if (data) {
      setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
      supabase.functions.invoke('send-push', { body: { mode: 'chat_message', message_id: data.id } }).catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-[400] bg-white flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="flex items-center gap-3 p-4 border-b border-slate-100 bg-white">
        <button onClick={onClose} className="p-2 -ml-2 rounded-full text-slate-500 active:scale-95"><ArrowLeft size={20}/></button>
        <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">
          {otherAvatar ? <img src={otherAvatar} alt="" className="w-full h-full object-cover"/> : <User size={18} className="text-slate-400"/>}
        </div>
        <div className="min-w-0">
          <p className="font-black text-slate-900 text-sm truncate">{otherName}</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase">{role === 'barber' ? 'Cliente' : 'Profissional'}</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-2 bg-slate-50">
        {loading && <div className="flex justify-center py-10"><Loader2 size={22} className="animate-spin text-slate-400"/></div>}
        {error && <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-xl">{error}</div>}
        {!loading && !error && messages.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm">
            <MessageCircle size={32} className="mx-auto mb-3 text-slate-300"/>
            {isGuest ? 'Faça login para conversar.' : `Envie uma mensagem para ${otherName}.`}
          </div>
        )}
        {messages.map(m => {
          const mine = m.sender_role === role;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-3.5 py-2 rounded-2xl shadow-sm ${mine ? 'bg-blue-600 text-white rounded-br-md' : 'bg-white text-slate-900 border border-slate-100 rounded-bl-md'}`}>
                <p className="text-sm whitespace-pre-wrap break-words">{m.message}</p>
                <p className={`text-[9px] mt-1 text-right ${mine ? 'text-blue-100' : 'text-slate-400'}`}>
                  {fmtChatTime(m.created_at)}{mine && (m.read_at ? ' ✓✓' : ' ✓')}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef}/>
      </div>
      <div className="p-3 border-t border-slate-100 bg-white flex items-end gap-2" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={1} placeholder="Digite sua mensagem..."
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 outline-none focus:border-blue-400 max-h-32"/>
        <button onClick={send} disabled={!text.trim() || sending}
          className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center disabled:opacity-40 active:scale-95 flex-shrink-0">
          {sending ? <Loader2 size={18} className="animate-spin"/> : <Send size={18}/>}
        </button>
      </div>
    </div>
  );
};

// Lista de conversas (serve para profissional e cliente)
const ChatInbox = ({ role, me, isGuest, people = [], onUnreadChange }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [peopleSearch, setPeopleSearch] = useState('');
  const myCol = role === 'barber' ? 'barber_id' : 'client_id';
  const otherCol = role === 'barber' ? 'client_id' : 'barber_id';

  const load = useCallback(async () => {
    if (!me?.id || isGuest) { setLoading(false); return; }
    const { data, error: e } = await supabase.from('chat_messages').select('*')
      .eq(myCol, me.id).order('created_at', { ascending: false }).limit(1000);
    if (e) { setError(e.message); setLoading(false); return; }
    const map = {};
    (data || []).forEach(m => {
      const k = String(m[otherCol]);
      if (!map[k]) map[k] = { otherId: m[otherCol], last: m, unread: 0, clientName: m.client_name, barberName: m.barber_name };
      if (m.sender_role !== role && !m.read_at) map[k].unread++;
      if (!map[k].clientName && m.client_name) map[k].clientName = m.client_name;
      if (!map[k].barberName && m.barber_name) map[k].barberName = m.barber_name;
    });
    setRows(Object.values(map));
    setError(''); setLoading(false);
  }, [me?.id, isGuest, myCol, otherCol, role]);

  useEffect(() => {
    load();
    if (!me?.id || isGuest) return;
    const ch = supabase.channel(`inbox-${role}-${me.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `${myCol}=eq.${me.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load, me?.id, isGuest, role, myCol]);

  const personOf = (id) => people.find(p => String(p.id) === String(id));
  const startableAll = role === 'client'
    ? people.filter(p => p.is_visible !== false && !rows.some(r => String(r.otherId) === String(p.id)))
    : people.filter(p => !rows.some(r => String(r.otherId) === String(p.id)));
  const q = peopleSearch.trim().toLowerCase();
  const startable = (q ? startableAll.filter(p => (p.name || '').toLowerCase().includes(q)) : startableAll).slice(0, q ? 50 : 20);

  if (open) {
    const p = personOf(open.otherId);
    return (
      <ChatWindow role={role} isGuest={isGuest}
        barberId={role === 'barber' ? me.id : open.otherId}
        clientId={role === 'barber' ? open.otherId : me.id}
        barberName={role === 'barber' ? me.name : (p?.name || open.barberName)}
        clientName={role === 'barber' ? (p?.name || open.clientName) : me.name}
        otherAvatar={p?.avatar_url}
        onClose={() => { setOpen(null); load(); onUnreadChange && onUnreadChange(); }}/>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="font-black text-slate-900 text-lg flex items-center gap-2"><MessageCircle size={20} className="text-blue-600"/> Mensagens</h3>
      {isGuest && <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-amber-700 text-xs font-bold">No modo demonstração o chat fica desativado.</div>}
      {error && <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-xl">Erro ao carregar conversas: {error}. Verifique se a tabela chat_messages foi criada no Supabase.</div>}
      {loading && <div className="flex justify-center py-8"><Loader2 size={22} className="animate-spin text-slate-400"/></div>}
      {!loading && !error && !isGuest && rows.length === 0 && (
        <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm">
          {role === 'barber' ? (people.length ? 'Nenhuma conversa ainda. Escolha um cliente abaixo para mandar mensagem.' : 'Nenhuma conversa ainda. Quando um cliente com conta agendar, você pode falar com ele por aqui.') : 'Nenhuma conversa ainda. Escolha um profissional abaixo para começar.'}
        </div>
      )}
      {rows.map(r => {
        const p = personOf(r.otherId);
        const name = p?.name || (role === 'barber' ? r.clientName : r.barberName) || (role === 'barber' ? 'Cliente' : 'Profissional');
        return (
          <button key={String(r.otherId)} onClick={() => setOpen(r)}
            className="w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 text-left active:scale-[0.99] transition-all">
            <div className="w-11 h-11 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">
              {p?.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover"/> : <User size={18} className="text-slate-400"/>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2">
                <p className="font-bold text-slate-900 text-sm truncate">{name}</p>
                <span className="text-[9px] text-slate-400 font-bold flex-shrink-0">{fmtChatTime(r.last.created_at)}</span>
              </div>
              <p className={`text-xs truncate ${r.unread ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                {r.last.sender_role === role ? 'Você: ' : ''}{r.last.message}
              </p>
            </div>
            {r.unread > 0 && <span className="bg-blue-600 text-white text-[10px] font-black min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center">{r.unread}</span>}
          </button>
        );
      })}
      {!isGuest && startable.length > 0 && (
        <div className="pt-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">{role === 'barber' ? 'Falar com quem já agendou com você' : 'Iniciar nova conversa'}</p>
          {startableAll.length > 8 && (
            <input value={peopleSearch} onChange={e => setPeopleSearch(e.target.value)} placeholder={role === 'barber' ? 'Buscar cliente pelo nome' : 'Buscar profissional'}
              className="w-full mb-2 bg-white border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500"/>
          )}
          <div className="space-y-2">
            {startable.map(p => (
              <button key={p.id} onClick={() => setOpen(role === 'barber' ? { otherId: p.id, clientName: p.name } : { otherId: p.id, barberName: p.name })}
                className="w-full bg-white p-3 rounded-2xl border border-slate-100 flex items-center gap-3 text-left active:scale-[0.99]">
                <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {p.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover"/> : <User size={16} className="text-slate-400"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-900 text-sm truncate">{p.name || (role === 'barber' ? 'Cliente' : 'Profissional')}</p>
                  {role === 'barber' && p.lastDate && <p className="text-[10px] text-slate-400 font-bold">Último horário: {String(p.lastDate).split('-').reverse().join('/')}</p>}
                </div>
                <MessageCircle size={18} className="text-green-600"/>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};


// ─── BARBER DASHBOARD ─────────────────────────────────────────────────────────
// ─── CORES DO CARDÁPIO ────────────────────────────────────────────────────────
const MENU_THEMES = {
  blue:  { label: 'Azul',   solid: 'bg-blue-600',  text: 'text-blue-600',  soft: 'bg-blue-50',  border: 'border-blue-600' },
  green: { label: 'Verde',  solid: 'bg-green-600', text: 'text-green-600', soft: 'bg-green-50', border: 'border-green-600' },
  gray:  { label: 'Cinza',  solid: 'bg-slate-500', text: 'text-slate-600', soft: 'bg-slate-100', border: 'border-slate-500' },
  pink:  { label: 'Rosa',   solid: 'bg-pink-500',  text: 'text-pink-600',  soft: 'bg-pink-50',  border: 'border-pink-500' },
  black: { label: 'Preto',  solid: 'bg-slate-900', text: 'text-slate-900', soft: 'bg-slate-100', border: 'border-slate-900' },
};

// ─── LOJA / CARDÁPIO (PAINEL DO PROFISSIONAL) ─────────────────────────────────
const ShopBarSection = ({ effectiveUser, isGuestBarber, sb }) => {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCat, setProdCat] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodPhotoFile, setProdPhotoFile] = useState(null);
  const [prodPhotoPreview, setProdPhotoPreview] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const [period, setPeriod] = useState('today');
  const [salesOrders, setSalesOrders] = useState([]);
  const [loadingSales, setLoadingSales] = useState(false);

  const [color, setColor] = useState(effectiveUser?.menu_color || 'blue');
  const [copied, setCopied] = useState(false);

  const barberId = effectiveUser?.id;
  const menuUrl = effectiveUser?.slug ? `${getBaseUrl()}/cardapio/${effectiveUser.slug}` : '';
  const qrUrl = menuUrl ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(menuUrl)}` : '';

  const beep = () => {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      const ctx = new C(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start();
      setTimeout(() => { o.stop(); ctx.close(); }, 250);
    } catch (_) {}
  };

  const fetchShop = useCallback(async (silent) => {
    if (isGuestBarber || !barberId) return;
    if (!silent) setLoading(true);
    try {
      const [p, c, o] = await Promise.all([
        sb.from('products').select('*').eq('barber_id', barberId).order('created_at', { ascending: false }),
        sb.from('product_categories').select('*').eq('barber_id', barberId).order('created_at', { ascending: true }),
        sb.from('menu_orders').select('*, menu_order_items(*)').eq('barber_id', barberId).eq('status', 'novo').order('created_at', { ascending: false }),
      ]);
      if (p.data) setProducts(p.data);
      if (c.data) setCategories(c.data);
      if (o.data) setOrders(o.data);
    } catch (err) { console.error('Erro ao carregar loja:', err); }
    finally { if (!silent) setLoading(false); }
  }, [sb, barberId, isGuestBarber]);

  useEffect(() => { fetchShop(false); }, [fetchShop]);

  // Pedidos em tempo real (+ atualização a cada 20s como garantia)
  useEffect(() => {
    if (isGuestBarber || !barberId) return;
    const channel = sb.channel(`menu-rt-${barberId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'menu_orders', filter: `barber_id=eq.${barberId}` }, () => {
        fetchShop(true); beep(); setFlash(true); setTimeout(() => setFlash(false), 5000);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'menu_orders', filter: `barber_id=eq.${barberId}` }, () => fetchShop(true))
      .subscribe();
    const t = setInterval(() => fetchShop(true), 20000);
    return () => { sb.removeChannel(channel); clearInterval(t); };
  }, [sb, barberId, isGuestBarber, fetchShop]);

  // ── Vendas ──
  const fetchSales = useCallback(async () => {
    if (isGuestBarber || !barberId) return;
    setLoadingSales(true);
    try {
      const d = new Date();
      if (period === 'today') d.setHours(0, 0, 0, 0);
      else d.setDate(d.getDate() - (period === '7' ? 7 : 30));
      const { data } = await sb.from('menu_orders').select('*, menu_order_items(*)')
        .eq('barber_id', barberId).neq('status', 'cancelado').gte('created_at', d.toISOString())
        .order('created_at', { ascending: false });
      setSalesOrders(data || []);
    } catch (err) { console.error(err); }
    finally { setLoadingSales(false); }
  }, [sb, barberId, isGuestBarber, period]);

  useEffect(() => { if (tab === 'sales') fetchSales(); }, [tab, fetchSales]);

  const salesByProduct = (() => {
    const map = {};
    salesOrders.forEach(o => (o.menu_order_items || []).forEach(i => {
      const k = i.product_name || 'Produto';
      if (!map[k]) map[k] = { name: k, qty: 0, total: 0 };
      map[k].qty += Number(i.qty || 1);
      map[k].total += Number(i.price || 0) * Number(i.qty || 1);
    }));
    return Object.values(map).sort((a, b) => b.total - a.total);
  })();
  const salesTotal = salesOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const salesItems = salesByProduct.reduce((s, p) => s + p.qty, 0);

  // ── Pedidos ──
  const markDelivered = async (o) => {
    await sb.from('menu_orders').update({ status: 'entregue' }).eq('id', o.id);
    fetchShop(true);
  };
  const cancelOrder = async (o) => {
    if (!window.confirm(`Cancelar o pedido de ${o.client_name}? O estoque volta.`)) return;
    const { error } = await sb.rpc('cancel_menu_order', { p_order: String(o.id) });
    if (error) alert('Erro: ' + error.message);
    fetchShop(true);
  };

  // ── Categorias ──
  const addCategory = async () => {
    if (isGuestBarber) { alert('Crie sua conta para usar o cardápio.'); return; }
    if (!newCatName.trim()) return;
    const { data, error } = await sb.from('product_categories').insert({ barber_id: barberId, name: newCatName.trim() }).select().single();
    if (error) { alert('Erro: ' + error.message); return; }
    setCategories(prev => [...prev, data]); setNewCatName('');
  };
  const deleteCategory = async (c) => {
    if (!window.confirm(`Excluir a categoria "${c.name}"? Os produtos dela ficam sem categoria.`)) return;
    await sb.from('products').update({ category_id: null }).eq('category_id', c.id);
    await sb.from('product_categories').delete().eq('id', c.id);
    setCategories(prev => prev.filter(x => x.id !== c.id));
    setProducts(prev => prev.map(p => p.category_id === c.id ? { ...p, category_id: null } : p));
  };

  // ── Produtos ──
  const openNewProduct = () => {
    setEditingProduct(null); setProdName(''); setProdPrice(''); setProdCat(''); setProdStock('');
    setProdPhotoFile(null); setProdPhotoPreview(''); setShowProductModal(true);
  };
  const openEditProduct = (p) => {
    setEditingProduct(p); setProdName(p.name); setProdPrice(String(p.price)); setProdCat(p.category_id || '');
    setProdStock(p.stock === null || p.stock === undefined ? '' : String(p.stock));
    setProdPhotoFile(null); setProdPhotoPreview(p.photo_url || ''); setShowProductModal(true);
  };
  const handleProductPhotoChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setProdPhotoFile(file); setProdPhotoPreview(URL.createObjectURL(file));
  };

  const saveProduct = async () => {
    if (isGuestBarber) { alert('Cadastre produtos após criar sua conta.'); return; }
    const price = parseFloat(String(prodPrice).replace(',', '.'));
    if (!prodName.trim() || isNaN(price)) { alert('Preencha nome e valor do produto.'); return; }
    setSavingProduct(true);
    try {
      let photo_url = editingProduct?.photo_url || '';
      if (prodPhotoFile) {
        const buf = await prodPhotoFile.arrayBuffer();
        const ext = (prodPhotoFile.name.split('.').pop() || 'jpg').toLowerCase();
        const fileName = `product-${barberId}-${Date.now()}.${ext}`;
        const { error: upErr } = await sb.storage.from('barber-photos').upload(fileName, buf, { contentType: prodPhotoFile.type || 'image/jpeg' });
        if (upErr) throw upErr;
        photo_url = sb.storage.from('barber-photos').getPublicUrl(fileName).data.publicUrl;
      }
      const stock = prodStock.trim() === '' ? null : Math.max(0, parseInt(prodStock, 10) || 0);
      const payload = { name: prodName.trim(), price, photo_url, category_id: prodCat || null, stock };
      if (editingProduct) {
        const { data, error } = await sb.from('products').update(payload).eq('id', editingProduct.id).select().single();
        if (error) throw error;
        setProducts(prev => prev.map(p => p.id === data.id ? data : p));
      } else {
        const { data, error } = await sb.from('products').insert({ ...payload, barber_id: barberId }).select().single();
        if (error) throw error;
        setProducts(prev => [data, ...prev]);
      }
      setShowProductModal(false);
    } catch (err) { console.error(err); alert('Erro ao salvar produto: ' + (err?.message || '')); }
    finally { setSavingProduct(false); }
  };

  const deleteProductItem = async (p) => {
    if (!window.confirm(`Remover "${p.name}" do cardápio?`)) return;
    const { error } = await sb.from('products').delete().eq('id', p.id);
    if (error) { alert('Erro ao remover: ' + error.message); return; }
    setProducts(prev => prev.filter(x => x.id !== p.id));
  };

  const adjustStock = async (p, delta) => {
    if (p.stock === null || p.stock === undefined) return;
    const next = Math.max(0, p.stock + delta);
    setProducts(prev => prev.map(x => x.id === p.id ? { ...x, stock: next } : x));
    await sb.from('products').update({ stock: next }).eq('id', p.id);
  };

  // ── Cardápio: cor e link ──
  const changeColor = async (key) => {
    setColor(key);
    if (isGuestBarber) return;
    const { error } = await sb.from('profiles').update({ menu_color: key }).eq('id', barberId);
    if (error) alert('Erro ao salvar a cor: ' + error.message);
  };
  const copyLink = () => {
    navigator.clipboard.writeText(menuUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  const catName = (id) => categories.find(c => c.id === id)?.name;
  const timeOf = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const TABS = [
    { id: 'orders', label: 'Pedidos' },
    { id: 'products', label: 'Produtos' },
    { id: 'sales', label: 'Vendas' },
    { id: 'menu', label: 'Cardápio' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-black text-slate-900 mb-1 flex items-center gap-2">
          <Tag size={20} className="text-amber-500"/> Vitrine
        </h2>
        <p className="text-xs text-slate-400">Mostre seus produtos com foto e preço. Eles aparecem no seu perfil para os clientes verem.</p>
      </div>

      {isGuestBarber && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-bold">
          ⚠️ Crie sua conta para montar sua vitrine.
        </div>
      )}

      <div className="hidden">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`relative py-2.5 rounded-xl text-[10px] font-black uppercase tracking-tight transition-all ${tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>
            {t.label}
            {t.id === 'orders' && orders.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">{orders.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ══ PEDIDOS ══ */}
      {tab === 'orders' && (
        <section className="space-y-3">
          {flash && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700 font-black text-center animate-pulse">
              🔔 Novo pedido recebido!
            </div>
          )}
          {loading ? <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-slate-300" size={22}/></div>
          : orders.length === 0 ? (
            <div className="py-10 text-center bg-slate-50 border border-slate-100 rounded-2xl">
              <p className="text-slate-400 text-sm">Nenhum pedido novo.</p>
              <p className="text-[10px] text-slate-300 mt-1">Os pedidos aparecem aqui na hora.</p>
            </div>
          ) : orders.map(o => (
            <div key={o.id} className="bg-white rounded-2xl border border-slate-100 border-l-4 border-l-amber-500 shadow-sm p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-black text-slate-900">{o.client_name}</p>
                  <p className="text-[10px] text-slate-400 font-bold flex items-center gap-1"><Clock size={10}/> {timeOf(o.created_at)}</p>
                </div>
                <p className="font-black text-green-600">R$ {Number(o.total).toFixed(2)}</p>
              </div>
              <div className="space-y-0.5 mb-3">
                {(o.menu_order_items || []).map(i => (
                  <div key={i.id} className="flex justify-between text-[11px] text-slate-600">
                    <span>{i.qty}x {i.product_name}</span>
                    <span className="font-bold">R$ {(Number(i.price) * Number(i.qty)).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => markDelivered(o)} className="flex-1 bg-green-600 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all">
                  <CheckCircle size={14}/> Entregue
                </button>
                <button onClick={() => cancelOrder(o)} className="p-2.5 bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 rounded-xl transition-all">
                  <XCircle size={18}/>
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* ══ PRODUTOS ══ */}
      {tab === 'products' && (
        <div className="space-y-5">
          <section className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-black text-slate-900 text-sm mb-3">Categorias</h3>
            <div className="flex gap-2 mb-3">
              <input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="Ex: Bebidas, Petiscos..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-400"/>
              <button onClick={addCategory} disabled={!newCatName.trim()}
                className="px-4 bg-slate-900 text-white rounded-xl text-xs font-black uppercase disabled:opacity-40 active:scale-95 transition-all">Adicionar</button>
            </div>
            {categories.length === 0 ? <p className="text-[11px] text-slate-400">Nenhuma categoria ainda.</p> : (
              <div className="flex flex-wrap gap-2">
                {categories.map(c => (
                  <span key={c.id} className="flex items-center gap-1.5 bg-slate-100 text-slate-700 text-[11px] font-bold pl-3 pr-1.5 py-1.5 rounded-full">
                    {c.name}
                    <button onClick={() => deleteCategory(c)} className="w-5 h-5 rounded-full bg-white text-slate-400 hover:text-red-500 flex items-center justify-center"><X size={11}/></button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-slate-900 text-sm">Produtos ({products.length})</h3>
              <button onClick={openNewProduct} className="flex items-center gap-1 text-[10px] font-black text-white bg-slate-900 px-3 py-2 rounded-xl active:scale-95 transition-all">
                <PlusCircle size={12}/> Novo
              </button>
            </div>
            {loading ? <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-slate-300" size={22}/></div>
            : products.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 border border-slate-100 rounded-2xl"><p className="text-slate-400 text-sm">Nenhum produto cadastrado ainda.</p></div>
            ) : (
              <div className="space-y-2">
                {products.map(p => {
                  const tracked = p.stock !== null && p.stock !== undefined;
                  return (
                    <div key={p.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden flex-shrink-0">
                          {p.photo_url ? <img src={p.photo_url} className="w-full h-full object-cover" alt={p.name}/>
                            : <div className="w-full h-full flex items-center justify-center text-slate-400"><Tag size={16}/></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-slate-900 text-sm truncate">{p.name}</p>
                          <p className="text-[11px] text-blue-600 font-bold">R$ {Number(p.price).toFixed(2)}
                            {catName(p.category_id) && <span className="text-slate-400 font-bold"> · {catName(p.category_id)}</span>}
                          </p>
                        </div>
                        <button onClick={() => openEditProduct(p)} className="p-2 bg-white border border-slate-200 rounded-lg text-slate-500"><Edit3 size={14}/></button>
                        <button onClick={() => deleteProductItem(p)} className="p-2 bg-white border border-slate-200 rounded-lg text-red-500"><Trash2 size={14}/></button>
                      </div>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-black uppercase text-slate-400">Estoque</span>
                        {tracked ? (
                          <div className="flex items-center gap-2">
                            <button onClick={() => adjustStock(p, -1)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-black text-slate-600 active:scale-90">−</button>
                            <span className={`min-w-[28px] text-center text-sm font-black ${p.stock === 0 ? 'text-red-500' : 'text-slate-900'}`}>{p.stock}</span>
                            <button onClick={() => adjustStock(p, 1)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-black text-slate-600 active:scale-90">+</button>
                          </div>
                        ) : <span className="text-[10px] text-slate-400 font-bold">Sem controle</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ══ VENDAS ══ */}
      {tab === 'sales' && (
        <section className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[{ id: 'today', l: 'Hoje' }, { id: '7', l: '7 dias' }, { id: '30', l: '1 mês' }].map(p => (
              <button key={p.id} onClick={() => setPeriod(p.id)}
                className={`py-2.5 rounded-xl text-[11px] font-black uppercase transition-all ${period === p.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-500'}`}>{p.l}</button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-900 text-white rounded-2xl p-3"><p className="text-[9px] text-slate-400 font-bold uppercase">Vendido</p><p className="text-base font-black">R$ {salesTotal.toFixed(2)}</p></div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3"><p className="text-[9px] text-slate-400 font-bold uppercase">Pedidos</p><p className="text-base font-black text-slate-900">{salesOrders.length}</p></div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3"><p className="text-[9px] text-slate-400 font-bold uppercase">Itens</p><p className="text-base font-black text-slate-900">{salesItems}</p></div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-black text-slate-900 text-sm mb-3">Produtos vendidos</h3>
            {loadingSales ? <div className="py-6 flex justify-center"><Loader2 className="animate-spin text-slate-300" size={22}/></div>
            : salesByProduct.length === 0 ? <p className="text-center text-slate-400 text-sm py-6">Nenhuma venda nesse período.</p>
            : (
              <div className="space-y-2">
                {salesByProduct.map(p => (
                  <div key={p.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                    <div className="min-w-0"><p className="font-bold text-sm text-slate-900 truncate">{p.name}</p><p className="text-[10px] text-slate-400">{p.qty} vendido(s)</p></div>
                    <p className="font-black text-green-600 text-sm">R$ {p.total.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[9px] text-slate-400 mt-3">Pedidos cancelados não entram na conta.</p>
          </div>
        </section>
      )}

      {/* ══ CARDÁPIO (link, QR, cor) ══ */}
      {tab === 'menu' && (
        <section className="space-y-5">
          <div className="bg-white rounded-3xl border-2 border-amber-300 shadow-sm p-5 text-center">
            <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-3">Seu cardápio</p>
            {menuUrl ? (
              <>
                <img src={qrUrl} alt="QR Code do cardápio" className="w-48 h-48 mx-auto rounded-2xl border border-slate-100 mb-3"/>
                <p className="text-[10px] text-slate-400 mb-3">Este QR Code e este link são fixos: nunca mudam. Pode imprimir e colar no balcão.</p>
                <div className="bg-slate-50 rounded-xl px-3 py-2 mb-3"><p className="text-[11px] font-bold text-slate-600 break-all">{menuUrl}</p></div>
                <div className="flex gap-2">
                  <button onClick={copyLink} className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase flex items-center justify-center gap-1.5 active:scale-95 transition-all ${copied ? 'bg-green-500 text-white' : 'bg-slate-900 text-white'}`}>
                    {copied ? <CheckCircle size={14}/> : <Copy size={14}/>} {copied ? 'Copiado' : 'Copiar link'}
                  </button>
                  <a href={menuUrl} target="_blank" rel="noopener noreferrer" className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-black uppercase text-center active:scale-95 transition-all">Abrir</a>
                </div>
                <a href={qrUrl} target="_blank" rel="noopener noreferrer" className="block text-[10px] text-blue-600 font-bold mt-3 underline">Abrir QR Code em tela cheia (para imprimir)</a>
              </>
            ) : <p className="text-sm text-slate-400 py-6">Seu perfil ainda não tem um endereço (slug). Saia e entre de novo; se continuar, me avise.</p>}
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-black text-slate-900 text-sm mb-3">Cor do cardápio</h3>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(MENU_THEMES).map(([key, t]) => (
                <button key={key} onClick={() => changeColor(key)} className="flex flex-col items-center gap-1.5 active:scale-95 transition-all">
                  <div className={`w-11 h-11 rounded-full ${t.solid} flex items-center justify-center ${color === key ? 'ring-4 ring-offset-2 ring-slate-300' : ''}`}>
                    {color === key && <CheckCircle size={18} className="text-white"/>}
                  </div>
                  <span className="text-[9px] font-black text-slate-500 uppercase">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Modal Produto ── */}
      {showProductModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => setShowProductModal(false)}/>
          <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-black text-slate-900 text-lg mb-4">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h3>
            <label className="block mb-4">
              <div className="w-24 h-24 mx-auto rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden cursor-pointer">
                {prodPhotoPreview ? <img src={prodPhotoPreview} className="w-full h-full object-cover" alt="Prévia"/> : <Camera size={22} className="text-slate-400"/>}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleProductPhotoChange}/>
              <p className="text-center text-[10px] text-slate-400 font-bold mt-2">Toque para escolher a foto</p>
            </label>
            <input value={prodName} onChange={e => setProdName(e.target.value)} placeholder="Nome do produto"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-400 mb-3"/>
            <input value={prodPrice} onChange={e => setProdPrice(e.target.value.replace(/[^0-9.,]/g, ''))} placeholder="Valor (R$)" inputMode="decimal"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-400 mb-3"/>
            <select value={prodCat} onChange={e => setProdCat(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-400 mb-3">
              <option value="">Sem categoria</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={prodStock} onChange={e => setProdStock(e.target.value.replace(/\D/g, ''))} placeholder="Estoque (vazio = sem controle)" inputMode="numeric"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-blue-400 mb-5"/>
            <div className="flex gap-2">
              <button onClick={() => setShowProductModal(false)} className="flex-1 py-2.5 bg-slate-100 text-slate-500 rounded-xl text-xs font-black uppercase">Cancelar</button>
              <button onClick={saveProduct} disabled={savingProduct} className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase disabled:opacity-50">
                {savingProduct ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
// ─── RESUMO DO MÊS PASSADO ────────────────────────────────────────────────────
const PastMonthSummary = ({ year, month, appointments }) => {
  const data = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    const daysInMonth = getDaysInMonth(year, month);
    const list = appointments.filter(a => typeof a.date === 'string' && a.date.startsWith(prefix));

    const byWeekday = Array(7).fill(0);
    const weeks = [0, 0, 0, 0, 0];
    const byService = {};
    let revenue = 0;
    const days = new Set();

    list.forEach(a => {
      const day = Number(a.date.slice(8, 10));
      if (day < 1 || day > daysInMonth) return;
      days.add(day);
      byWeekday[new Date(year, month, day).getDay()]++;
      weeks[Math.min(4, Math.floor((day - 1) / 7))]++;
      revenue += Number(a.price) || 0;
      const svc = a.service_name || a.service || 'Serviço';
      byService[svc] = (byService[svc] || 0) + 1;
    });

    return {
      total: list.length,
      revenue,
      daysWorked: days.size,
      ticket: list.length ? revenue / list.length : 0,
      byWeekday,
      weeks,
      topServices: Object.entries(byService).sort((a, b) => b[1] - a[1]).slice(0, 4),
    };
  }, [year, month, appointments]);

  const brl = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;

  if (data.total === 0) {
    return (
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-center">
        <p className="text-2xl mb-1">📭</p>
        <p className="text-xs font-bold text-slate-500">Nenhum atendimento em {MONTH_NAMES[month]} {year}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="font-black text-xs text-slate-900 uppercase tracking-tight flex items-center gap-2">
        <BarChart2 size={16} className="text-blue-500"/> Como foi {MONTH_NAMES[month]} {year}
      </h4>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3">
          <p className="text-[9px] font-black text-blue-500 uppercase">Atendimentos</p>
          <p className="text-xl font-black text-slate-900">{data.total}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-2xl p-3">
          <p className="text-[9px] font-black text-green-600 uppercase">Faturamento</p>
          <p className="text-lg font-black text-slate-900">{brl(data.revenue)}</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
          <p className="text-[9px] font-black text-slate-500 uppercase">Dias trabalhados</p>
          <p className="text-xl font-black text-slate-900">{data.daysWorked}</p>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3">
          <p className="text-[9px] font-black text-amber-600 uppercase">Ticket médio</p>
          <p className="text-lg font-black text-slate-900">{brl(data.ticket)}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-3">
        <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Atendimentos por semana</p>
        <SimpleBarChart
          data={data.weeks.map((v, i) => ({ label: `Sem ${i + 1}`, value: v })).filter((w, i) => i < 4 || w.value > 0)}
          color="#3b82f6" height={72}/>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-3">
        <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Por dia da semana</p>
        <SimpleBarChart
          data={['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((label, i) => ({ label, value: data.byWeekday[i] }))}
          color="#8b5cf6" height={72}/>
      </div>

      {data.topServices.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-3">
          <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Serviços mais feitos</p>
          <div className="space-y-1.5">
            {data.topServices.map(([name, qty]) => (
              <div key={name} className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-700 truncate pr-2">{name}</span>
                <span className="font-black text-blue-600">{qty}x</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};



// ════════════════════════════════════════════════════════════════════════════
// COLE ESTE ARQUIVO INTEIRO LOGO ACIMA DE:  const BarberDashboard = ({ user, ...
// (depois de PastMonthSummary). Não precisa de nenhum import novo.
// ════════════════════════════════════════════════════════════════════════════

// ─── AUXILIARES DA FIDELIDADE ─────────────────────────────────────────────────
const LOYALTY_COIN_PRESETS = [0.5, 1, 2, 5];
const LOYALTY_REDEEM_COINS = 10; // igual ao COIN_COST_FREE_CUT da tela do cliente
const fmtBRL = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
const addDaysISO = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return localISO(new Date(y, m - 1, d + n));
};
// Helpers próprios (nomes únicos para não colidir com nada que já exista no seu arquivo)
const loyDigits = (v) => String(v || '').replace(/\D/g, '');
const loyMask = (v) => {
  const d = loyDigits(v).slice(0, 11);
  if (!d.length) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
const loyTimeToMin = (t) => {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const LOY_WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const loyDateLabel = (iso) => {
  if (!iso) return '';
  const hoje = localISO(new Date());
  if (iso === hoje) return 'Hoje';
  if (iso === addDaysISO(hoje, 1)) return 'Amanhã';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${LOY_WEEKDAYS[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
};

const SUB_STATUS = {
  pendente:  { l: 'Pedido novo', c: 'bg-blue-100 text-blue-700' },
  ativa:     { l: 'Ativa',     c: 'bg-green-100 text-green-700' },
  pausada:   { l: 'Pausada',   c: 'bg-amber-100 text-amber-700' },
  cancelada: { l: 'Cancelada', c: 'bg-slate-200 text-slate-500' },
};
const PLAN_TEMPLATES = [
  { name: 'Clube do Corte', price: '120', uses: '4', coins: '1' },
  { name: 'Clube VIP Ilimitado', price: '199', uses: '0', coins: '2' },
];

// ════════════════════════════════════════════════════════════════════════════
// CARD DE SOLICITAÇÃO PENDENTE
// Avisa quando o horário já está ocupado e sugere o próximo horário livre
// ════════════════════════════════════════════════════════════════════════════
const PendingRequestCard = ({ app, pendingAll, allAppointmentsFull, effectiveUser, isGuestBarber, getBlocks, onUpdateStatus, setSlotsAvailability, sb, coinValue, isDark }) => {
  const [conflict, setConflict] = useState(null); // { occupiedBy, suggestion }
  const [busy, setBusy] = useState(false);
  const dk = isDark ? { color: '#ffffff' } : undefined; // texto branco no modo noite

  const blocks = getBlocks(app, pendingAll);
  const ids = new Set(blocks.map(b => b.id));
  // Tudo que já está confirmado/manual (menos os blocos deste próprio pedido)
  const otherBooked = allAppointmentsFull.filter(a => !ids.has(a.id) && a.date && a.time);
  // Outros pedidos ainda pendentes (para não sugerir um horário que já foi pedido por outro cliente)
  const otherPending = (pendingAll || []).filter(a => !ids.has(a.id) && a.date && a.time);
  const hitBlock = blocks.find(b => otherBooked.some(a => a.date === b.date && a.time === b.time));
  const occupiedBy = hitBlock ? otherBooked.find(a => a.date === hitBlock.date && a.time === hitBlock.time) : null;
  const hasConflict = !!occupiedBy;

  const nome = app.client_name || app.client || 'Cliente';
  const fmtDate = (d) => (d || '').split('-').reverse().join('/');

  // Próximo horário livre (mesmo dia depois do pedido, ou nos dias seguintes)
  const findNextSlot = () => {
    const need = blocks.length;
    const slots = effectiveUser.available_slots || {};
    const step = (loyTimeToMin(GLOBAL_TIME_SLOTS[1]) - loyTimeToMin(GLOBAL_TIME_SLOTS[0])) || 30;
    const now = new Date();
    const todayStr = localISO(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const takenSet = new Set([...otherBooked, ...otherPending].map(a => `${a.date}|${a.time}`));
    const dates = Object.keys(slots).filter(d => d >= app.date && d >= todayStr).sort();
    for (const d of dates) {
      const open = slots[d] || [];
      if (!open.length) continue;
      for (let i = 0; i < GLOBAL_TIME_SLOTS.length; i++) {
        const t0 = GLOBAL_TIME_SLOTS[i];
        if (d === app.date && loyTimeToMin(t0) <= loyTimeToMin(app.time)) continue;
        if (d === todayStr && loyTimeToMin(t0) <= nowMin) continue;
        const times = [];
        for (let k = 0; k < need; k++) {
          const t = GLOBAL_TIME_SLOTS[i + k];
          if (!t || loyTimeToMin(t) - loyTimeToMin(t0) !== k * step || !open.includes(t) || takenSet.has(`${d}|${t}`)) break;
          times.push(t);
        }
        if (times.length === need) return { date: d, times };
      }
    }
    return null;
  };

  // target = null → confirma onde está | target = {date, times} → move e confirma
  const confirmAppointment = async (target) => {
    setBusy(true);
    try {
      const date = target ? target.date : app.date;
      const times = target ? target.times : blocks.map(b => b.time).filter(Boolean);
      if (target) {
        for (let i = 0; i < blocks.length; i++) {
          const { error } = await sb.from('appointments').update({ date, time: target.times[i] }).eq('id', blocks[i].id);
          if (error) throw error;
        }
      }
      for (const b of blocks) await onUpdateStatus(b.id, 'confirmed');
      if (date && times.length) await setSlotsAvailability(date, times, false);
      setConflict(null);

      const link = 'https://salaodigital.app.br/download';
      const msg = encodeURIComponent(target
        ? `Olá ${nome}! Seu horário das ${app.time} (${fmtDate(app.date)}) já estava ocupado, então reservei o próximo disponível para você ✅\n📅 ${fmtDate(date)} às ${times[0]}\n\n📲 Baixe o app Salão Digital:\n${link}`
        : `Olá ${nome}! Seu agendamento foi CONFIRMADO! ✅\n📅 ${fmtDate(date)} às ${times[0] || app.time}\n\n📲 Baixe o app Salão Digital:\n${link}`);
      const fone = app.phone?.toString().replace(/\D/g, '');
      setBusy(false);
      if (fone) window.location.href = `https://wa.me/55${fone}?text=${msg}`;
    } catch (err) {
      console.error(err);
      alert('Erro ao confirmar: ' + (err?.message || 'tente novamente.'));
      setBusy(false);
    }
  };

  const handleAccept = () => {
    if (isGuestBarber) { alert('Para aceitar agendamentos, faça login!'); return; }
    if (!app.id) return;
    if (hasConflict) { setConflict({ occupiedBy, suggestion: findNextSlot() }); return; }
    confirmAppointment(null);
  };

  const handleReject = () => {
    if (isGuestBarber) return;
    blocks.forEach(b => onUpdateStatus(b.id, 'rejected'));
    setConflict(null);
  };

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 mb-3 shadow-sm">
      <div className="flex justify-between items-start mb-3">
        <div className="min-w-0">
          <p className="font-black text-slate-900 leading-none mb-1" style={dk}>{nome}</p>
          {(() => { const k = clientKeyOf(app); const f = (allAppointmentsFull || []).filter(x => x.no_show && clientKeyOf(x) === k).length; return f > 0 ? <span className="inline-block text-[9px] font-black bg-red-100 text-red-600 px-2 py-0.5 rounded-full mb-1">⚠️ {f} {f === 1 ? 'falta' : 'faltas'} sem avisar</span> : null; })()}
          {Number(app.birthday_pct) > 0 && <span className="inline-block text-[9px] font-black bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full mb-1 ml-1">🎂 Aniversário: −{app.birthday_pct}%</span>}
          <p className="text-[10px] text-slate-400 font-bold uppercase">{app.service_name || 'Serviço'}</p>
          <div className="flex items-center gap-1.5 text-blue-600 font-bold mt-2 bg-blue-50 w-fit px-2 py-1 rounded-lg">
            <Clock size={12} strokeWidth={3} />
            <span className="text-[10px]">{app.time} • {fmtDate(app.date)}</span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="font-black text-slate-900 text-sm" style={dk}>R$ {app.price}</p>
          {Number(app.coins_used) > 0 && <p className="text-[10px] font-black text-amber-600">🪙 {app.coins_used} moedas · −R$ {Number(app.coin_discount || 0).toFixed(2).replace('.', ',')}</p>}
          <span className="text-[8px] text-orange-500 font-black uppercase">Pendente</span>
        </div>
      </div>

      {hasConflict && (
        <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2">
          <AlertCircle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-[10px] font-bold text-amber-700 leading-snug">
            Esse horário já está ocupado por {occupiedBy.client_name || occupiedBy.client || 'outro cliente'}. Ao aceitar, o app sugere o próximo horário livre.
          </p>
        </div>
      )}

      {app.client_id && (
        <div className="mb-3 inline-flex items-center gap-1.5 bg-amber-50 border border-amber-100 rounded-full px-2.5 py-1">
          <span className="text-xs">🪙</span>
          <span className="text-[10px] font-black text-amber-700">
            +1 moeda para o cliente ao confirmar{coinValue > 0 ? ` (${fmtBRL(coinValue)})` : ''}
          </span>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={handleAccept} disabled={busy}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-green-100 transition-all active:scale-95 disabled:opacity-60">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />} Aceitar
        </button>
        <button onClick={handleReject}
          className="p-3 bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 rounded-xl transition-all">
          <XCircle size={18} />
        </button>
      </div>

      {/* ── Modal: horário já ocupado ── */}
      {conflict && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => !busy && setConflict(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center mb-3"><AlertCircle size={24} className="text-amber-600" /></div>
            <h3 className="font-black text-slate-900 text-lg mb-1" style={dk}>Horário já ocupado</h3>
            <p className="text-xs text-slate-500 mb-4">
              <b>{conflict.occupiedBy.client_name || conflict.occupiedBy.client || 'Outro cliente'}</b> já está confirmado em {fmtDate(app.date)} às {app.time}.
            </p>

            {conflict.suggestion ? (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-4">
                <p className="text-[10px] font-black text-green-700 uppercase tracking-wide mb-1">Próximo horário disponível</p>
                <p className="font-black text-slate-900 text-base" style={{ color: '#0f172a' }}>
                  {loyDateLabel(conflict.suggestion.date)} às {conflict.suggestion.times[0]}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Vou mover {nome} para esse horário e avisar pelo WhatsApp.</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
                <p className="text-xs font-bold text-amber-700">Não achei horário livre nos próximos dias. Abra mais horários na agenda ou recuse o pedido.</p>
              </div>
            )}

            <div className="space-y-2">
              {conflict.suggestion && (
                <button onClick={() => confirmAppointment(conflict.suggestion)} disabled={busy}
                  className="w-full py-3.5 bg-green-600 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60">
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />} Mover e confirmar
                </button>
              )}
              <button onClick={handleReject} disabled={busy}
                className="w-full py-3 bg-red-50 text-red-500 rounded-xl font-bold text-xs active:scale-95 transition-all">Recusar pedido</button>
              <button onClick={() => confirmAppointment(null)} disabled={busy}
                className="w-full py-2 text-slate-400 font-bold text-[11px]">Aceitar mesmo assim (encaixe no mesmo horário)</button>
              <button onClick={() => setConflict(null)} disabled={busy}
                className="w-full py-2 text-slate-400 font-bold text-xs">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// FIDELIDADE: valor da moeda + planos de assinatura + assinantes
// ════════════════════════════════════════════════════════════════════════════
const LoyaltySection = ({ user, isGuest, sb, clients = [], avgTicket = 0, onUpdateProfile, onBack, isDark }) => {
  const barberId = String(user?.id || '');
  const today = localISO(new Date());
  const dk = isDark ? { color: '#ffffff' } : undefined; // texto branco no modo noite

  // Moeda
  const [coinInput, setCoinInput] = useState(Number(user?.coin_value) > 0 ? String(user.coin_value).replace('.', ',') : '');
  const [savingCoin, setSavingCoin] = useState(false);

  // Assinaturas
  const [plans, setPlans] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [setupError, setSetupError] = useState(false);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', price: '', uses: '4', coins: '1' });
  const [showSubForm, setShowSubForm] = useState(false);
  const [subForm, setSubForm] = useState({ planId: '', name: '', phone: '', clientKey: '' });
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [usesLog, setUsesLog] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (isGuest || !barberId) return;
    setLoading(true);
    try {
      const [p, s] = await Promise.all([
        sb.from('subscription_plans').select('*').eq('barber_id', barberId).order('created_at', { ascending: false }),
        sb.from('subscriptions').select('*').eq('barber_id', barberId).order('created_at', { ascending: false }),
      ]);
      if (p.error) throw p.error;
      if (s.error) throw s.error;
      setPlans(p.data || []);
      setSubs(s.data || []);
      setSetupError(false);
    } catch (e) {
      console.error('Erro ao carregar assinaturas:', e);
      setSetupError(true);
    } finally { setLoading(false); }
  }, [sb, barberId, isGuest]);

  useEffect(() => { load(); }, [load]);

  // ── Moeda ──
  const coinNum = Number(String(coinInput).replace(',', '.'));
  const coinValid = coinNum > 0;
  const currentCoin = Number(user?.coin_value) || 0;
  const ticketPct = coinValid && avgTicket > 0 ? (coinNum / avgTicket) * 100 : null;

  const saveCoin = async () => {
    if (!coinValid) { alert('Digite um valor maior que zero. Ex: 0,50'); return; }
    setSavingCoin(true);
    try {
      if (!isGuest) {
        const { error } = await sb.from('profiles').update({ coin_value: coinNum }).eq('id', user.id);
        if (error) { alert('Erro ao salvar: ' + error.message + '\n\nConfira se você rodou o SQL da fidelidade (coluna coin_value).'); return; }
      }
      onUpdateProfile({ ...user, coin_value: coinNum });
      alert(`Pronto! Cada moeda agora vale ${fmtBRL(coinNum)}.`);
    } finally { setSavingCoin(false); }
  };

  // ── Planos ──
  const createPlan = async () => {
    if (isGuest) { alert('Crie sua conta para criar planos de assinatura.'); return; }
    const price = Number(String(planForm.price).replace(',', '.'));
    const uses = parseInt(planForm.uses, 10);
    const coins = parseInt(planForm.coins, 10);
    if (!planForm.name.trim() || !(price > 0)) { alert('Informe o nome e o valor mensal do plano.'); return; }
    setBusyId('plan');
    const { data, error } = await sb.from('subscription_plans').insert({
      barber_id: barberId, name: planForm.name.trim(), price,
      uses_per_month: isNaN(uses) ? 0 : Math.max(0, uses),
      coins_per_use: isNaN(coins) ? 1 : Math.max(0, coins),
      active: true,
    }).select().single();
    setBusyId(null);
    if (error) { alert('Erro ao criar plano: ' + error.message); return; }
    setPlans(prev => [data, ...prev]);
    setPlanForm({ name: '', price: '', uses: '4', coins: '1' });
    setShowPlanForm(false);
  };

  const togglePlan = async (p) => {
    setPlans(prev => prev.map(x => x.id === p.id ? { ...x, active: !x.active } : x));
    const { error } = await sb.from('subscription_plans').update({ active: !p.active }).eq('id', p.id);
    if (error) { alert('Erro: ' + error.message); load(); }
  };

  const deletePlan = async (p) => {
    if (!window.confirm(`Excluir o plano "${p.name}"? Quem já assina continua com as condições atuais.`)) return;
    const { error } = await sb.from('subscription_plans').delete().eq('id', p.id);
    if (error) { alert('Erro: ' + error.message); return; }
    setPlans(prev => prev.filter(x => x.id !== p.id));
  };

  // ── Assinantes ──
  const pickClient = (key) => {
    if (!key) { setSubForm(f => ({ ...f, clientKey: '', name: '', phone: '' })); return; }
    const c = clients[Number(key)];
    if (!c) return;
    setSubForm(f => ({ ...f, clientKey: key, name: c.name || '', phone: c.phone ? loyMask(c.phone) : '' }));
  };

  const createSub = async () => {
    if (isGuest) { alert('Crie sua conta para cadastrar assinantes.'); return; }
    const plan = plans.find(p => p.id === subForm.planId);
    const name = subForm.name.trim();
    const digits = loyDigits(subForm.phone);
    if (!plan || !name) { alert('Escolha o plano e informe o nome do cliente.'); return; }
    setBusyId('sub');
    try {
      // Se o cliente já tem conta no app, liga a assinatura a ele (para usar na tela do cliente depois)
      let clientId = null;
      if (digits) {
        try {
          const { data: cp } = await sb.from('profiles').select('id').eq('role', 'client').eq('phone', digits).maybeSingle();
          if (cp?.id) clientId = String(cp.id);
        } catch (_) {}
      }
      const { data, error } = await sb.from('subscriptions').insert({
        barber_id: barberId, plan_id: plan.id, client_id: clientId,
        client_name: name, client_phone: digits || null,
        plan_name: plan.name, price: plan.price,
        uses_per_month: plan.uses_per_month, coins_per_use: plan.coins_per_use,
        status: 'ativa', started_at: today, renews_at: addDaysISO(today, 30),
        uses_in_cycle: 0, total_uses: 0, coins_earned: 0,
      }).select().single();
      if (error) throw error;
      setSubs(prev => [data, ...prev]);
      setSubForm({ planId: '', name: '', phone: '', clientKey: '' });
      setShowSubForm(false);
    } catch (e) { alert('Erro ao cadastrar assinante: ' + (e?.message || 'tente novamente.')); }
    finally { setBusyId(null); }
  };

  const patchSub = async (s, patch) => {
    setSubs(prev => prev.map(x => x.id === s.id ? { ...x, ...patch } : x));
    const { error } = await sb.from('subscriptions').update(patch).eq('id', s.id);
    if (error) { alert('Erro: ' + error.message); load(); return false; }
    return true;
  };

  const toggleExpand = async (s, force = false) => {
    const next = !force && expanded === s.id ? null : s.id;
    setExpanded(next);
    if (next && (force || !usesLog[s.id])) {
      const { data } = await sb.from('subscription_uses').select('*').eq('subscription_id', s.id).order('used_at', { ascending: false }).limit(10);
      setUsesLog(prev => ({ ...prev, [s.id]: data || [] }));
    }
  };

  const registerUse = async (s) => {
    if (s.status !== 'ativa') return;
    const limited = Number(s.uses_per_month) > 0;
    if (limited && s.uses_in_cycle >= s.uses_per_month) { alert('O limite de usos deste ciclo já foi atingido. Renove a assinatura.'); return; }
    const coins = Number(s.coins_per_use) || 0;
    setBusyId(s.id);
    const ok = await patchSub(s, {
      uses_in_cycle: s.uses_in_cycle + 1,
      total_uses: s.total_uses + 1,
      coins_earned: (s.coins_earned || 0) + coins,
    });
    if (ok) {
      await sb.from('subscription_uses').insert({ subscription_id: s.id, barber_id: barberId, coins });
      setUsesLog(prev => { const n = { ...prev }; delete n[s.id]; return n; });
      if (expanded === s.id) toggleExpand(s, true);
    }
    setBusyId(null);
  };

  const renewSub = async (s) => {
    const base = s.renews_at && s.renews_at > today ? s.renews_at : today;
    setBusyId(s.id);
    await patchSub(s, { uses_in_cycle: 0, renews_at: addDaysISO(base, 30), status: 'ativa' });
    setBusyId(null);
  };

  const deleteSub = async (s) => {
    if (!window.confirm(`Excluir a assinatura de ${s.client_name}? O histórico de usos também será apagado.`)) return;
    const { error } = await sb.from('subscriptions').delete().eq('id', s.id);
    if (error) { alert('Erro: ' + error.message); return; }
    setSubs(prev => prev.filter(x => x.id !== s.id));
  };

  const sendReminder = (s) => {
    const fone = loyDigits(s.client_phone || '');
    if (!fone) return;
    const venc = s.renews_at ? s.renews_at.split('-').reverse().join('/') : '';
    const msg = encodeURIComponent(`Olá ${s.client_name}! 👋 Sua assinatura "${s.plan_name}" ${s.renews_at && s.renews_at < today ? 'venceu' : 'vence'} em ${venc}. Quer renovar para continuar aproveitando? ✂️`);
    window.open(`https://wa.me/55${fone}?text=${msg}`, '_blank');
  };

  // ── Derivados ──
  const isOverdue = (s) => s.status === 'ativa' && s.renews_at && s.renews_at < today;
  const isDueSoon = (s) => s.status === 'ativa' && s.renews_at && s.renews_at >= today && s.renews_at <= addDaysISO(today, 3);
  const activeSubs = subs.filter(s => s.status === 'ativa');
  const mrr = activeSubs.reduce((a, s) => a + Number(s.price || 0), 0);
  const totalUsesAll = subs.reduce((a, s) => a + Number(s.total_uses || 0), 0);
  const totalCoinsAll = subs.reduce((a, s) => a + Number(s.coins_earned || 0), 0);
  const overdueCount = subs.filter(isOverdue).length;
  const activePlans = plans.filter(p => p.active);

  const filtered = subs.filter(s => {
    if (filter === 'ativa' && !(s.status === 'ativa' && !isOverdue(s))) return false;
    if (filter === 'vencida' && !isOverdue(s)) return false;
    if (filter === 'inativa' && (s.status === 'ativa' || s.status === 'pendente')) return false;
    if (filter === 'pendente' && s.status !== 'pendente') return false;
    if (search.trim() && !(s.client_name || '').toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const filters = [
    { id: 'todos', l: 'Todos', n: subs.length },
    { id: 'pendente', l: 'Pedidos', n: subs.filter(s => s.status === 'pendente').length },
    { id: 'ativa', l: 'Ativos', n: subs.filter(s => s.status === 'ativa' && !isOverdue(s)).length },
    { id: 'vencida', l: 'Vencidos', n: overdueCount },
    { id: 'inativa', l: 'Inativos', n: subs.filter(s => s.status !== 'ativa').length },
  ];

  const renderSub = (s) => {
    const limited = Number(s.uses_per_month) > 0;
    const pct = limited ? Math.min(100, (s.uses_in_cycle / s.uses_per_month) * 100) : 0;
    const overdue = isOverdue(s);
    const soon = isDueSoon(s);
    const st = overdue ? { l: 'Vencida', c: 'bg-red-100 text-red-600' } : (SUB_STATUS[s.status] || SUB_STATUS.ativa);
    const limitReached = limited && s.uses_in_cycle >= s.uses_per_month;
    const phone = loyDigits(s.client_phone || '');
    const open = expanded === s.id;
    const log = usesLog[s.id];

    return (
      <div key={s.id} className={`bg-white rounded-2xl border shadow-sm p-4 border-l-4 ${overdue ? 'border-slate-100 border-l-red-500' : s.status === 'ativa' ? 'border-slate-100 border-l-purple-500' : 'border-slate-100 border-l-slate-300'}`}>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <p className="font-black text-slate-900 text-sm truncate" style={dk}>{s.client_name}</p>
            <p className="text-[10px] text-purple-600 font-bold truncate">{s.plan_name} · {fmtBRL(s.price)}/mês</p>
            {s.client_id && <p className="text-[9px] text-blue-500 font-bold mt-0.5">📱 Tem conta no app</p>}
          </div>
          <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase flex-shrink-0 ${st.c}`}>{st.l}</span>
        </div>

        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold text-slate-500">Usos neste ciclo</span>
            <span className="text-[10px] font-black text-slate-900" style={dk}>{limited ? `${s.uses_in_cycle}/${s.uses_per_month}` : `${s.uses_in_cycle} · ilimitado`}</span>
          </div>
          {limited && (
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${limitReached ? 'bg-red-400' : 'bg-gradient-to-r from-purple-400 to-purple-600'}`} style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
            <p className="text-sm font-black" style={{ color: '#0f172a' }}>{s.total_uses || 0}</p>
            <p className="text-[8px] font-bold text-slate-400 uppercase">Usos total</p>
          </div>
          <div className="bg-amber-50 rounded-xl p-2 text-center border border-amber-100">
            <p className="text-sm font-black text-amber-600">🪙 {s.coins_earned || 0}</p>
            <p className="text-[8px] font-bold text-amber-600 uppercase">Moedas</p>
          </div>
          <div className={`rounded-xl p-2 text-center border ${overdue ? 'bg-red-50 border-red-100' : soon ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-100'}`}>
            <p className="text-sm font-black" style={{ color: overdue ? '#ef4444' : '#0f172a' }}>{s.renews_at ? s.renews_at.split('-').reverse().slice(0, 2).join('/') : '—'}</p>
            <p className="text-[8px] font-bold text-slate-400 uppercase">{overdue ? 'Venceu' : 'Renova'}</p>
          </div>
        </div>

        {s.status === 'pendente' && (
          <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-[11px] font-black text-blue-700 mb-2">📲 Pedido de assinatura pelo seu link. Combine o pagamento e confirme:</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => patchSub(s, { status: 'cancelada' })} className="py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-black">Recusar</button>
              <button onClick={() => patchSub(s, { status: 'ativa', started_at: today, renews_at: addDaysISO(today, 30), uses_in_cycle: 0 })}
                className="py-2 rounded-lg bg-green-600 text-white text-[11px] font-black">✓ Confirmar</button>
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => registerUse(s)} disabled={busyId === s.id || s.status !== 'ativa' || limitReached}
            className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
            {busyId === s.id ? <Loader2 size={13} className="animate-spin" /> : <Scissors size={13} />}
            {limitReached ? 'Limite atingido' : 'Registrar uso'}
          </button>
          {(overdue || soon || limitReached) && s.status !== 'cancelada' && (
            <button onClick={() => renewSub(s)} disabled={busyId === s.id}
              className="px-3 py-2.5 bg-green-600 text-white rounded-xl text-[11px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all">
              <RefreshCw size={12} /> Renovar
            </button>
          )}
          {phone && (
            <button onClick={() => sendReminder(s)} title="Lembrar no WhatsApp"
              className="px-3 py-2.5 bg-green-50 border border-green-200 text-green-700 rounded-xl active:scale-95 transition-all"><Phone size={14} /></button>
          )}
          <button onClick={() => toggleExpand(s)} className="px-3 py-2.5 bg-slate-100 text-slate-500 rounded-xl active:scale-95 transition-all">
            <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {open && (
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Últimos usos</p>
              {!log ? <p className="text-[11px] text-slate-400">Carregando...</p>
                : log.length === 0 ? <p className="text-[11px] text-slate-400">Nenhum uso registrado ainda.</p>
                : (
                  <div className="space-y-1">
                    {log.map(u => (
                      <div key={u.id} className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-500">{new Date(u.used_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                        {Number(u.coins) > 0 && <span className="font-black text-amber-600">+{u.coins} 🪙</span>}
                      </div>
                    ))}
                  </div>
                )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {s.status === 'ativa'
                ? <button onClick={() => patchSub(s, { status: 'pausada' })} className="px-3 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-black">Pausar</button>
                : <button onClick={() => patchSub(s, { status: 'ativa' })} className="px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg text-[10px] font-black">Reativar</button>}
              {s.status !== 'cancelada' && (
                <button onClick={() => { if (window.confirm(`Cancelar a assinatura de ${s.client_name}?`)) patchSub(s, { status: 'cancelada' }); }}
                  className="px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-[10px] font-black">Cancelar assinatura</button>
              )}
              <button onClick={() => deleteSub(s)} className="px-3 py-2 bg-red-50 text-red-500 rounded-lg text-[10px] font-black ml-auto flex items-center gap-1"><Trash2 size={11} /> Excluir</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-[11px] font-black text-slate-500 uppercase tracking-tight">
        <ArrowLeft size={14} /> Voltar
      </button>

      <div>
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2" style={dk}><Gift size={20} className="text-amber-500" /> Fidelidade e Assinaturas</h2>
        <p className="text-xs text-slate-400 mt-0.5">Faça seu cliente voltar sempre: moedas por atendimento e planos mensais</p>
      </div>

      {isGuest && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-bold">
          ⚠️ Modo demo — crie sua conta para salvar moedas e assinaturas.
        </div>
      )}

      {/* ══ MOEDAS ══ */}
      <section className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-5">
          <p className="text-white font-black text-base mb-1">🪙 Mantenha seus clientes fiéis entregando moedas</p>
          <p className="text-white/90 text-[11px] font-bold leading-snug">
            Cada atendimento confirmado de cliente do app entrega 1 moeda automaticamente. Quanto mais ele volta, mais moedas junta — e troca por cortes.
          </p>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="font-black text-slate-900 text-sm mb-0.5" style={dk}>Quanto você quer que valha cada moeda?</p>
            <p className="text-[10px] text-slate-400 font-bold">
              {currentCoin > 0 ? `Valor atual: ${fmtBRL(currentCoin)} por moeda` : 'Você ainda não definiu. Escolha um valor para ativar.'}
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {LOYALTY_COIN_PRESETS.map(v => {
              const on = coinValid && Math.abs(coinNum - v) < 0.001;
              return (
                <button key={v} onClick={() => setCoinInput(String(v).replace('.', ','))}
                  className={`py-3 rounded-xl text-xs font-black border-2 transition-all active:scale-95 ${on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}>
                  {fmtBRL(v)}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">R$</span>
              <input type="text" inputMode="decimal" value={coinInput}
                onChange={e => setCoinInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                placeholder="Outro valor (ex: 0,75)"
                className="w-full pl-9 pr-3 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-black text-slate-900 outline-none focus:border-amber-400" />
            </div>
            <button onClick={saveCoin} disabled={savingCoin || !coinValid}
              className="px-5 bg-amber-500 text-white rounded-xl text-xs font-black active:scale-95 transition-all disabled:opacity-40 flex items-center gap-1.5">
              {savingCoin ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Salvar
            </button>
          </div>

          {coinValid && (
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-amber-800">• 1 atendimento = 1 moeda = <b>{fmtBRL(coinNum)}</b></p>
              <p className="text-[11px] font-bold text-amber-800">• {LOYALTY_REDEEM_COINS} moedas = <b>{fmtBRL(coinNum * LOYALTY_REDEEM_COINS)}</b> de desconto no corte</p>
              {ticketPct !== null && (
                <p className="text-[11px] font-bold text-amber-800">• Isso devolve ≈ <b>{ticketPct.toFixed(1).replace('.', ',')}%</b> do seu ticket médio ({fmtBRL(avgTicket)})</p>
              )}
              <p className="text-[10px] text-amber-600 pt-1">Dica: programas de fidelidade costumam manter clientes em sua base.</p>
            </div>
          )}
        </div>
      </section>

      {/* ══ ASSINATURAS ══ */}
      {setupError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl">
          <p className="text-xs font-black text-red-600 mb-1">As tabelas de assinatura ainda não existem no Supabase</p>
          <p className="text-[11px] text-red-500">Rode o arquivo <b>supabase_fidelidade.sql</b> no SQL Editor do Supabase e abra esta tela de novo.</p>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-black text-slate-900 text-sm flex items-center gap-2" style={dk}><Award size={16} className="text-purple-600" /> Assinaturas</h3>
            <p className="text-[10px] text-slate-400 font-bold mt-0.5">Receita fixa todo mês com clientes que assinam</p>
          </div>
          {loading && <Loader2 size={16} className="animate-spin text-slate-300" />}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900 text-white rounded-2xl p-3.5">
            <p className="text-[9px] text-slate-400 font-bold uppercase">Receita mensal</p>
            <p className="text-lg font-black">{fmtBRL(mrr)}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
            <p className="text-[9px] text-slate-400 font-bold uppercase">Assinantes ativos</p>
            <p className="text-lg font-black text-slate-900" style={dk}>{activeSubs.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
            <p className="text-[9px] text-slate-400 font-bold uppercase">Usos registrados</p>
            <p className="text-lg font-black text-slate-900" style={dk}>{totalUsesAll}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
            <p className="text-[9px] text-slate-400 font-bold uppercase">Moedas geradas</p>
            <p className="text-lg font-black text-amber-600">🪙 {totalCoinsAll}</p>
          </div>
        </div>

        {overdueCount > 0 && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
            <AlertCircle size={15} className="text-red-500 flex-shrink-0" />
            <p className="text-[11px] font-bold text-red-600">{overdueCount} {overdueCount === 1 ? 'assinatura vencida' : 'assinaturas vencidas'} — renove ou lembre o cliente.</p>
          </div>
        )}

        {/* Planos */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-black text-slate-900 text-sm" style={dk}>Meus planos</h4>
            <button onClick={() => setShowPlanForm(v => !v)}
              className={`p-2 rounded-xl transition-all ${showPlanForm ? 'bg-red-50 text-red-500' : 'bg-purple-50 text-purple-600'}`}>
              {showPlanForm ? <X size={16} /> : <Plus size={16} />}
            </button>
          </div>

          {showPlanForm && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 mb-4">
              <div className="flex gap-2 flex-wrap">
                {PLAN_TEMPLATES.map(t => (
                  <button key={t.name} onClick={() => setPlanForm(t)}
                    className="px-3 py-1.5 bg-white border border-purple-200 text-purple-600 rounded-full text-[10px] font-black active:scale-95">✨ {t.name}</button>
                ))}
              </div>
              <input type="text" value={planForm.name} onChange={e => setPlanForm(f => ({ ...f, name: e.target.value }))} placeholder="Nome do plano (ex: Clube do Corte)"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Valor/mês</label>
                  <input type="text" inputMode="decimal" value={planForm.price} onChange={e => setPlanForm(f => ({ ...f, price: e.target.value.replace(/[^0-9.,]/g, '') }))} placeholder="120"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Usos/mês</label>
                  <input type="text" inputMode="numeric" value={planForm.uses} onChange={e => setPlanForm(f => ({ ...f, uses: e.target.value.replace(/\D/g, '') }))} placeholder="4"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Moedas/uso</label>
                  <input type="text" inputMode="numeric" value={planForm.coins} onChange={e => setPlanForm(f => ({ ...f, coins: e.target.value.replace(/\D/g, '') }))} placeholder="1"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
                </div>
              </div>
              <p className="text-[10px] text-slate-400 font-bold">Usos/mês = 0 significa ilimitado. Moedas/uso é quanto o assinante ganha a cada vez que usa.</p>
              <button onClick={createPlan} disabled={busyId === 'plan'}
                className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {busyId === 'plan' ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Criar plano
              </button>
            </div>
          )}

          {plans.length === 0 ? (
            <p className="text-[11px] text-slate-400 text-center py-4">Nenhum plano ainda. Toque no + para criar o primeiro.</p>
          ) : (
            <div className="space-y-2">
              {plans.map(p => {
                const n = subs.filter(s => s.plan_id === p.id && s.status === 'ativa').length;
                return (
                  <div key={p.id} className={`flex items-center gap-3 p-3 rounded-2xl border ${p.active ? 'bg-purple-50 border-purple-100' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-sm truncate" style={{ color: '#0f172a' }}>{p.name}</p>
                      <p className="text-[10px] text-slate-500 font-bold">
                        {fmtBRL(p.price)}/mês · {Number(p.uses_per_month) > 0 ? `${p.uses_per_month} usos` : 'ilimitado'} · {p.coins_per_use || 0} 🪙/uso · {n} {n === 1 ? 'assinante' : 'assinantes'}
                      </p>
                    </div>
                    <button onClick={() => togglePlan(p)} className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black ${p.active ? 'bg-white text-slate-500 border border-slate-200' : 'bg-green-600 text-white'}`}>{p.active ? 'Arquivar' : 'Ativar'}</button>
                    <button onClick={() => deletePlan(p)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 size={14} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Novo assinante */}
        <button onClick={() => { if (activePlans.length === 0) { alert('Crie um plano primeiro (botão + em "Meus planos").'); return; } setShowSubForm(v => !v); }}
          className="w-full py-3.5 bg-slate-900 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg">
          {showSubForm ? <><X size={16} /> Fechar</> : <><UserPlus size={16} /> Novo assinante</>}
        </button>

        {showSubForm && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Plano</label>
              <select value={subForm.planId} onChange={e => setSubForm(f => ({ ...f, planId: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-purple-400">
                <option value="">Escolha o plano</option>
                {activePlans.map(p => <option key={p.id} value={p.id}>{p.name} — {fmtBRL(p.price)}/mês</option>)}
              </select>
            </div>
            {clients.length > 0 && (
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Escolher de "Meus Clientes"</label>
                <select value={subForm.clientKey} onChange={e => pickClient(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-purple-400">
                  <option value="">Outro cliente (digitar abaixo)</option>
                  {clients.map((c, i) => <option key={i} value={i}>{c.name || 'Cliente'}{c.count ? ` · ${c.count} visita${c.count > 1 ? 's' : ''}` : ''}</option>)}
                </select>
              </div>
            )}
            <input type="text" value={subForm.name} onChange={e => setSubForm(f => ({ ...f, name: e.target.value, clientKey: '' }))} placeholder="Nome do cliente"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
            <input type="tel" value={subForm.phone} onChange={e => setSubForm(f => ({ ...f, phone: loyMask(e.target.value) }))} placeholder="WhatsApp (41) 99999-9999"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-400" />
            <button onClick={createSub} disabled={busyId === 'sub'}
              className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {busyId === 'sub' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Cadastrar assinante
            </button>
            <p className="text-[10px] text-slate-400 font-bold">O ciclo começa hoje e renova em 30 dias. Se o cliente já tem conta no app, a assinatura fica ligada a ele.</p>
          </div>
        )}

        {/* Lista de assinantes */}
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {filters.map(f => (
              <button key={f.id} onClick={() => setFilter(f.id)}
                className={`flex-shrink-0 px-3 py-2 rounded-xl text-[10px] font-black transition-all ${filter === f.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-500'}`}>
                {f.l} · {f.n}
              </button>
            ))}
          </div>
          {subs.length > 3 && (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar assinante pelo nome"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-purple-400" />
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="py-10 text-center bg-slate-50 border border-slate-100 rounded-2xl">
              <p className="text-slate-400 text-sm">{subs.length === 0 ? 'Nenhum assinante ainda.' : 'Nenhum assinante nesse filtro.'}</p>
              {subs.length === 0 && <p className="text-[10px] text-slate-300 mt-1">Crie um plano e cadastre seu primeiro assinante.</p>}
            </div>
          ) : filtered.map(renderSub)}
        </div>
      </section>
    </div>
  );
};

const AVISO_TITULO_MAX = 50;
const AVISO_MENSAGEM_MAX = 140;

const BarberBroadcastCard = ({ me, isGuest }) => {
  const [status, setStatus] = useState(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadStatus = async () => {
    if (isGuest || !me?.id) return;
    try {
      const { data } = await supabase.functions.invoke('send-push', { body: { mode: 'barber_status', barber_id: me.id, barber_password: me.password || '' } });
      if (data && !data.error) setStatus(data);
    } catch (_) {}
  };
  useEffect(() => { loadStatus(); }, [me?.id]);

  const liberaTexto = status?.liberaEm ? new Date(status.liberaEm).toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const bloqueado = !!status?.motivoBloqueio;
  const esgotado = status && status.restantes <= 0;
  const podeEnviar = !isGuest && status && !bloqueado && !esgotado && title.trim() && message.trim() && !sending;

  const handleSend = async () => {
    if (!podeEnviar) return;
    if (!window.confirm('Enviar este aviso agora para todos os seus clientes?')) return;
    setSending(true); setFeedback('');
    try {
      const { data, error } = await supabase.functions.invoke('send-push', { body: { mode: 'barber_broadcast', barber_id: me.id, barber_password: me.password || '', title: title.trim(), body: message.trim() } });
      let j = data || {};
      if (error) { try { j = (await error.context?.json?.()) || {}; } catch (_) {} }
      if (j.status) setStatus(j.status);
      if (error || j.error) throw new Error(j.error || error?.message || 'Erro ao enviar');
      const qtd = Number(j.recipients) || 0;
      const cel = Number(j.sent) || 0;
      const comApp = (Number(j.comAndroid) || 0) + (Number(j.comIphone) || 0);
      const erros = j.erros && Object.keys(j.erros).length ? ' · Falhas: ' + Object.entries(j.erros).map(([k, v]) => `${k} (${v})`).join(', ') : '';
      setFeedback(qtd === 0
        ? '✓ Aviso registrado. Você ainda não tem clientes.'
        : `✓ ${qtd} ${qtd === 1 ? 'cliente' : 'clientes'} · ${comApp} com notificação ativada no app · chegou em ${cel} ${cel === 1 ? 'celular' : 'celulares'}${erros}`);
      setTitle(''); setMessage('');
    } catch (e) {
      setFeedback('Erro: ' + e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0"><Bell size={18} className="text-white"/></div>
        <div>
          <h3 className="font-black text-slate-900 text-sm">Aviso para seus clientes</h3>
          <p className="text-[11px] text-slate-500">Chega na hora no celular de quem já agendou com você.</p>
        </div>
      </div>

      {isGuest ? (
        <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">Faça login para enviar avisos.</p>
      ) : !status ? (
        <div className="flex justify-center py-2"><Loader2 size={18} className="animate-spin text-slate-400"/></div>
      ) : status.motivoBloqueio === 'bloqueado' ? (
        <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">Seus avisos foram bloqueados pelo administrador. Fale com o suporte.</p>
      ) : status.motivoBloqueio === 'plano' ? (
        <p className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl p-3">Recurso disponível no plano pago.</p>
      ) : (
        <>
          <div className={`rounded-xl px-4 py-3 text-sm font-black ${esgotado ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
            {esgotado
              ? <>Você usou os {status.limite} avisos desta semana. Libera de novo {liberaTexto}.</>
              : <>Você ainda tem {status.restantes} de {status.limite} avisos esta semana</>}
          </div>
          <div className="rounded-xl px-4 py-3 bg-blue-50 border border-blue-100">
            <p className="text-[11px] font-bold text-blue-800">📲 O aviso vai só para os seus clientes que têm o app instalado e as notificações ligadas.</p>
            {typeof status.alcance === 'number' && (
              <p className="text-[11px] font-black text-blue-900 mt-1">{status.alcance} de {status.clientes || 0} {status.clientes === 1 ? 'cliente vai' : 'clientes vão'} receber agora.</p>
            )}
            <p className="text-[10px] font-bold text-blue-700 mt-1">Dica: na hora do corte, peça para o cliente baixar o app e ativar as notificações.</p>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between mb-1"><span>Título</span><span>{title.length}/{AVISO_TITULO_MAX}</span></label>
            <input type="text" maxLength={AVISO_TITULO_MAX} value={title} onChange={e => setTitle(e.target.value)} disabled={esgotado} placeholder="Ex: Horários livres hoje!"
              className="w-full bg-white border-2 border-slate-200 rounded-xl px-3 py-3 text-sm font-medium outline-none focus:border-orange-500 disabled:opacity-50"/>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between mb-1">
              <span>Mensagem</span>
              <span className={message.length >= AVISO_MENSAGEM_MAX ? 'text-red-500' : ''}>{message.length}/{AVISO_MENSAGEM_MAX}</span>
            </label>
            <textarea rows={3} maxLength={AVISO_MENSAGEM_MAX} value={message} onChange={e => setMessage(e.target.value)} disabled={esgotado} placeholder="Ex: Abri vagas para hoje à tarde. Agende pelo app!"
              className="w-full bg-white border-2 border-slate-200 rounded-xl px-3 py-3 text-sm font-medium outline-none focus:border-orange-500 resize-none disabled:opacity-50"/>
          </div>
          <button onClick={handleSend} disabled={!podeEnviar}
            className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black text-base flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-40">
            {sending ? <Loader2 size={20} className="animate-spin"/> : <><Send size={18}/> {esgotado ? 'Limite da semana atingido' : 'Enviar aviso agora'}</>}
          </button>
        </>
      )}
      {feedback && <p className={`text-xs font-bold ${feedback.startsWith('Erro') ? 'text-red-600' : 'text-green-700'}`}>{feedback}</p>}
    </div>
  );
};

const ClientBroadcastPrefs = ({ user, barbers, appointments }) => {
  const [muted, setMuted] = useState([]);
  const [loading, setLoading] = useState(true);
  const myBarberIds = [...new Set((appointments || []).filter(a => String(a.client_id) === String(user?.id)).map(a => String(a.barber_id)))];
  const myBarbers = (barbers || []).filter(b => myBarberIds.includes(String(b.id)));

  useEffect(() => {
    if (!user?.id || user?.isGuest) { setLoading(false); return; }
    supabase.from('broadcast_mutes').select('barber_id').eq('client_id', String(user.id)).then(({ data }) => {
      setMuted((data || []).map(m => String(m.barber_id)));
      setLoading(false);
    });
  }, [user?.id]);

  const toggle = async (barberId) => {
    const id = String(barberId);
    const isMuted = muted.includes(id);
    setMuted(prev => isMuted ? prev.filter(x => x !== id) : [...prev, id]);
    const { error } = isMuted
      ? await supabase.from('broadcast_mutes').delete().eq('client_id', String(user.id)).eq('barber_id', id)
      : await supabase.from('broadcast_mutes').insert([{ client_id: String(user.id), barber_id: id }]);
    if (error) {
      alert('Erro ao salvar: ' + error.message);
      setMuted(prev => isMuted ? [...prev, id] : prev.filter(x => x !== id));
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center gap-2"><Bell size={18} className="text-orange-500"/><h3 className="font-black text-slate-900 text-sm">Avisos dos profissionais</h3></div>
      <p className="text-[11px] text-slate-500">Escolha de quais profissionais você quer receber avisos no celular.</p>
      {user?.isGuest ? <p className="text-xs text-slate-500">Faça login para configurar.</p>
        : loading ? <div className="flex justify-center py-2"><Loader2 size={18} className="animate-spin text-slate-400"/></div>
        : myBarbers.length === 0 ? <p className="text-xs text-slate-500">Você ainda não agendou com nenhum profissional.</p>
        : myBarbers.map(b => {
          const on = !muted.includes(String(b.id));
          return (
            <div key={b.id} className="flex items-center justify-between gap-3 py-2 border-t border-slate-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">{b.avatar_url ? <img src={b.avatar_url} alt="" className="w-full h-full object-cover"/> : <User size={14} className="text-slate-400"/>}</div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{b.name}</p>
                  <p className={`text-[10px] font-bold ${on ? 'text-green-700' : 'text-slate-500'}`}>{on ? 'Avisos ligados' : 'Avisos desligados'}</p>
                </div>
              </div>
              <button onClick={() => toggle(b.id)} className={`w-12 h-6 rounded-full p-1 transition-colors flex-shrink-0 ${on ? 'bg-green-500' : 'bg-slate-300'}`}>
                <span className={`block w-4 h-4 bg-white rounded-full transition-transform ${on ? 'translate-x-6' : 'translate-x-0'}`}/>
              </button>
            </div>
          );
        })}
    </div>
  );
};

const BarberDashboard = ({ user, appointments, onUpdateStatus, onLogout, onUpdateProfile, supabase: sb, isGuestBarber, isDark, onToggleDark }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [isPaying, setIsPaying] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const today = new Date();
  const [configCalYear, setConfigCalYear] = useState(today.getFullYear());
  const [selectedDateConfig, setSelectedDateConfig] = useState(localISO(today));
  const [configCalMonth, setConfigCalMonth] = useState(today.getMonth());
  const [showAllPending, setShowAllPending] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualSlotTarget, setManualSlotTarget] = useState(null);
  const [manualName, setManualName] = useState('');
  const [manualValue, setManualValue] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcDuration, setNewSvcDuration] = useState('45min');
  const [showAddCustomSvc, setShowAddCustomSvc] = useState(false);
  const [showClientHistory, setShowClientHistory] = useState(false);
  const [noShowLocal, setNoShowLocal] = useState(() => new Set());
  const [showFullAgenda, setShowFullAgenda] = useState(false);
  const [focusComandaId, setFocusComandaId] = useState(null);

  const [dayModalDate, setDayModalDate] = useState(null);
  const pressTimer = useRef(null);
  const longPressFired = useRef(false);

  // Estado de confirmação de exclusão escondida
  const [deleteClickCount, setDeleteClickCount] = useState(0);
  const [showHiddenDelete, setShowHiddenDelete] = useState(false);

  // Texto branco no modo noite (nomes e títulos que ficavam escuros em cima do fundo escuro)
  const dk = isDark ? { color: '#ffffff' } : undefined;

  const [guestBarberState, setGuestBarberState] = useState({
    ...user, name: 'Profissional Demo', plano_ativo: false, is_visible: false,
    my_services: [], available_slots: {}, manual_appointments: [], appointment_duration: '30min',
    address: '', avatar_url: '', work_photos: [], custom_services: [], bio: '',
  });

  const effectiveUser = isGuestBarber ? guestBarberState : user;
  const effectiveOnUpdateProfile = isGuestBarber ? setGuestBarberState : onUpdateProfile;
  const [unreadChats, reloadUnreadChats] = useUnreadChats(effectiveUser?.id, 'barber', isGuestBarber);
  const [pendingSubCount, setPendingSubCount] = useState(0);
  const loadPendingSubs = useCallback(async () => {
    if (!effectiveUser?.id || isGuestBarber) return;
    const { count } = await sb.from('subscriptions').select('id', { count: 'exact', head: true }).eq('barber_id', effectiveUser.id).eq('status', 'pendente');
    setPendingSubCount(count || 0);
  }, [effectiveUser?.id, isGuestBarber]);
  useEffect(() => {
    loadPendingSubs();
    if (!effectiveUser?.id || isGuestBarber) return;
    const ch = sb.channel(`subs-pend-${effectiveUser.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscriptions', filter: `barber_id=eq.${effectiveUser.id}` }, loadPendingSubs)
      .subscribe();
    const onVis = () => { if (!document.hidden) loadPendingSubs(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { sb.removeChannel(ch); document.removeEventListener('visibilitychange', onVis); };
  }, [loadPendingSubs]);
  const pastClients = useMemo(() => {
    const map = new Map();
    (appointments || []).forEach(a => {
      if (!a.client_id || String(a.barber_id) !== String(effectiveUser?.id)) return;
      const k = String(a.client_id);
      if (!map.has(k)) map.set(k, { id: a.client_id, name: a.client_name, phone: a.phone, lastDate: a.date });
      else if ((a.date || '') > (map.get(k).lastDate || '')) map.get(k).lastDate = a.date;
    });
    return [...map.values()].sort((x, y) => String(y.lastDate || '').localeCompare(String(x.lastDate || '')));
  }, [appointments, effectiveUser?.id]);
  useEffect(() => {
    if (user?.id && !isGuestBarber && !user?.isGuest) setupPushNotifications(user.id);
  }, [user?.id, isGuestBarber]);

  const [tempBio, setTempBio] = useState(effectiveUser?.bio || '');
  const [tempName, setTempName] = useState(effectiveUser?.name || '');
  const [nameSaved, setNameSaved] = useState(false);
  const [tempAddress, setTempAddress] = useState(effectiveUser?.address || '');

  const appointmentDuration = effectiveUser.appointment_duration || '30min';
  const filteredTimeSlots = appointmentDuration === '1h' ? GLOBAL_TIME_SLOTS.filter(s => s.endsWith(':00')) : GLOBAL_TIME_SLOTS;
  const isContApp = (a) => typeof a.service_name === 'string' && a.service_name.endsWith(' (continuação)');
  const _tm = (t) => { const [h, m] = String(t || '00:00').split(':').map(Number); return h * 60 + m; };
  const _step = GLOBAL_TIME_SLOTS.length > 1 ? (_tm(GLOBAL_TIME_SLOTS[1]) - _tm(GLOBAL_TIME_SLOTS[0])) || 30 : 30;

  // Devolve o atendimento principal + as linhas de continuação dele (mesmo cliente, mesma data, horários seguidos)
  const getBlocks = (main, pool) => {
    const blocks = [main];
    if (!main.time) return blocks;
    const conts = pool.filter(isContApp);
    const used = new Set();
    let last = main;
    while (true) {
      const next = conts.find(c => !used.has(c.id) && c.time && c.date === main.date && c.client_name === main.client_name && _tm(c.time) - _tm(last.time) === _step);
      if (!next) break;
      used.add(next.id);
      blocks.push(next);
      last = next;
    }
    return blocks;
  };

  const myAppointments = (appointments || []).filter(a => String(a.barber_id || a.barberId) === String(effectiveUser.id) && a.status !== 'rejected');
  const pendingAll = myAppointments.filter(a => a.status === 'pending').sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
  const pending = pendingAll.filter(a => !isContApp(a));
  const confirmedAll = myAppointments.filter(a => a.status === 'confirmed');
  const confirmed = confirmedAll.filter(a => !isContApp(a));
  const manualAppointments = effectiveUser.manual_appointments || [];
  const allAppointments = [...confirmed, ...manualAppointments].sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
  const allAppointmentsFull = [...confirmedAll, ...manualAppointments].sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
  const revenue = confirmed.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);
  const clientAvatars = useClientAvatars([...confirmed, ...pending].map(a => a.client_id));
  const noShowCounts = useMemo(() => {
    const m = {};
    confirmed.forEach(a => { if (a.no_show || noShowLocal.has(a.id)) { const k = clientKeyOf(a); m[k] = (m[k] || 0) + 1; } });
    return m;
  }, [confirmed, noShowLocal]);
  const markNoShow = async (app) => {
    if (!window.confirm(`Marcar que ${app.client_name || 'o cliente'} não veio às ${app.time}?\n\nSó você e outros profissionais veem as faltas.`)) return;
    setNoShowLocal(prev => { const n = new Set(prev); n.add(app.id); return n; });
    if (!isGuestBarber) await sb.from('appointments').update({ no_show: true }).eq('id', app.id);
  };
  const dedupedPending = pending.filter((app, index, self) => index === self.findIndex(t => t.id === app.id));
  const pendingToShow = showAllPending ? dedupedPending : dedupedPending.slice(0, 3);
  const totalAppointmentsForGoal = confirmed.length + manualAppointments.length;

  // ── Fidelidade: valor da moeda e ticket médio ──
  const coinValue = Number(effectiveUser.coin_value) || 0;
  const pricedAppointments = [...confirmed, ...manualAppointments].filter(a => Number(a.price) > 0);
  const avgTicket = pricedAppointments.length
    ? pricedAppointments.reduce((s, a) => s + Number(a.price), 0) / pricedAppointments.length
    : 0;

  const uniqueClients = useMemo(() => {
    const map = {};
    [...confirmed, ...manualAppointments].forEach(a => {
      const phone = (a.phone || '').replace(/\D/g, '');
      const name = a.client_name || a.client || '';
      const key = phone || name;
      if (!key) return;
      if (!map[key]) map[key] = { name, phone, count: 0, lastDate: '', services: [] };
      map[key].count++;
      if (!map[key].lastDate || a.date > map[key].lastDate) map[key].lastDate = a.date;
      const svcName = a.service_name || a.service || '';
      if (svcName && !map[key].services.includes(svcName)) map[key].services.push(svcName);
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [confirmed, manualAppointments]);

  const daysInConfigMonth = getDaysInMonth(configCalYear, configCalMonth);

  const currentMonthIndex = today.getFullYear() * 12 + today.getMonth();
  const configMonthIndex = configCalYear * 12 + configCalMonth;
  const isPastMonth = configMonthIndex < currentMonthIndex;
  const isPrevConfigDisabled = configMonthIndex <= currentMonthIndex - 12; // volta até 12 meses

  const goToMonth = (d) => {
    setConfigCalYear(d.getFullYear());
    setConfigCalMonth(d.getMonth());
    const isCurrent = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
    setSelectedDateConfig(isCurrent ? localISO(today) : formatDate(d.getFullYear(), d.getMonth(), 1));
  };
  const goConfigPrev = () => { if (!isPrevConfigDisabled) goToMonth(new Date(configCalYear, configCalMonth - 1, 1)); };
  const goConfigNext = () => goToMonth(new Date(configCalYear, configCalMonth + 1, 1));

  const slotsForSelectedDay = effectiveUser.available_slots?.[selectedDateConfig] || [];

  const setSlotAvailability = async (date, slot, makeAvailable) => {
    const currentSlots = effectiveUser.available_slots || {};
    const slotsForDay = currentSlots[date] || [];
    let newSlots;
    if (makeAvailable) { if (!slotsForDay.includes(slot)) newSlots = [...slotsForDay, slot].sort(); else return; }
    else { if (slotsForDay.includes(slot)) newSlots = slotsForDay.filter(s => s !== slot); else return; }
    const updatedAvailableSlots = { ...currentSlots, [date]: newSlots };
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updatedAvailableSlots });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: updatedAvailableSlots }).eq('id', effectiveUser.id);
      if (error) console.error("Erro ao salvar horários:", error.message);
    }
  };

  // Abre/fecha VÁRIOS horários do mesmo dia de uma vez (evita uma chamada sobrescrever a outra)
  const setSlotsAvailability = async (date, times, makeAvailable) => {
    const currentSlots = effectiveUser.available_slots || {};
    let day = [...(currentSlots[date] || [])];
    times.forEach(t => {
      if (makeAvailable) { if (!day.includes(t)) day.push(t); }
      else day = day.filter(s => s !== t);
    });
    day.sort();
    const updated = { ...currentSlots, [date]: day };
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updated });
    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: updated }).eq('id', effectiveUser.id);
      if (error) console.error('Erro ao salvar horários:', error.message);
    }
  };

  const toggleSlotForDate = async (date, slot) => {
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    const slotsForDay = [...(currentSlots[date] || [])];
    const isAvailable = slotsForDay.includes(slot);

    // Um toque: abre se estiver fechado, fecha se estiver aberto
    const updatedDaySlots = isAvailable
      ? slotsForDay.filter(s => s !== slot)
      : [...slotsForDay, slot].sort();

    const updatedSlots = { ...currentSlots, [date]: updatedDaySlots };
    const filteredManual = (effectiveUser.manual_appointments || [])
      .filter(a => !(a.date === date && a.time === slot));

    effectiveOnUpdateProfile({
      ...effectiveUser,
      available_slots: updatedSlots,
      manual_appointments: filteredManual,
    });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles')
        .update({ available_slots: updatedSlots, manual_appointments: filteredManual })
        .eq('id', effectiveUser.id);
      if (error) console.error('Erro ao salvar horário:', error.message);
    }
  };

  const getDayAppointments = (date) =>
    allAppointments
      .filter(a => a.date === date)
      .filter((a, i, self) => i === self.findIndex(t => t.id === a.id))
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  // Horários já ocupados naquela data
  const getBookedTimes = (date) => getDayAppointments(date).map(a => a.time);

  // Vagas realmente livres do dia (abertas e sem cliente)
  const freeSlotsCount = (date) => {
    const abertos = effectiveUser.available_slots?.[date] || [];
    const ocupados = getBookedTimes(date);
    return abertos.filter(s => !ocupados.includes(s)).length;
  };

  const bookedForSelected = getBookedTimes(selectedDateConfig);
  const freeForSelected = slotsForSelectedDay.filter(s => !bookedForSelected.includes(s));

  // Long press no dia do calendário
  const startDayPress = (fullDate) => {
    longPressFired.current = false;
    clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      setDayModalDate(fullDate);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 450);
  };
  const endDayPress = () => clearTimeout(pressTimer.current);
  const handleDayClick = (fullDate) => {
    if (longPressFired.current) { longPressFired.current = false; return; }
    setSelectedDateConfig(fullDate);
  };

  const cancelAppointmentQuick = async (app) => {
    if (isGuestBarber) {
      const filtered = (effectiveUser.manual_appointments || []).filter(m => m.id !== app.id);
      effectiveOnUpdateProfile({ ...effectiveUser, manual_appointments: filtered });
      return;
    }

    const blocks = app.isManual ? [app] : getBlocks(app, allAppointmentsFull);
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    const slotsForDay = [...(currentSlots[app.date] || [])];
    blocks.forEach(b => { if (b.time && !slotsForDay.includes(b.time)) slotsForDay.push(b.time); });
    slotsForDay.sort();
    const updatedSlots = { ...currentSlots, [app.date]: slotsForDay };

    if (app.isManual) {
      const filteredManual = (effectiveUser.manual_appointments || []).filter(m => m.id !== app.id);
      effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updatedSlots, manual_appointments: filteredManual });
      const { error } = await sb.from('profiles')
        .update({ available_slots: updatedSlots, manual_appointments: filteredManual })
        .eq('id', effectiveUser.id);
      if (error) console.error('Erro ao cancelar reserva manual:', error.message);
    } else {
      effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updatedSlots });
      const { error } = await sb.from('profiles')
        .update({ available_slots: updatedSlots })
        .eq('id', effectiveUser.id);
      if (error) console.error('Erro ao liberar horário:', error.message);
      for (const b of blocks) await onUpdateStatus(b.id, 'rejected');
    }
  };

  const handleManualBookingConfirm = async (saveWithClient) => {
    if (!manualSlotTarget) return;
    const { date, slot } = manualSlotTarget;
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    const slotsForDay = [...(currentSlots[date] || [])];
    const updatedDaySlots = slotsForDay.filter(s => s !== slot);
    if (saveWithClient && manualName.trim() !== '') {
      const newManualApp = { id: `manual-${Date.now()}`, client: manualName.trim(), date, time: slot, price: Number(manualValue) || 0, status: 'confirmed', isManual: true };
      const updatedManualApps = [...(effectiveUser.manual_appointments || []), newManualApp];
      effectiveOnUpdateProfile({ ...effectiveUser, available_slots: { ...currentSlots, [date]: updatedDaySlots }, manual_appointments: updatedManualApps });

      if (!isGuestBarber) {
        const { error } = await sb.from('profiles').update({ available_slots: { ...currentSlots, [date]: updatedDaySlots }, manual_appointments: updatedManualApps }).eq('id', effectiveUser.id);
        if (error) console.error("Erro no agendamento manual:", error.message);
      }
    } else {
      const finalSlots = { ...currentSlots, [date]: updatedDaySlots };
      effectiveOnUpdateProfile({ ...effectiveUser, available_slots: finalSlots });

      if (!isGuestBarber) {
        const { error } = await sb.from('profiles').update({ available_slots: finalSlots }).eq('id', effectiveUser.id);
        if (error) console.error("Erro ao fechar horário:", error.message);
      }
    }
    setShowManualModal(false); setManualSlotTarget(null); setManualName(''); setManualValue('');
  };

  const selectAllSlotsForDay = async (date) => {
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    const updatedSlots = { ...currentSlots, [date]: [...filteredTimeSlots] };
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updatedSlots });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: updatedSlots }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
  };

  const deselectAllSlotsForDay = async (date) => {
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    const updatedSlots = { ...currentSlots, [date]: [] };
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: updatedSlots });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: updatedSlots }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
  };

  const markAllDaysInMonth = async () => {
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    for (let i = 1; i <= daysInConfigMonth; i++) { const date = formatDate(configCalYear, configCalMonth, i); currentSlots[date] = [...filteredTimeSlots]; }
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: { ...currentSlots } });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: { ...currentSlots } }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
  };

  const unmarkAllDaysInMonth = async () => {
    const currentSlots = { ...(effectiveUser.available_slots || {}) };
    for (let i = 1; i <= daysInConfigMonth; i++) { const date = formatDate(configCalYear, configCalMonth, i); currentSlots[date] = []; }
    effectiveOnUpdateProfile({ ...effectiveUser, available_slots: { ...currentSlots } });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ available_slots: { ...currentSlots } }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
  };

  const addCustomService = async () => {
    if (!newSvcName.trim() || !newSvcPrice) return;
    const newSvc = { id: `custom-${Date.now()}`, name: newSvcName.trim(), price: Number(newSvcPrice), duration: newSvcDuration, isCustom: true };
    const updatedCustom = [...(effectiveUser.custom_services || []), newSvc];
    effectiveOnUpdateProfile({ ...effectiveUser, custom_services: updatedCustom });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ custom_services: updatedCustom }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
    setNewSvcName(''); setNewSvcPrice(''); setNewSvcDuration('45min'); setShowAddCustomSvc(false);
  };

  const removeCustomService = async (id) => {
    const updatedCustom = (effectiveUser.custom_services || []).filter(cs => cs.id !== id);
    effectiveOnUpdateProfile({ ...effectiveUser, custom_services: updatedCustom });

    if (!isGuestBarber) {
      const { error } = await sb.from('profiles').update({ custom_services: updatedCustom }).eq('id', effectiveUser.id);
      if (error) console.error(error.message);
    }
  };

  const handlePayment = async () => {
    if (isGuestBarber) { alert("Para ativar o plano, faça login como profissional!"); return; }
    setIsPaying(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://salaodigital.onrender.com';
      const response = await fetch(`${API_BASE_URL}/criar-pagamento`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ barberId: effectiveUser.id, price: 29.90, title: "Plano Profissional - Ilimitado" }) });
      const data = await response.json();
      if (data.init_point) window.location.href = data.init_point;
      else alert("Erro ao gerar link.");
    } catch (_) { alert("Erro ao conectar ao pagamento."); }
    finally { setIsPaying(false); }
  };

  const toggleService = (serviceId, defaultPrice) => {
    const currentServices = effectiveUser.my_services || [];
    const exists = currentServices.find(s => s.id === serviceId);
    if (!exists && !effectiveUser.plano_ativo && currentServices.length >= 3) { setShowPayModal(true); return; }
    const newServices = exists ? currentServices.filter(s => s.id !== serviceId) : [...currentServices, { id: serviceId, price: defaultPrice }];
    effectiveOnUpdateProfile({ ...effectiveUser, my_services: newServices });
  };

  const updateServicePrice = (serviceId, newPrice) => {
    const newServices = (effectiveUser.my_services || []).map(s => s.id === serviceId ? { ...s, price: Number(newPrice) } : s);
    effectiveOnUpdateProfile({ ...effectiveUser, my_services: newServices });
  };

  const handleUploadAvatar = async (event) => {
    if (isGuestBarber) { alert("Para alterar foto, faça login como profissional!"); return; }
    const file = event.target.files[0];
    if (!file) return;
    try {
      // Lê o arquivo pra memória JÁ, antes que o Android invalide a URI content://
      const arrayBuffer = await file.arrayBuffer();
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `avatar-${effectiveUser.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await sb.storage
        .from('barber-photos')
        .upload(fileName, arrayBuffer, { contentType: file.type || 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = sb.storage.from('barber-photos').getPublicUrl(fileName);
      const updated = { ...effectiveUser, avatar_url: publicUrl };
      effectiveOnUpdateProfile(updated);
      if (!isGuestBarber) await sb.from('profiles').update({ avatar_url: publicUrl }).eq('id', effectiveUser.id);
      alert('Foto atualizada!');
    } catch (err) {
      console.error('[handleUploadAvatar]', err);
      alert('Erro ao carregar foto: ' + (err?.message || 'tente novamente.'));
    } finally {
      event.target.value = '';
    }
  };

  const handleUploadWorkPhoto = async (event) => {
    if (isGuestBarber) { alert("Para adicionar fotos, faça login!"); return; }
    const file = event.target.files[0];
    if (!file) return;
    const currentPhotos = effectiveUser.work_photos || [];
    if (currentPhotos.length >= 10) { alert("Máximo 10 fotos."); return; }
    setUploadingPhoto(true);
    try {
      // Mesma correção: ler pra memória antes de subir
      const arrayBuffer = await file.arrayBuffer();
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `work-${effectiveUser.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await sb.storage
        .from('barber-photos')
        .upload(fileName, arrayBuffer, { contentType: file.type || 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = sb.storage.from('barber-photos').getPublicUrl(fileName);
      const newPhotos = [...currentPhotos, publicUrl];
      effectiveOnUpdateProfile({ ...effectiveUser, work_photos: newPhotos });
      await sb.from('profiles').update({ work_photos: newPhotos }).eq('id', effectiveUser.id);
    } catch (error) {
      console.error('[handleUploadWorkPhoto]', error);
      alert('Erro: ' + (error?.message || 'tente novamente.'));
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleRemoveWorkPhoto = async (index) => {
    if (isGuestBarber) { alert("Para remover fotos, faça login!"); return; }
    if (!window.confirm("Remover esta foto?")) return;
    const newPhotos = (effectiveUser.work_photos || []).filter((_, i) => i !== index);
    effectiveOnUpdateProfile({ ...effectiveUser, work_photos: newPhotos });
    const { error } = await sb.from('profiles').update({ work_photos: newPhotos }).eq('id', effectiveUser.id);
    if (error) {
      console.error('[handleRemoveWorkPhoto]', error);
      alert('Erro ao remover a foto: ' + error.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (isGuestBarber) return;
    if (!window.confirm("⚠️ Tem certeza? Todos os dados, agendamentos e fotos serão APAGADOS permanentemente. Esta ação não pode ser desfeita.")) return;
    if (!window.confirm("Confirme novamente: deseja excluir sua conta profissional?")) return;
    try {
      await sb.from('appointments').delete().eq('barber_id', effectiveUser.id);
      await sb.from('profiles').delete().eq('id', effectiveUser.id);
      localStorage.removeItem('salao_user_data');
      alert("Conta excluída.");
      onLogout();
    } catch (e) { alert("Erro ao excluir: " + e.message); }
  };

  // ✅ SALVA A BIO COM TRATAMENTO DE ERROS CORRETO
  const saveName = async () => {
    const nome = (tempName || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (nome.length < 2) { alert('Digite um nome com pelo menos 2 letras.'); return; }
    effectiveOnUpdateProfile({ ...effectiveUser, name: nome });
    setTempName(nome);
    if (isGuestBarber) return;
    const { error } = await sb.from('profiles').update({ name: nome }).eq('id', effectiveUser.id);
    if (error) { alert('Não foi possível salvar o nome: ' + error.message); return; }
    setNameSaved(true); setTimeout(() => setNameSaved(false), 2000);
  };

  const saveBio = async () => {
    if (isGuestBarber) return;

    const bioFormatada = (tempBio || '').slice(0, 20);
    effectiveOnUpdateProfile({ ...effectiveUser, bio: bioFormatada });

    const { error } = await sb
      .from('profiles')
      .update({ bio: bioFormatada })
      .eq('id', effectiveUser.id);

    if (error) {
      console.error("Erro ao salvar bio:", error.message);
      alert('Erro ao salvar no banco de dados.');
    } else {
      alert('Biografia salva com sucesso!');
    }
  };

  // ✅ SALVA O ENDEREÇO QUANDO APERTA OK
  const saveAddress = async () => {
    if (isGuestBarber) return;

    // Atualiza a tela
    effectiveOnUpdateProfile({ ...effectiveUser, address: tempAddress });

    // Salva no banco de dados
    const { error } = await sb
      .from('profiles')
      .update({ address: tempAddress })
      .eq('id', effectiveUser.id);

    if (error) {
      console.error("Erro ao salvar endereço:", error.message);
      alert('Erro ao salvar o endereço no banco de dados.');
    } else {
      alert('Endereço salvo com sucesso!');
    }
  };

  // ✅ SINCRONIZA SE O PERFIL MUDAR DE CONTA
  useEffect(() => {
    setTempBio(effectiveUser?.bio || '');
    setTempAddress(effectiveUser?.address || '');
  }, [effectiveUser?.bio, effectiveUser?.address]);

  // Lógica do botão escondido de excluir
  const handleHiddenVersionClick = () => {
    const next = deleteClickCount + 1;
    setDeleteClickCount(next);
    if (next >= 5) {
      setShowHiddenDelete(true);
      setDeleteClickCount(0);
    }
  };

  const rating = getBarberRating(effectiveUser);
  const tabs = ['reports', 'chat', 'home', 'shop', 'config'];
  const tabLabels = { home: 'Agenda', chat: 'Chat', reports: 'Relatórios', shop: 'Vitrine', config: 'Ajustes' };
  const tabIcons = { home: Calendar, chat: MessageCircle, reports: BarChart2, shop: Tag, config: Settings };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans">
      {isGuestBarber && (
        <div className="bg-amber-500 text-white px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0"><Eye size={14} className="flex-shrink-0" /><p className="text-[11px] font-black uppercase tracking-tight truncate">Modo Demo — Nada será salvo</p></div>
          <button onClick={onLogout} className="flex-shrink-0 bg-white/20 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded-lg active:scale-95 whitespace-nowrap">Fazer Login</button>
        </div>
      )}

      {/* Modal reserva manual */}
      {showManualModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => setShowManualModal(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <h3 className="font-black text-slate-900 text-lg mb-1">Reservar Horário</h3>
            <p className="text-xs text-slate-400 mb-5">{manualSlotTarget?.slot} • {manualSlotTarget?.date?.split('-').reverse().join('/')}</p>
            <div className="space-y-3 mb-5">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Nome do Cliente</label>
                <input type="text" value={manualName} onChange={e => setManualName(e.target.value)} placeholder="Ex: Maria Silva"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-400 transition-colors" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Valor (R$) — opcional</label>
                <input type="number" value={manualValue} onChange={e => setManualValue(e.target.value)} placeholder="0,00"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-400 transition-colors" />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => handleManualBookingConfirm(true)}
                className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold text-sm active:scale-95 transition-all">
                {manualName.trim() ? '✓ Reservar com Cliente' : '✓ Apenas Fechar Horário'}
              </button>
              <button onClick={() => handleManualBookingConfirm(false)}
                className="w-full py-3 bg-slate-100 text-slate-500 rounded-xl font-bold text-sm active:scale-95">
                Fechar sem Cliente
              </button>
              <button onClick={() => setShowManualModal(false)} className="w-full py-2 text-slate-400 font-bold text-xs">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal do dia (toque longo no calendário) */}
      {dayModalDate && (
        <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => setDayModalDate(null)} />
          <div className="relative bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col shadow-2xl">

            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 text-base leading-none mb-1" style={dk}>
                  {dayModalDate.split('-').reverse().join('/')}
                </h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase">
                  {getDayAppointments(dayModalDate).length} cliente(s) · {freeSlotsCount(dayModalDate)} vaga(s) livre(s)
                </p>
              </div>
              <button onClick={() => setDayModalDate(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 active:scale-95 transition-all">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {getDayAppointments(dayModalDate).length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarDays size={28} className="mx-auto text-slate-200 mb-2" />
                  <p className="text-xs font-bold text-slate-400">Nenhum cliente marcado nesse dia</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {getDayAppointments(dayModalDate).map(app => (
                    <div key={app.id}
                      className={`flex items-center gap-3 bg-white border rounded-2xl p-3 shadow-sm
                        ${app.isManual ? 'border-amber-200 border-l-4 border-l-amber-500' : 'border-slate-100 border-l-4 border-l-green-500'}`}>
                      <div className="bg-blue-600 text-white rounded-xl px-2.5 py-2 text-[11px] font-black">
                        {app.time}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate" style={dk}>
                          {app.client_name || app.client || 'Cliente'}
                        </p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase truncate">
                          {app.service_name || app.service || 'Serviço'}
                          {app.isManual && ' · Manual'}
                        </p>
                        {Number(app.price) > 0 && (
                          <><p className="text-[10px] text-green-600 font-black mt-0.5">R$ {app.price}</p>
                          {Number(app.coins_used) > 0 && <p className="text-[10px] text-amber-600 font-black">🪙 Usa {app.coins_used} moedas · paga R$ {Math.max(0, Number(app.price) - Number(app.coin_discount || 0)).toFixed(2).replace('.', ',')}</p>}</>
                        )}
                      </div>
                      <button onClick={() => cancelAppointmentQuick(app)}
                        title="Cancelar cliente"
                        className="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center active:scale-90 hover:bg-red-600 transition-all flex-shrink-0">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-100">
              <button onClick={() => { setSelectedDateConfig(dayModalDate); setDayModalDate(null); }}
                className="w-full py-3.5 bg-slate-900 text-white rounded-2xl text-[11px] font-black uppercase tracking-tight active:scale-95 transition-all">
                Editar horários desse dia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal pagamento ── */}
      {showPayModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock size={32} />
            </div>
            <h2 className="text-xl font-black text-slate-900 mb-2">Libere Serviços Ilimitados</h2>
            {isGuestBarber ? (
              <>
                <p className="text-slate-500 text-sm mb-6">Para ativar o plano, crie uma conta de profissional.</p>
                <button className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold"
                  onClick={() => { setShowPayModal(false); onLogout(); }}>
                  Criar conta / Fazer Login
                </button>
              </>
            ) : (
              <>
                <p className="text-slate-500 text-sm mb-6">
                  Você atingiu o limite de <b>3 serviços gratuitos</b>.
                </p>
                <button className="w-full py-4 bg-green-500 text-white rounded-xl font-bold"
                  onClick={handlePayment} disabled={isPaying}>
                  {isPaying ? 'Processando...' : 'Liberar Tudo (R$ 29,90/mês)'}
                </button>
              </>
            )}
            <button onClick={() => setShowPayModal(false)}
              className="text-slate-400 text-sm font-bold block w-full mt-3">
              Agora não
            </button>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <header className="bg-white p-6 border-b border-slate-100 sticky top-0 z-20">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <StoryRing rating={rating} size={44}>
                {effectiveUser.avatar_url
                  ? <img src={effectiveUser.avatar_url} className="w-full h-full object-cover" alt="Avatar" />
                  : <div className="w-full h-full flex items-center justify-center bg-slate-100">
                      <User size={16} className="text-slate-400" />
                    </div>}
              </StoryRing>
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 leading-tight">
                {isGuestBarber ? 'Painel Demo' : `Painel ${effectiveUser.plano_ativo ? 'Pro' : 'Grátis'}`}
              </h2>
              {effectiveUser.bio && (
                <p className="text-[9px] text-blue-500 font-bold italic">"{effectiveUser.bio}"</p>
              )}
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${effectiveUser.is_visible ? 'bg-green-500' : 'bg-slate-300'}`} />
                <p className="text-[10px] text-slate-500 font-bold uppercase">
                  {effectiveUser.is_visible ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DarkModeToggle isDark={isDark} onToggle={onToggleDark} />
            <button onClick={onLogout} className="p-2 bg-slate-100 rounded-full text-slate-400 hover:text-red-500">
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <button onClick={() => {
            if (isGuestBarber) { alert('Para ativar seu perfil, faça login!'); return; }
            const nv = !effectiveUser.is_visible;
            effectiveOnUpdateProfile({ ...effectiveUser, is_visible: nv });
            sb.from('profiles').update({ is_visible: nv }).eq('id', effectiveUser.id).then(({ error }) => { if (error) console.error(error.message); });
          }}
          className={`mt-4 w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl font-black text-sm active:scale-95 transition-all shadow-md ${effectiveUser.is_visible ? 'bg-green-600 text-white' : 'bg-orange-500 text-white animate-pulse'}`}>
          <span className="flex items-center gap-2">
            {effectiveUser.is_visible ? <Eye size={18}/> : <EyeOff size={18}/>}
            {effectiveUser.is_visible ? 'Perfil visível para clientes' : 'Perfil oculto · Toque para ativar'}
          </span>
          <span className={`w-12 h-6 rounded-full p-1 flex-shrink-0 ${effectiveUser.is_visible ? 'bg-white/30' : 'bg-black/20'}`}>
            <span className={`block w-4 h-4 bg-white rounded-full transition-transform ${effectiveUser.is_visible ? 'translate-x-6' : 'translate-x-0'}`}/>
          </span>
        </button>
      </header>

      <main className="p-6 max-w-md mx-auto pb-36">

        {/* ══════════════════════════ HOME TAB ══════════════════════════ */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            {!isGuestBarber && <CopyLinkButton barber={effectiveUser} />}
            {!isGuestBarber && <PlaquinhaButton barber={effectiveUser} />}

            {(() => {
              const now = new Date();
              const nowDateStr = localISO(now);
              const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
              const sendReminder = (app) => {
                const nome = app.client_name || app.client || 'Cliente';
                const servico = app.service_name || app.service || 'seu serviço';
                const hora = app.time || '';
                const dia = app.date ? app.date.split('-').reverse().join('/') : '';
                const fone = (app.phone || '').replace(/\D/g, '');
                const quando = app.date === nowDateStr ? 'hoje' : `em ${dia}`;
                const msg = encodeURIComponent(
                  `Olá ${nome}! 👋 Lembrando que você tem um agendamento ${quando} às ${hora} para ${servico}. Te esperamos! ✂️💈`
                );
                if (fone) {
                  window.open(`https://wa.me/55${fone}?text=${msg}`, '_blank');
                } else {
                  alert(`Sem número de WhatsApp para ${nome}.\nAgendamento: ${dia} às ${hora}.`);
                }
              };

              const cancelUpcoming = async (app) => {
                const nome = app.client_name || app.client || 'Cliente';
                const dia = app.date ? app.date.split('-').reverse().join('/') : '';
                if (!window.confirm(`Cancelar o horário de ${nome} em ${dia} às ${app.time || ''}?\n\nO horário volta a ficar livre${app.client_id ? ' e o cliente recebe um aviso' : ''}.`)) return;
                await cancelAppointmentQuick(app);
                if (!app.isManual && app.client_id && !isGuestBarber) {
                  sb.functions.invoke('send-push', { body: { mode: 'appt_cancelled', appointment_id: app.id } }).catch(() => {});
                }
              };

              const hojeList = allAppointments.filter(x => x.date === nowDateStr);
              const hojeFat = hojeList.reduce((t, x) => t + (Number(x.price) || 0), 0);
              const restantesHoje = hojeList.filter(x => x.time > nowTimeStr).length;
              const diaLabel = now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
              return (
                <>
                  <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-lg">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{diaLabel}</p>
                    <p className="text-lg font-black mt-0.5">{restantesHoje > 0 ? `Faltam ${restantesHoje} ${restantesHoje === 1 ? 'atendimento' : 'atendimentos'} hoje` : hojeList.length ? 'Dia concluído 👏' : 'Nenhum atendimento hoje'}</p>
                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="bg-white/10 rounded-2xl py-2.5 text-center"><p className="text-xl font-black leading-none">{hojeList.length}</p><p className="text-[9px] font-bold text-slate-300 uppercase mt-1">Hoje</p></div>
                      <div className="bg-white/10 rounded-2xl py-2.5 text-center"><p className="text-xl font-black leading-none">R$ {hojeFat.toFixed(0)}</p><p className="text-[9px] font-bold text-slate-300 uppercase mt-1">Previsto hoje</p></div>
                      <button onClick={() => { const el = document.getElementById('novas-solicitacoes'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }} className={`rounded-2xl py-2.5 text-center ${dedupedPending.length ? 'bg-orange-500' : 'bg-white/10'}`}><p className="text-xl font-black leading-none">{dedupedPending.length}</p><p className="text-[9px] font-bold text-white/80 uppercase mt-1">Pedidos</p></button>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mt-3">Total confirmado: R$ {revenue} · {confirmed.length} agendamentos</p>
                  </div>

                  <FreeSlotsBanner me={effectiveUser} isGuest={isGuestBarber} nowDateStr={nowDateStr} nowTimeStr={nowTimeStr}/>

                  {/* ── Novas Solicitações (agora com aviso de horário ocupado) ── */}
                  <section id="novas-solicitacoes">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-900 flex items-center gap-2" style={dk}>
                        Novas Solicitações
                        {dedupedPending.length > 0 && (
                          <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                            {dedupedPending.length}
                          </span>
                        )}
                      </h3>
                      {dedupedPending.length > 3 && (
                        <button onClick={() => setShowAllPending(!showAllPending)}
                          className="text-[10px] font-black text-blue-600 uppercase tracking-tight border-b border-blue-200">
                          {showAllPending ? 'Ver menos' : `Ver todos (${dedupedPending.length})`}
                        </button>
                      )}
                    </div>
                    {dedupedPending.length === 0
                      ? <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                          <p className="text-slate-400 text-sm">Nenhuma solicitação nova.</p>
                        </div>
                      : pendingToShow.map(app => (
                        <PendingRequestCard
                          key={app.id}
                          app={app}
                          pendingAll={pendingAll}
                          allAppointmentsFull={allAppointmentsFull}
                          effectiveUser={effectiveUser}
                          isGuestBarber={isGuestBarber}
                          getBlocks={getBlocks}
                          onUpdateStatus={onUpdateStatus}
                          setSlotsAvailability={setSlotsAvailability}
                          sb={sb}
                          coinValue={coinValue}
                          isDark={isDark}
                        />
                      ))}
                  </section>


                  <AgendaTimeline items={allAppointments} nowDateStr={nowDateStr} nowTimeStr={nowTimeStr}
                    avatars={clientAvatars} noShowCounts={noShowCounts} noShowLocal={noShowLocal}
                    onRemind={sendReminder} onCancel={cancelUpcoming} onNoShow={markNoShow} dk={dk} isDark={isDark}/>
                </>
              );
            })()}

            {/* ── Histórico de Clientes ── */}
            <section>
              <button onClick={() => setShowClientHistory(!showClientHistory)}
                className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm active:scale-95 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center">
                    <History size={18} className="text-purple-500" />
                  </div>
                  <div className="text-left">
                    <p className="font-black text-slate-900 text-sm" style={dk}>Meus Clientes</p>
                    <p className="text-[10px] text-slate-400">
                      {uniqueClients.length} pessoa{uniqueClients.length !== 1 ? 's' : ''} atendida{uniqueClients.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-purple-100 text-purple-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {uniqueClients.length}
                  </span>
                  <ChevronRight size={16} className={`text-slate-400 transition-transform ${showClientHistory ? 'rotate-90' : ''}`} />
                </div>
              </button>
              {showClientHistory && (
                <div className="mt-2 space-y-2">
                  {uniqueClients.length === 0
                    ? <div className="py-8 text-center bg-slate-50 border border-slate-100 rounded-2xl">
                        <p className="text-slate-400 text-sm">Nenhum cliente ainda.</p>
                      </div>
                    : uniqueClients.map((c, i) => (
                      <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <span className="text-sm font-black text-purple-600">{c.name?.charAt(0)?.toUpperCase() || '?'}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-slate-900 text-sm truncate" style={dk}>{c.name || 'Cliente'}</p>
                            <p className="text-[10px] text-slate-400">
                              {c.count} visita{c.count !== 1 ? 's' : ''} · último: {c.lastDate ? c.lastDate.split('-').reverse().join('/') : '—'}
                            </p>
                            {c.services.length > 0 && (
                              <p className="text-[9px] text-blue-500 font-bold truncate mt-0.5">
                                {c.services.slice(0, 2).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                        {c.phone
                          ? <a href={`https://wa.me/55${c.phone}`} target="_blank" rel="noopener noreferrer"
                              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-green-50 border border-green-200 rounded-xl text-green-700 font-bold text-[10px] active:scale-95 transition-all">
                              <Phone size={11} />
                              {c.phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')}
                            </a>
                          : <span className="flex-shrink-0 text-[9px] text-slate-300 font-bold">Sem tel.</span>}
                      </div>
                    ))}
                </div>
              )}
            </section>

            {/* ── Fidelidade: aviso das moedas ── */}
            <button onClick={() => setActiveTab('loyalty')}
              className="w-full text-left bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl p-4 shadow-lg active:scale-95 transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/25 rounded-xl flex items-center justify-center text-xl flex-shrink-0">🪙</div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-black text-sm leading-tight">Mantenha seus clientes fiéis entregando moedas</p>
                  <p className="text-white/90 text-[10px] font-bold mt-0.5 leading-snug">
                    {coinValue > 0
                      ? `Cada moeda vale ${fmtBRL(coinValue)}. Toque para ajustar e ver seus assinantes.`
                      : 'Defina quanto vale cada moeda (R$ 0,50, R$ 1,00...) e crie planos de assinatura.'}
                  </p>
                </div>
                <ChevronRight size={18} className="text-white flex-shrink-0" />
              </div>
            </button>

            {/* ── Agenda do dia / próximos ── */}
            {(() => {
              // ── Agrupa blocos "(continuação)" no atendimento principal ──
              const _toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
              const _toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
              const _interval = GLOBAL_TIME_SLOTS.length > 1
                ? (_toMin(GLOBAL_TIME_SLOTS[1]) - _toMin(GLOBAL_TIME_SLOTS[0])) || 30
                : 30;
              const _isCont = (a) => typeof a.service_name === 'string' && a.service_name.endsWith(' (continuação)');

              const unique = allAppointments.filter((app, i, self) => i === self.findIndex(t => t.id === app.id));
              const mains = unique.filter(a => !_isCont(a));
              const conts = unique.filter(_isCont);
              const used = new Set();

              // Cada atendimento principal vira UM card; as continuações ficam dentro dele (não aparecem separadas)
              const groupedAppointments = mains.map(m => {
                const blocks = [m];
                let last = m;
                while (true) {
                  const next = conts.find(c =>
                    !used.has(c.id) &&
                    c.date === m.date &&
                    c.client_name === m.client_name &&
                    _toMin(c.time) - _toMin(last.time) === _interval
                  );
                  if (!next) break;
                  used.add(next.id);
                  blocks.push(next);
                  last = next;
                }
                return { ...m, blocks };
              });

              return (
                <section>
                  <button onClick={() => setShowFullAgenda(!showFullAgenda)} className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm active:scale-95 transition-all">
                    <span className="font-black text-slate-900 text-sm flex items-center gap-2" style={dk}><Calendar size={18} className="text-blue-500" /> Agenda completa</span>
                    <ChevronRight size={16} className={`text-slate-400 transition-transform ${showFullAgenda ? 'rotate-90' : ''}`} />
                  </button>
                  {!showFullAgenda ? null : groupedAppointments.length === 0
                    ? <div className="py-8 text-center bg-slate-50 border border-slate-100 rounded-2xl">
                        <p className="text-slate-400 text-sm">Sua agenda está vazia.</p>
                      </div>
                    : <div className="space-y-3 mt-3">
                        {groupedAppointments.map(app => {
                          const lastBlock = app.blocks[app.blocks.length - 1];
                          const timeLabel = app.blocks.length > 1 && app.time && lastBlock.time
                            ? `${app.time}–${_toTime(_toMin(lastBlock.time) + _interval)}`
                            : app.time;
                          return (
                            <div key={app.id}
                              className={`flex items-center justify-between p-4 bg-white rounded-2xl border shadow-sm
                                ${app.isManual ? 'border-amber-200 border-l-4 border-l-amber-500' : 'border-slate-100 border-l-4 border-l-green-500'}`}>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  {/* ✅ nome do cliente em branco no modo noite */}
                                  <p className="font-black text-slate-900 text-sm" style={dk}>{app.client_name || app.client}</p>
                                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase
                                    ${app.isManual ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                                    {app.isManual ? 'Manual' : 'Confirmado'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">{app.service_name || app.service || 'Serviço'}</p>
                                <div className="flex items-center gap-1.5 text-blue-600 font-bold mt-0.5">
                                  <Clock size={12} strokeWidth={3} />
                                  <span className="text-[10px]">{timeLabel} • {app.date?.split('-').reverse().join('/')}</span>
                                </div>
                              </div>
                              <button onClick={() => {
                                if (window.confirm(`Cancelar o horário de ${app.client_name || app.client}?`)) {
                                  if (app.isManual) {
                                    const filtered = (effectiveUser.manual_appointments || []).filter(m => m.id !== app.id);
                                    effectiveOnUpdateProfile({ ...effectiveUser, manual_appointments: filtered });
                                    if (!isGuestBarber) sb.from('profiles').update({ manual_appointments: filtered }).eq('id', effectiveUser.id);
                                    if (app.date && app.time) setSlotAvailability(app.date, app.time, true);
                                  } else {
                                    // Rejeita e libera TODOS os blocos do atendimento
                                    app.blocks.forEach(b => {
                                      if (!isGuestBarber) onUpdateStatus(b.id, 'rejected');
                                      if (b.date && b.time) setSlotAvailability(b.date, b.time, true);
                                    });
                                  }
                                }
                              }} className="flex flex-col items-center justify-center gap-1 ml-4 p-3 rounded-xl bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all">
                                <XCircle size={20} />
                                <span className="text-[8px] font-black uppercase">Cancelar</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>}
                </section>
              );
            })()}
          </div>
        )}

        {/* ══════════════════════════ LOYALTY TAB (Fidelidade e Assinaturas) ══════════════════════════ */}
        {activeTab === 'loyalty' && (
          <LoyaltySection
            user={effectiveUser}
            isGuest={isGuestBarber}
            sb={sb}
            clients={uniqueClients}
            avgTicket={avgTicket}
            onUpdateProfile={effectiveOnUpdateProfile}
            onBack={() => setActiveTab('config')}
            isDark={isDark}
          />
        )}

        {/* ══════════════════════════ SERVICES TAB ══════════════════════════ */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <button onClick={() => setActiveTab('config')}
              className="flex items-center gap-1.5 text-[11px] font-black text-slate-500 uppercase tracking-tight">
              <ArrowLeft size={14} /> Voltar para Ajustes
            </button>
            <div className="p-4 bg-blue-50 rounded-2xl mb-4">
              <p className="text-xs text-blue-700 font-medium">
                {isGuestBarber ? 'Modo Demo — explore os serviços (sem salvar)'
                  : effectiveUser.plano_ativo ? 'Assinatura Profissional Ativa'
                  : `Limite Grátis: ${effectiveUser.my_services?.length || 0}/3`}
              </p>
            </div>
            {/* Serviços personalizados */}
            <div className="mb-6 pb-6 border-b-2 border-dashed border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2" style={dk}>
                    <PlusCircle size={16} className="text-purple-600" /> Serviços Personalizados
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Crie os seus, além dos da lista abaixo</p>
                </div>
                <button onClick={() => setShowAddCustomSvc(!showAddCustomSvc)}
                  className={`p-2 rounded-xl transition-all ${showAddCustomSvc ? 'bg-red-50 text-red-500' : 'bg-purple-50 text-purple-600'}`}>
                  {showAddCustomSvc ? <X size={16} /> : <Plus size={16} />}
                </button>
              </div>
              {(effectiveUser.custom_services || []).length > 0 && (
                <div className="space-y-2 mb-3">
                  {(effectiveUser.custom_services || []).map(cs => (
                    <div key={cs.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-xl border border-purple-100">
                      <div>
                        <p className="font-bold text-sm" style={{ color: '#0f172a' }}>{cs.name}</p>
                        <p className="text-[10px] text-slate-500">{cs.duration} · R$ {cs.price}</p>
                      </div>
                      <button onClick={() => removeCustomService(cs.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-all">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {showAddCustomSvc && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Novo Serviço</p>
                  <input type="text" value={newSvcName} onChange={e => setNewSvcName(e.target.value)} placeholder="Ex: Progressiva, Coloração..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-purple-400 transition-colors" />
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">R$</span>
                      <input type="number" value={newSvcPrice} onChange={e => setNewSvcPrice(e.target.value)} placeholder="Preço"
                        className="w-full pl-8 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-purple-400 transition-colors" />
                    </div>
                    <select value={newSvcDuration} onChange={e => setNewSvcDuration(e.target.value)}
                      className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none">
                      {['30min', '45min', '1h', '1h 30min', '2h'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <button onClick={addCustomService} disabled={!newSvcName.trim() || !newSvcPrice}
                    className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    <Plus size={16} /> Adicionar Serviço
                  </button>
                </div>
              )}
            </div>
            {MASTER_SERVICES.map(service => {
              const userServiceData = effectiveUser.my_services?.find(s => s.id === service.id);
              const isActive = !!userServiceData;
              return (
                <div key={service.id} className={`p-4 rounded-2xl border-2 transition-all ${isActive ? 'border-slate-900 bg-white shadow-md' : 'border-slate-100 bg-slate-50'}`}>
                  <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleService(service.id, service.defaultPrice)}>
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-400'}`}>
                        {service.icon}
                      </div>
                      <div>
                        <p className={`text-sm font-bold ${isActive ? 'text-slate-900' : 'text-slate-500'}`} style={isActive ? dk : undefined}>{service.name}</p>
                        <p className="text-[10px] text-slate-400">{service.duration}</p>
                      </div>
                    </div>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isActive ? 'bg-green-500 border-green-500' : 'border-slate-300'}`}>
                      {isActive && <div className="w-2 h-2 bg-white rounded-full" />}
                    </div>
                  </div>
                  {isActive && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400">PREÇO (R$)</span>
                      <input type="number" value={userServiceData.price || ''}
                        onChange={e => updateServicePrice(service.id, e.target.value)}
                        className="w-24 text-right font-black text-lg bg-slate-50 rounded-md px-2 py-1 outline-none" />
                    </div>
                  )}
                </div>
              );
            })}

          </div>
        )}

        {/* ══════════════════════════ CONFIG TAB ════════════════════════════ */}
        {activeTab === 'config' && (
          <div className="space-y-6">
          {/* Cliente fiel: confirmação automática */}
          <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900">Confirmar clientes fiéis automaticamente</h3>
                <p className="text-[11px] text-slate-500 mt-1">Quem já foi atendido {Number(effectiveUser?.loyal_min_visits)||LOYAL_DEFAULT_VISITS} vezes ou mais tem o próximo agendamento confirmado sem você precisar tocar em "Confirmar".</p>
              </div>
              <div onClick={async()=>{
                  const next = effectiveUser?.auto_confirm_loyal === false;
                  effectiveOnUpdateProfile({ ...effectiveUser, auto_confirm_loyal: next });
                  if (!isGuestBarber) { const {error}=await sb.from('profiles').update({auto_confirm_loyal:next}).eq('id',effectiveUser.id); if (error) alert('Não foi possível salvar: '+error.message+'\nRode o arquivo supabase/chat_e_admin.sql no Supabase.'); }
                }}
                className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors flex-shrink-0 ${effectiveUser?.auto_confirm_loyal !== false ? 'bg-green-500' : 'bg-slate-300'}`}>
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${effectiveUser?.auto_confirm_loyal !== false ? 'translate-x-6' : 'translate-x-0'}`}/>
              </div>
            </div>
            {effectiveUser?.auto_confirm_loyal !== false && (
              <div className="mt-4 flex items-center gap-2">
                <span className="text-[11px] text-slate-500 font-bold">Mínimo de atendimentos:</span>
                {[2,3,4,5].map(n=>(
                  <button key={n} onClick={async()=>{ effectiveOnUpdateProfile({ ...effectiveUser, loyal_min_visits:n }); if (!isGuestBarber) await sb.from('profiles').update({loyal_min_visits:n}).eq('id',effectiveUser.id); }}
                    className={`w-9 h-9 rounded-xl text-xs font-black ${(Number(effectiveUser?.loyal_min_visits)||LOYAL_DEFAULT_VISITS)===n?'bg-slate-900 text-white':'bg-slate-100 text-slate-500'}`}>{n}</button>
                ))}
              </div>
            )}
          </section>

          {!isGuestBarber && !!effectiveUser?.password && !/^(google|apple)-/i.test(String(effectiveUser.password)) && <TrocarSenhaCard user={effectiveUser} onChanged={(nova) => effectiveOnUpdateProfile({ ...effectiveUser, password: nova })}/>}

          <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="font-bold text-slate-900">🎂 Desconto de aniversário</h3>
            <p className="text-[11px] text-slate-500 mt-1">Seus clientes recebem um aviso uns dias antes do aniversário. Quem agendar perto da data aparece com o desconto marcado para você dar na hora de cobrar.</p>
            <div className="mt-4 flex items-center gap-2 flex-wrap">
              {[0, 5, 10, 15, 20].map(n => (
                <button key={n} onClick={async () => { effectiveOnUpdateProfile({ ...effectiveUser, birthday_discount: n }); if (!isGuestBarber) await sb.from('profiles').update({ birthday_discount: n }).eq('id', effectiveUser.id); }}
                  className={`px-3 h-9 rounded-xl text-xs font-black ${(effectiveUser?.birthday_discount ?? 10) === n ? 'bg-pink-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{n === 0 ? 'Sem desconto' : `${n}%`}</button>
              ))}
            </div>
          </section>


            {/* Atalho para gestão de serviços */}
            <button onClick={() => setActiveTab('services')}
              className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm active:scale-95 transition-all">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Scissors size={16} className="text-blue-500" />
                </div>
                <div className="text-left">
                  <p className="font-black text-slate-900 text-sm" style={dk}>Meus Serviços</p>
                  <p className="text-[10px] text-slate-400">Gerencie os serviços e preços oferecidos</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </button>

            {/* Atalho para Fidelidade e Assinaturas */}
            <button onClick={() => setActiveTab('loyalty')}
              className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm active:scale-95 transition-all">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center">
                  <Gift size={16} className="text-amber-500" />
                </div>
                <div className="text-left">
                  <p className="font-black text-slate-900 text-sm" style={dk}>Fidelidade e Assinaturas</p>
                  <p className="text-[10px] text-slate-400">
                    {coinValue > 0 ? `Moeda: ${fmtBRL(coinValue)} · planos e assinantes` : 'Valor da moeda, planos e assinantes'}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </button>

            {/* Fotos do trabalho */}
            <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-slate-900" style={dk}>Fotos do Trabalho</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Máx. 10 fotos · exibidas no link público</p>
                </div>
                <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                  {(effectiveUser.work_photos || []).length}/10
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {(effectiveUser.work_photos || []).map((url, i) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                    <img src={url} alt={`Trabalho ${i + 1}`} className="w-full h-full object-cover" />
                    <button onClick={() => handleRemoveWorkPhoto(i)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg">
                      <XCircle size={14} />
                    </button>
                  </div>
                ))}
                {(effectiveUser.work_photos || []).length < 10 && (
                  <label className={`aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all
                    ${uploadingPhoto ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-blue-400'}`}>
                    {uploadingPhoto
                      ? <Loader2 size={20} className="text-blue-500 animate-spin" />
                      : <><Image size={20} className="text-slate-400 mb-1" /><span className="text-[9px] font-black text-slate-400 uppercase">Adicionar</span></>}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadWorkPhoto} disabled={uploadingPhoto} />
                  </label>
                )}
              </div>
            </section>

            {/* Configurações do perfil */}
            <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-900 mb-6" style={dk}>Configurações do Perfil</h3>
              <div className="flex flex-col items-center mb-6">
                <div className="relative">
                  <StoryRing rating={rating} size={96}>
                    {effectiveUser.avatar_url
                      ? <img src={effectiveUser.avatar_url} className="w-full h-full object-cover" alt="Avatar" />
                      : <div className="w-full h-full flex items-center justify-center bg-slate-100"><User size={32} className="text-slate-300" /></div>}
                  </StoryRing>
                  <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer shadow-md">
                    <Camera size={16} />
                  </label>
                  <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleUploadAvatar} />
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-between mb-1">
                    <span className="flex items-center gap-1"><User size={11} /> Nome que aparece para os clientes</span>
                    <span className="font-black text-[10px] text-slate-400">{(tempName || '').length}/30</span>
                  </label>
                  <div className="flex gap-2">
                    <input type="text" maxLength={30} value={tempName || ''} onChange={(e) => setTempName(e.target.value)}
                      placeholder="Ex: Barbearia do João"
                      className="flex-1 bg-slate-50 p-3 rounded-xl border-2 border-slate-200 text-sm font-medium outline-none focus:border-blue-400 transition-colors" />
                    <button onClick={saveName}
                      className={`px-4 py-3 rounded-xl font-black text-sm active:scale-95 transition-all whitespace-nowrap ${nameSaved ? 'bg-green-600 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                      {nameSaved ? '✓ Salvo' : '✓ OK'}
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1">Seu link de agendamento continua o mesmo.</p>
                </div>

                {/* ✅ BIO COM BOTÃO OK */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-between mb-1">
                    <span className="flex items-center gap-1"><Type size={11} /> Bio (tagline)</span>
                    <span className={`font-black text-[10px] ${(tempBio || '').length >= 20 ? 'text-red-500' : (tempBio || '').length >= 17 ? 'text-amber-500' : 'text-slate-400'}`}>
                      {(tempBio || '').length}/20
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={20}
                      value={tempBio || ''}
                      onChange={(e) => setTempBio(e.target.value)}
                      placeholder="Ex: Especialista em..."
                      className="flex-1 bg-slate-50 p-3 rounded-xl border-2 border-slate-200 text-sm font-medium outline-none focus:border-blue-400 transition-colors"
                    />
                    <button
                      onClick={saveBio}
                      className="px-4 py-3 bg-blue-600 text-white rounded-xl font-black text-sm hover:bg-blue-700 active:scale-95 transition-all whitespace-nowrap flex items-center gap-1"
                    >
                      ✓ OK
                    </button>
                  </div>
                  {tempBio && (
                    <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100 flex items-center gap-2">
                      <span className="text-[9px] text-slate-400">Preview  :</span>
                      <span className="text-[10px] text-blue-600 font-bold italic">"{tempBio}"</span>
                    </div>
                  )}
                </div>

                {/* Endereço */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Endereço</label>
                  <div className="flex gap-2 mt-1">
                    <input
                      type="text"
                      value={tempAddress}
                      onChange={(e) => setTempAddress(e.target.value)}
                      placeholder="Rua, número - Bairro, Cidade/UF"
                      className="w-full bg-slate-50 p-3 rounded-xl border border-slate-200 text-sm font-medium outline-none focus:border-blue-400"
                    />
                    <button
                      onClick={saveAddress}
                      className="px-4 bg-blue-600 text-white rounded-xl text-xs font-bold uppercase hover:bg-blue-700 active:scale-95 transition-all"
                    >
                      OK
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1">Coloque a cidade: é assim que o cliente perto de você te encontra e o "Como chegar" acerta o caminho.</p>
                </div>
                <button onClick={() => {
                  if (isGuestBarber) { alert('Para salvar localização, faça login!'); return; }
                  if ('geolocation' in navigator) {
                    navigator.geolocation.getCurrentPosition(pos => {
                      effectiveOnUpdateProfile({ ...effectiveUser, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
                      alert('Localização capturada!');
                    });
                  }
                }} className="w-full py-3 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-2">
                  <MapPin size={14} /> Capturar Minha Localização
                </button>
              </div>

              {/* Toggle visibilidade */}
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm" style={dk}>Loja Visível para Clientes</h3>
                  {isGuestBarber && <p className="text-[10px] text-amber-500 font-bold mt-0.5">Faça login para ativar</p>}
                </div>
                <div onClick={() => {
                  if (isGuestBarber) { alert('Para ativar sua loja, faça login!'); return; }
                  const updated = { ...effectiveUser, is_visible: !effectiveUser.is_visible };
                  effectiveOnUpdateProfile(updated);
                  if (!isGuestBarber) sb.from('profiles').update({ is_visible: !effectiveUser.is_visible }).eq('id', effectiveUser.id);
                }} className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${effectiveUser.is_visible ? 'bg-green-500' : 'bg-slate-300'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${effectiveUser.is_visible ? 'translate-x-6' : 'translate-x-0'}`} />
                </div>
              </div>

              {/* Duração */}
              <div className="mt-6 pt-6 border-t border-slate-100">
                <p className="font-bold text-slate-900 text-sm mb-1" style={dk}>Duração do Atendimento</p>
                <div className="flex gap-2">
                  {['30min', '1h'].map(dur => (
                    <button key={dur} onClick={async () => {
                      const updated = { ...effectiveUser, appointment_duration: dur };
                      effectiveOnUpdateProfile(updated);
                      if (!isGuestBarber) await sb.from('profiles').update({ appointment_duration: dur }).eq('id', effectiveUser.id).catch(console.error);
                    }} className={`flex-1 py-3 rounded-xl font-black text-sm border-2 transition-all active:scale-95
                      ${appointmentDuration === dur ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200'}`}>
                      {dur === '30min' ? '⏱ 30 min' : '🕐 1 hora'}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {!isGuestBarber && <CopyLinkButton barber={effectiveUser} />}
            {!isGuestBarber && <PlaquinhaButton barber={effectiveUser} />}
            <a href="https://instagram.com/salaodigital.app" target="_blank" rel="noopener noreferrer"
              className="w-full flex items-center gap-3 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-orange-400 rounded-2xl px-4 py-3 text-white active:scale-[0.98] transition-all">
              <span className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-lg flex-shrink-0">📸</span>
              <span className="flex-1 min-w-0">
                <span className="block font-black text-sm">Siga @salaodigital.app</span>
                <span className="block text-[10px] font-bold text-white/90">Dicas, novidades do app e destaque para os profissionais</span>
              </span>
              <ChevronRight size={16} className="flex-shrink-0"/>
            </a>

            {/* ── Agenda ── */}
            <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
              <div className="p-5 flex items-center gap-3 bg-slate-50">
                <CalendarDays size={20} />
                <h3 className="font-bold text-sm">Horários Disponíveis</h3>
              </div>
              {true && (
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <button onClick={goConfigPrev} disabled={isPrevConfigDisabled}
                      className={`p-2 rounded-full transition-all ${isPrevConfigDisabled ? 'text-slate-200 cursor-not-allowed' : 'text-slate-600 hover:bg-slate-100'}`}>
                      <ChevronLeft size={18} />
                    </button>
                    <span className="font-black text-sm text-slate-900" style={dk}>{MONTH_NAMES[configCalMonth]} {configCalYear}</span>
                    <button onClick={goConfigNext} className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-all">
                      <ChevronRight size={18} />
                    </button>
                  </div>
                  {isPastMonth ? (
                    <button onClick={() => goToMonth(new Date(today.getFullYear(), today.getMonth(), 1))}
                      className="w-full mb-3 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95">
                      ↩ Voltar para o mês atual
                    </button>
                  ) : (
                    <div className="flex gap-2 mb-3">
                      <button onClick={markAllDaysInMonth} className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95">✓ Abrir Mês</button>
                      <button onClick={unmarkAllDaysInMonth} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-[10px] font-black uppercase tracking-tight active:scale-95 hover:bg-red-600">✕ Fechar Mês</button>
                    </div>
                  )}
                  {/* Aviso do toque longo */}
                  <div className="flex items-center justify-center gap-1.5 mb-3 py-2 bg-blue-50 rounded-xl border border-blue-100">
                    <Clock size={12} className="text-blue-500" />
                    <span className="text-[9px] font-black text-blue-600 uppercase tracking-tight">
                      Segure em um dia para ver os clientes
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <div key={i} className="text-[10px] font-black text-slate-300 text-center py-1">{d}</div>)}
                  </div>

                  <div className="grid grid-cols-7 gap-1 mb-6">
                    {Array.from({ length: new Date(configCalYear, configCalMonth, 1).getDay() }, (_, i) => (
                      <div key={`vazio-${i}`} className="aspect-square" />
                    ))}
                    {Array.from({ length: daysInConfigMonth }, (_, i) => {
                      const fullDate = formatDate(configCalYear, configCalMonth, i + 1);
                      const isSelected = selectedDateConfig === fullDate;
                      const slotsQty = freeSlotsCount(fullDate);
                      const agendados = getDayAppointments(fullDate).length;
                      const isAvail = slotsQty > 0;
                      const isLow = slotsQty > 0 && slotsQty < 4;
                      return (
                        <button key={i}
                          onClick={() => handleDayClick(fullDate)}
                          onTouchStart={() => startDayPress(fullDate)}
                          onTouchEnd={endDayPress}
                          onTouchMove={endDayPress}
                          onTouchCancel={endDayPress}
                          onMouseDown={() => startDayPress(fullDate)}
                          onMouseUp={endDayPress}
                          onMouseLeave={endDayPress}
                          onContextMenu={(e) => e.preventDefault()}
                          className={`aspect-square rounded-xl text-xs font-bold border transition-all relative select-none
                            ${isSelected ? 'ring-2 ring-blue-500' : ''}
                            ${isAvail ? (isLow ? 'bg-amber-500 text-white border-amber-500' : 'bg-green-600 text-white border-green-600') : 'bg-red-500 text-white border-red-500'}`}>
                          {i + 1}
                          {agendados > 0 ? (
                            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-blue-600 text-white text-[8px] font-black rounded-full border border-white flex items-center justify-center">
                              {agendados}
                            </span>
                          ) : isLow && !isSelected ? (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-orange-400 rounded-full border border-white" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

{/* Legenda */}
                  <div className="flex flex-wrap gap-3 mb-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 bg-green-600 rounded-sm" />
                      <span className="text-[9px] text-slate-500 font-bold">Livre</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 bg-amber-500 rounded-sm" />
                      <span className="text-[9px] text-slate-500 font-bold">Poucas vagas</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 bg-red-500 rounded-sm" />
                      <span className="text-[9px] text-slate-500 font-bold">Fechado</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 bg-blue-600 rounded-sm" />
                      <span className="text-[9px] text-slate-500 font-bold">Agendado</span>
                    </div>
                  </div>
                  {isPastMonth ? (
                    <PastMonthSummary year={configCalYear} month={configCalMonth} appointments={allAppointments} />
                  ) : (
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h4 className="font-bold text-xs" style={{ color: '#0f172a' }}>Horários — {selectedDateConfig.split('-').reverse().join('/')}</h4>
                          <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                            {freeForSelected.length} de {filteredTimeSlots.length} abertos
                            {bookedForSelected.length > 0 && (
                              <span className="ml-1 text-blue-500 font-black">· {bookedForSelected.length} agendado(s)</span>
                            )}
                            {freeForSelected.length > 0 && freeForSelected.length < 4 && (
                              <span className="ml-1 text-amber-500 font-black">· Poucas vagas!</span>
                            )}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => selectAllSlotsForDay(selectedDateConfig)} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-[9px] font-black uppercase active:scale-95">+ Todos</button>
                          <button onClick={() => deselectAllSlotsForDay(selectedDateConfig)} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-[9px] font-black uppercase active:scale-95 hover:bg-red-600">− Todos</button>
                        </div>
                      </div>
                      <div className="h-[1px] bg-slate-200 mb-3" />

                      <div className="grid grid-cols-4 gap-2">
                        {filteredTimeSlots.map(slot => {
                          const isOpen = effectiveUser.available_slots?.[selectedDateConfig]?.includes(slot);
                          const isBooked = bookedForSelected.includes(slot); // já tem cliente = travado

                          // Bloqueia horários passados de hoje
                          const now = new Date();
                          const [selYear, selMonth, selDay] = selectedDateConfig.split('-').map(Number);

                          const isToday =
                            selYear === now.getFullYear() &&
                            (selMonth - 1) === now.getMonth() &&
                            selDay === now.getDate();

                          let isPastSlot = false;

                          if (isToday) {
                            const [slotHour, slotMinute] = slot.split(':').map(Number);
                            const currentHour = now.getHours();
                            const currentMinute = now.getMinutes();

                            if (slotHour < currentHour || (slotHour === currentHour && slotMinute <= currentMinute)) {
                              isPastSlot = true;
                            }
                          }

                          return (
                            <button
                              key={slot}
                              disabled={isPastSlot || isBooked}
                              onClick={() => toggleSlotForDate(selectedDateConfig, slot)}
                              title={isBooked ? 'Horário com cliente agendado' : undefined}
                              className={`py-2 text-[10px] font-bold rounded-lg border transition-all active:scale-95
                                ${isBooked
                                  ? 'bg-blue-600 text-white border-blue-600 cursor-not-allowed'
                                  : isPastSlot
                                    ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-70'
                                    : isOpen
                                      ? 'bg-green-600 text-white border-green-600 shadow-sm'
                                      : 'bg-red-500 text-white border-red-500 hover:bg-red-600'}`}>
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {pendingSubCount > 0 && (
              <button onClick={() => setActiveTab('loyalty')}
                className="w-full flex items-center gap-3 p-4 rounded-2xl bg-purple-600 text-white shadow-lg active:scale-[0.98] transition-all animate-pulse">
                <span className="w-10 h-10 rounded-full bg-white text-purple-700 font-black text-lg flex items-center justify-center flex-shrink-0">{pendingSubCount}</span>
                <span className="flex-1 text-left">
                  <span className="block font-black text-sm">{pendingSubCount === 1 ? 'Novo pedido de assinatura' : `${pendingSubCount} pedidos de assinatura`}</span>
                  <span className="block text-[11px] font-bold text-white/90">Toque para confirmar ou recusar</span>
                </span>
                <ChevronRight size={20}/>
              </button>
            )}
            <BarberBroadcastCard me={effectiveUser} isGuest={isGuestBarber}/>

            {/* Status do plano */}
            <div className="pt-2 text-center">
              <div className="inline-block p-4 bg-slate-100 rounded-2xl border border-slate-200 w-full">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Status do Plano</p>
                {isGuestBarber ? (
                  <>
                    <p className="text-sm font-black text-slate-900 mt-1">Modo Demonstração 👁️</p>
                    <button onClick={onLogout} className="mt-3 text-blue-600 font-bold text-xs">Criar conta / Fazer Login</button>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-black text-slate-900 mt-1">
                      {effectiveUser.plano_ativo ? 'Assinatura Profissional Ativa ✅' : 'Versão Beta'}
                    </p>
                    {!effectiveUser.plano_ativo && (
                      <button onClick={() => setShowPayModal(true)} className="mt-3 text-blue-600 font-bold text-xs">
                        Fazer Upgrade agora
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {isGuestBarber && (
              <section className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-center">
                <p className="text-2xl mb-2">✂️</p>
                <h3 className="font-black text-slate-900 mb-1">Gostou do que viu?</h3>
                <p className="text-xs text-slate-500 mb-4">Crie sua conta profissional e comece a receber agendamentos hoje!</p>
                <button onClick={onLogout} className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold text-sm active:scale-95 transition-all">
                  Criar conta grátis
                </button>
              </section>
            )}

            {/* Botão de excluir conta visível e minimalista */}
            {!isGuestBarber && (
              <div className="pb-2 text-center">
                <button onClick={handleDeleteAccount}
                  className="text-[10px] text-red-400 font-bold underline underline-offset-2 hover:text-red-600 transition-colors">
                  ⚠️ Excluir minha conta permanentemente
                </button>
              </div>
            )}
            <p className="text-[9px] text-slate-400 mt-2 text-center uppercase font-bold tracking-tighter pb-4 cursor-default select-none">
              Salão Digital © 2026 · {APP_VERSION}
            </p>
          </div>
        )}

        {/* ══════════════════════════ REPORTS TAB ═══════════════════════════ */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="mb-2">
              <h2 className="text-lg font-black text-slate-900 mb-1 flex items-center gap-2" style={dk}>
                <BarChart2 size={20} className="text-blue-500" /> Relatórios
              </h2>
              <p className="text-xs text-slate-400">Análise do seu desempenho e tempo de trabalho</p>
            </div>
            {isGuestBarber && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-bold">
                ⚠️ Modo demo — os dados são simulados.
              </div>
            )}

            <ReportsSection
              appointments={appointments}
              user={effectiveUser}
              isGuest={isGuestBarber}
              onUpdateProfile={effectiveOnUpdateProfile}
              supabase={sb}
            />

            {/* ── Meta dos 30 ── */}


            {/* ── Suporte Direto ao Administrador ── */}
            <SupportChat user={effectiveUser} isGuest={isGuestBarber} />
          </div>
        )}

        {/* ══════════════════════════ CHAT COM CLIENTES ══════════════════════════ */}
        {activeTab === 'chat' && (
          <div className="p-4 max-w-md mx-auto">
            <ChatInbox role="barber" me={effectiveUser} isGuest={isGuestBarber} people={pastClients} onUnreadChange={reloadUnreadChats}/>
          </div>
        )}

        {/* ══════════════════════════ SHOP/BAR TAB ══════════════════════════ */}
        {activeTab === 'shop' && (
          <ShopBarSection
            effectiveUser={effectiveUser}
            isGuestBarber={isGuestBarber}
            sb={sb}
            activeAppointments={allAppointments}
            focusComandaId={focusComandaId}
            setFocusComandaId={setFocusComandaId}
          />
        )}
      </main>

      {/* Fidelidade e Serviços são sub-telas de Ajustes: mantém "Ajustes" aceso na barra */}
      <ArcNavBar
        activeTab={activeTab === 'services' || activeTab === 'loyalty' ? 'config' : activeTab}
        setActiveTab={setActiveTab}
        tabs={tabs}
        tabLabels={tabLabels}
        tabIcons={tabIcons}
        badges={{ chat: unreadChats, config: pendingSubCount }}
      />
    </div>
  );
};

// ─── /download: detecta Android/iOS e manda direto para a loja ───────────────
const DownloadRedirectPage = () => {
  const IOS_URL = 'https://apps.apple.com/br/app/salao-digital/id6821454030';
  const ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.rodrigosilva.salaodigital';
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);

    if (isIOS) window.location.replace(IOS_URL);
    else if (isAndroid) window.location.replace(ANDROID_URL);
    else setFallback(true); // computador: mostra os dois botões
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 bg-blue-600 rounded-[1.5rem] flex items-center justify-center mb-6 rotate-3 shadow-2xl">
        <Scissors size={34} className="text-white"/>
      </div>
      <h1 className="text-3xl font-black text-white italic mb-2">SALÃO<span className="text-blue-500">DIGITAL</span></h1>
      {!fallback ? (
        <>
          <Loader2 size={24} className="animate-spin text-blue-400 mt-6"/>
          <p className="text-slate-400 text-xs font-bold mt-3">Abrindo a loja do seu aparelho...</p>
        </>
      ) : (
        <>
          <p className="text-slate-400 text-sm mb-6">Baixe o aplicativo</p>
          <div className="w-full max-w-xs space-y-3">
            <a href={IOS_URL} className="block py-3.5 bg-white text-slate-900 rounded-2xl font-black text-sm active:scale-95">App Store (iPhone)</a>
            <a href={ANDROID_URL} className="block py-3.5 bg-white text-slate-900 rounded-2xl font-black text-sm active:scale-95">Google Play (Android)</a>
          </div>
        </>
      )}
    </div>
  );
};
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 20, fontFamily: 'monospace', fontSize: 12, color: '#b91c1c', whiteSpace: 'pre-wrap' }}>
          <b>Erro:</b>{'\n'}{String(this.state.error?.message || this.state.error)}{'\n\n'}
          {String(this.state.error?.stack || '').split('\n').slice(0, 6).join('\n')}
        </div>
      );
    }
    return this.props.children;
  }
}
 
// ─── APP PRINCIPAL ────────────────────────────────────────────────────────────
export default function App() {
  const [currentMode, setCurrentMode] = useState(null);
  const [user, setUser] = useState(null);
  useEffect(() => {
    if (!user?.id || user?.isGuest) return;
    const ping = () => { supabase.rpc('marcar_acesso', { p_id: user.id }).then(() => {}, () => {}); };
    ping();
    const onVis = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [user?.id]);
  const [barbers, setBarbers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isGuestBarber, setIsGuestBarber] = useState(false);
  const [publicBarber, setPublicBarber] = useState(null);
  const [publicComandaNumero, setPublicComandaNumero] = useState(null);
  const [publicMenuSlug, setPublicMenuSlug] = useState(null);

  // Popup de boas-vindas: só na primeira vez no aparelho
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return localStorage.getItem('salao_welcome_seen') !== 'true'; }
    catch (_) { return true; }
  });

  const handleCloseWelcome = () => {
    try { localStorage.setItem('salao_welcome_seen', 'true'); } catch (_) {}
    setShowWelcome(false);
  };

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('salao_dark_mode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    injectDarkModeCSS(isDark);
    localStorage.setItem('salao_dark_mode', isDark);
  }, [isDark]);
  useEffect(() => {
  applyNativeViewportLock();
}, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      if (localStorage.getItem('salao_dark_mode') === null) setIsDark(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const handleToggleDark = () => {
    setIsDark(d => {
      const newVal = !d;
      localStorage.setItem('salao_dark_mode', newVal);
      return newVal;
    });
  };

  useEffect(() => {
    const checkPublicRoute = async () => {
      const path = window.location.pathname;
      if (!path || path === '/') { setLoading(false); restoreSession(); return; }

      // Rota admin
      if (path === '/estrela2016-v2') { setLoading(false); return; }
// Rota de download (redireciona para a loja)
if (path.replace(/\/$/, '') === '/download') { setLoading(false); return; }
      // Rota do cardápio público
      if (path.startsWith('/cardapio/')) {
        const s = path.split('/cardapio/')[1]?.replace(/\/$/, '');
        if (s) { setPublicMenuSlug(s); setLoading(false); return; }
      }

      // Rota da vitrine da comanda (acesso via QR Code ou número)
      if (path.startsWith('/comanda/')) {
        const numero = path.split('/comanda/')[1]?.replace(/\/$/, '');
        if (numero) { setPublicComandaNumero(numero); setLoading(false); return; }
      }

      const slug = path.replace(/^\//, '').replace(/\/$/, '');
      if (!slug) { setLoading(false); restoreSession(); return; }
      try {
        const { data } = await supabase.from('profiles').select('*').eq('slug', slug).maybeSingle();
        if (data) { setPublicBarber(data); setLoading(false); return; }
      } catch (_) {}
      setLoading(false);
      restoreSession();
    };

    const restoreSession = async () => {
      try {
        const saved = localStorage.getItem('salao_user_data');
        if (!saved) return;
        const parsedUser = JSON.parse(saved);
        if (!parsedUser?.id || parsedUser?.isGuest) return;
        const { data: freshData } = await supabase.from('profiles').select('*').eq('id', parsedUser.id).maybeSingle();
        if (freshData) {
          setUser(freshData);
          setCurrentMode(freshData.role);
          localStorage.setItem('salao_user_data', JSON.stringify(freshData));
        }
      } catch (err) { console.error('Erro ao restaurar sessão:', err); }
    };

    checkPublicRoute();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      const { data: bData } = await supabase.from('profiles').select('*').eq('role', 'barber');
      if (bData) setBarbers(bData);
      if (!user || user.isGuest || isGuestBarber) return;
      const { data: aData } = await supabase
        .from('appointments').select('*')
        .or(`client_id.eq.${user.id},barber_id.eq.${user.id}`);
      if (aData) {
        const formatted = aData.map(a => ({
          ...a,
          client: a.client_name,
          service: a.service_name,
          barberId: a.barber_id,
        }));
        setAppointments(formatted);
      }
    };
    if (!loading) fetchData();

    // Realtime
    if (!loading && user && !user.isGuest) {
      const channel = supabase.channel(`app-rt-${user.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments',
          filter: `barber_id=eq.${user.id}` }, () => fetchData())
        .subscribe();
      return () => supabase.removeChannel(channel);
    }
  }, [user, isGuestBarber, loading]);

  const handleSelectMode = (mode) => {
    if (mode === 'guest') {
      setUser({ id: 'guest', name: 'Visitante', isGuest: true });
      setCurrentMode('client');
      setIsGuestBarber(false);
    } else if (mode === 'guest-barber') {
      setUser({ id: 'guest-barber', name: 'Profissional Demo', isGuest: true, isGuestBarber: true });
      setCurrentMode('barber');
      setIsGuestBarber(true);
    } else {
      setCurrentMode(mode);
      setIsGuestBarber(false);
    }
  };

  const handleLogin = async (identifier, password, directProfile = null, loginBy = 'phone') => {
    if (directProfile) {
      setUser(directProfile);
      setCurrentMode(directProfile.role);
      localStorage.setItem('salao_user_data', JSON.stringify(directProfile));
      return;
    }

    let query = supabase.from('profiles').select('*').eq('role', currentMode);

    if (loginBy === 'email') {
      query = query.eq('email', identifier).eq('password', password);
    } else {
      // telefone: senha é opcional (quem criou antes não tem email)
      query = query.eq('phone', identifier);
      if (password) query = query.eq('password', password);
    }

    const { data, error } = await query.single();
    if (error || !data) throw new Error('Dados incorretos. Verifique e tente novamente.');
    localStorage.setItem('salao_user_data', JSON.stringify(data));
    setUser(data);
    setIsGuestBarber(false);
  };

  const handleRegister = async (name, phone, password, googleUser = null, email = '') => {
    const slug = generateSlug(name, Date.now());
    const { data, error } = await supabase.from('profiles').insert([{
      name, phone, password,
      email: email || '',
      role: currentMode,
      is_visible: false, has_access: false, plano_ativo: true,
      my_services: [], available_slots: {}, available_dates: [],
      avatar_url: googleUser?.avatar_url || '', work_photos: [], custom_services: [],
      slug, onboarding_done: false, bio: '',
    }]).select().single();
    if (error) {
      if (error.code === '23505') throw new Error('Este WhatsApp já está cadastrado!');
      throw new Error(error.message);
    }
    const realSlug = generateSlug(name, data.id);
    await supabase.from('profiles').update({ slug: realSlug }).eq('id', data.id);
    const finalData = { ...data, slug: realSlug };
    localStorage.setItem('salao_user_data', JSON.stringify(finalData));
    setUser(finalData);
    setIsGuestBarber(false);
  };

  const handleUpdateStatus = async (appointmentId, status) => {
    if (user?.isGuest || isGuestBarber) return;
    const { error } = await supabase.from('appointments').update({ status }).eq('id', appointmentId);
    if (!error) {
      if (status === 'rejected') setAppointments(prev => prev.filter(a => a.id !== appointmentId));
      else setAppointments(prev => prev.map(a => a.id === appointmentId ? { ...a, status } : a));
    }
  };

  const handleUpdateProfile = async (updatedUser) => {
    try {
      const dataToSave = {
        address: updatedUser.address,
        latitude: updatedUser.latitude,
        longitude: updatedUser.longitude,
        avatar_url: updatedUser.avatar_url,
        is_visible: updatedUser.is_visible,
        plano_ativo: updatedUser.plano_ativo,
        my_services: updatedUser.my_services,
        available_dates: updatedUser.available_dates,
        available_slots: updatedUser.available_slots,
        manual_appointments: updatedUser.manual_appointments,
        appointment_duration: updatedUser.appointment_duration,
        work_photos: updatedUser.work_photos,
        custom_services: updatedUser.custom_services,
        slug: updatedUser.slug,
        onboarding_done: updatedUser.onboarding_done,
        hourly_rate: updatedUser.hourly_rate,
        bio: updatedUser.bio || '',
      };
      const { error } = await supabase.from('profiles').update(dataToSave).eq('id', updatedUser.id);
      if (error) throw error;
      setUser(updatedUser);
      localStorage.setItem('salao_user_data', JSON.stringify(updatedUser));
    } catch (error) { alert('Erro ao salvar: ' + error.message); }
  };

  // Sair da conta: encerra também a sessão do Supabase (Apple/Google),
  // senão o login social volta sozinho ao abrir a tela de entrada.
    const handleLogout = async () => {
    // remove o token de push deste aparelho
    try {
      if (user?.id && !user?.isGuest) await clearPushToken(user.id);
    } catch (_) {}

    // encerra a sessão social apenas neste aparelho
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (_) {}

    localStorage.removeItem('salao_user_data');
    setUser(null);
    setCurrentMode(null);
    setIsGuestBarber(false);
  };

  const isAdminRoute = window.location.pathname === '/estrela2016-v2';
  const isDownloadRoute = window.location.pathname.replace(/\/$/, '') === '/download';
  const isFirstTimeBarber = user && currentMode === 'barber' && !isGuestBarber && user.onboarding_done === false;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500 mb-4"/>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Sincronizando...</p>
      </div>
    );
  }

  if (isDownloadRoute) return <DownloadRedirectPage/>;
  if (isAdminRoute) return <AdminDashboard/>;
  if (publicMenuSlug) return <PublicMenuPage slug={publicMenuSlug}/>;
  if (publicComandaNumero) return <ComandaStorefrontPage numero={publicComandaNumero}/>;
  if (publicBarber) return <PublicBarberPage barber={publicBarber}/>;

  return (
    <>
      {showWelcome && !user && <WelcomePopup onClose={handleCloseWelcome}/>}
      {!currentMode && !user && (
        <WelcomeScreen onSelectMode={handleSelectMode} isDark={isDark} onToggleDark={handleToggleDark}/>
      )}
      {currentMode && !user && (
        <AuthScreen userType={currentMode} onBack={() => setCurrentMode(null)}
          onLogin={handleLogin} onRegister={handleRegister}
          isDark={isDark} onToggleDark={handleToggleDark}/>
      )}
      {user && (
        currentMode === 'barber'
          ? isFirstTimeBarber
            ? <BarberOnboarding user={user} supabase={supabase}
                onComplete={u => { setUser(u); localStorage.setItem('salao_user_data', JSON.stringify(u)); }}
                onSkip={u => { setUser(u); localStorage.setItem('salao_user_data', JSON.stringify(u)); }}/>
            : <ErrorBoundary>
                <BarberDashboard
                  user={user}
                  appointments={appointments}
                  onLogout={handleLogout}
                  onUpdateStatus={handleUpdateStatus}
                  onUpdateProfile={handleUpdateProfile}
                  MASTER_SERVICES={MASTER_SERVICES}
                  GLOBAL_TIME_SLOTS={GLOBAL_TIME_SLOTS}
                  supabase={supabase}
                  isGuestBarber={isGuestBarber}
                  isDark={isDark}
                  onToggleDark={handleToggleDark}/>
              </ErrorBoundary>
          : <ClientApp
              user={user}
              barbers={barbers}
              appointments={appointments}
              onLogout={handleLogout}
              onBookingSubmit={() => {}}
              onUpdateStatus={handleUpdateStatus}
              MASTER_SERVICES={MASTER_SERVICES}
              isDark={isDark}
              onToggleDark={handleToggleDark}
              onPatchUser={(patch) => { const u = { ...user, ...patch }; localStorage.setItem('salao_user_data', JSON.stringify(u)); setUser(u); }}/>
      )}
    </>
  );
}