'use strict';
const API = (window.YC_API_BASE || '').replace(/\/$/, '');
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); Object.assign(n, props); kids.flat().forEach((k) => n.append(k)); return n; };
const naira = (n) => '₦' + Number(n).toLocaleString('en-US');
let token = localStorage.getItem('yc_token') || '', me = null, cfg = {};

function show(msg, kind) { const m = $('msg'); m.replaceChildren(); if (msg) m.append(el('div', { className: 'msg ' + (kind || '') , textContent: msg })); }
async function api(path, body) {
  const opt = { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } };
  if (body !== undefined) { opt.method = 'POST'; opt.body = JSON.stringify(body); }
  let r; try { r = await fetch(API + path, opt); } catch (e) { throw new Error('Cannot reach the server. Check your internet or try again in a minute (free servers wake up slowly).'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 401 && token) signOut(); throw new Error(j.error || 'Something went wrong'); } return j;
}
function signOut() { token = ''; me = null; localStorage.removeItem('yc_token'); $('home').classList.add('hidden'); $('login').classList.remove('hidden'); $('step1').classList.remove('hidden'); $('step2').classList.add('hidden'); }
function setSession(r) { token = r.token; localStorage.setItem('yc_token', token); me = r.account; show(''); start(); }

async function boot() {
  try { cfg = await api('/api/config'); } catch (e) { show(e.message, 'err'); }
  if (token) { try { me = await api('/api/me'); return start(); } catch (e) { /* fall through to login */ } }
  $('login').classList.remove('hidden'); initGoogle();
}
function initGoogle() {
  if (!cfg.googleClientId) return; const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = () => { try { google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: async (resp) => { try { setSession(await api('/api/auth/google', { idToken: resp.credential })); } catch (e) { show(e.message, 'err'); } } }); $('g_id').classList.remove('hidden'); google.accounts.id.renderButton($('g_id'), { theme: 'filled_black', size: 'large', text: 'continue_with' }); } catch (_) {} };
  document.head.append(s);
}
$('sendCode').onclick = async () => {
  const email = $('email').value.trim(); $('sendCode').disabled = true;
  try { const r = await api('/api/auth/request', { email }); $('sentTo').textContent = r.channels.includes('whatsapp') ? 'Code sent to your WhatsApp (and e-mail if configured).' : r.channels.includes('server-log') ? 'Code printed in your server logs (Render > Logs).' : 'We e-mailed you a 6-digit code. It expires in 10 minutes.'; $('step1').classList.add('hidden'); $('step2').classList.remove('hidden'); show(''); }
  catch (e) { show(e.message, 'err'); } $('sendCode').disabled = false;
};
$('verify').onclick = async () => { try { setSession(await api('/api/auth/verify', { email: $('email').value.trim(), code: $('code').value })); } catch (e) { show(e.message, 'err'); } };
$('back').onclick = () => { $('step2').classList.add('hidden'); $('step1').classList.remove('hidden'); };
$('logout').onclick = signOut;

function start() {
  $('login').classList.add('hidden'); $('home').classList.remove('hidden');
  const owner = me.role === 'owner'; $('who').textContent = me.email;
  const rb = $('roleBadge'); rb.textContent = owner ? 'OWNER' : me.premium ? 'PREMIUM' : 'FREE'; rb.className = 'badge ' + (owner || me.premium ? 'ok' : 'warn');
  $('planLine').textContent = owner ? 'Full access — no subscription needed' : me.premium ? 'Premium until ' + new Date(me.premiumUntil).toDateString() : 'Free plan';
  const tabs = [['dash', 'Dashboard']]; if (!owner) tabs.push(['sub', 'Subscription']); if (owner) tabs.push(['settings', 'Settings'], ['admin', 'Admin']);
  const bar = $('tabs'); bar.replaceChildren(...tabs.map(([id, label]) => el('button', { textContent: label, onclick: () => openTab(id) })));
  openTab('dash');
}
function openTab(id) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.add('hidden')); $('tab-' + id).classList.remove('hidden');
  [...$('tabs').children].forEach((b) => b.classList.toggle('on', b.textContent.toLowerCase().startsWith(id === 'dash' ? 'dash' : id === 'sub' ? 'subs' : id)));
  ({ dash: renderDash, sub: renderSub, settings: renderSettings, admin: renderAdmin })[id]();
}
async function renderDash() {
  const box = $('tab-dash'); box.replaceChildren(el('div', { className: 'card', textContent: 'Loading…' }));
  try {
    const s = await api('/api/bot/status'); const kids = [el('div', { className: 'card' }, el('h2', { textContent: 'Bot status' }), el('div', { className: 'row' }, el('span', { textContent: 'WhatsApp' }), el('span', { className: 'badge ' + (s.connected ? 'ok' : 'bad'), textContent: s.connected ? 'ONLINE' : 'OFFLINE' })), el('div', { className: 'row' }, el('span', { textContent: 'Number' }), el('span', { textContent: s.number || '—' })), el('div', { className: 'row' }, el('span', { textContent: 'Uptime' }), el('span', { textContent: Math.round(s.uptimeSec / 60) + ' min' })))];
    if (me.role === 'owner') { const p = await api('/api/admin/pairing'); const c = el('div', { className: 'card' }, el('h2', { textContent: 'Link WhatsApp' }), el('p', { className: 'small-t', textContent: p.hint })); if (p.pairingCode) c.append(el('div', { className: 'code', textContent: p.pairingCode })); kids.push(c); const o = await api('/api/admin/overview'); kids.push(el('div', { className: 'card' }, el('h2', { textContent: 'Overview' }), el('div', { className: 'row' }, el('span', { textContent: 'App users' }), el('b', { textContent: o.users })), el('div', { className: 'row' }, el('span', { textContent: 'Premium users' }), el('b', { textContent: o.premium })), el('div', { className: 'row' }, el('span', { textContent: 'Payments waiting' }), el('b', { textContent: o.pending })))); }
    else kids.push(el('div', { className: 'card' }, el('h2', { textContent: 'Use the bot' }), el('p', { className: 'small-t', textContent: 'Open WhatsApp and send $menu to the bot. Commands start with $.' })));
    box.replaceChildren(...kids);
  } catch (e) { show(e.message, 'err'); }
}
async function renderSub() {
  const box = $('tab-sub'); box.replaceChildren(); let d; try { d = await api('/api/plans'); } catch (e) { return show(e.message, 'err'); }
  if (me.premium) box.append(el('div', { className: 'card' }, el('b', { textContent: '✅ Premium is active' })));
  const wa = el('input', { placeholder: 'Your WhatsApp number (e.g. 0703…)', inputMode: 'tel' }), nm = el('input', { placeholder: 'Name on your bank transfer' });
  const out = el('div'); const plans = el('div', { className: 'card' }, el('h2', { textContent: 'Choose a plan' }), wa, nm);
  d.plans.forEach((p) => plans.append(el('button', { textContent: `${p.name} — ${naira(p.price)}`, onclick: async () => { try { const r = await api('/api/pay/manual', { planId: p.id, whatsapp: wa.value, senderName: nm.value }); out.replaceChildren(el('div', { className: 'msg ok', textContent: r.instructions }), el('div', { className: 'card' }, el('div', { className: 'row' }, el('span', { textContent: 'Bank' }), el('b', { textContent: d.payment.bank })), el('div', { className: 'row' }, el('span', { textContent: 'Account number' }), el('b', { textContent: d.payment.accountNumber })), d.payment.accountName ? el('div', { className: 'row' }, el('span', { textContent: 'Account name' }), el('b', { textContent: d.payment.accountName })) : '', el('div', { className: 'row' }, el('span', { textContent: 'Reference' }), el('b', { textContent: r.payment.ref })), el('div', { className: 'row' }, el('span', { textContent: 'Amount' }), el('b', { textContent: naira(r.payment.amount) })))); loadMine(); } catch (e) { show(e.message, 'err'); } } })));
  if (d.paystack) plans.append(el('p', { className: 'small-t', textContent: 'Instant card/bank checkout is enabled: ask the owner for the pay link flow.' }));
  const mine = el('div', { className: 'card' }, el('h2', { textContent: 'My payments' })); const list = el('div'); mine.append(list);
  async function loadMine() { const r = await api('/api/pay/mine'); list.replaceChildren(...(r.payments.length ? r.payments.map((p) => el('div', { className: 'row' }, el('span', { textContent: `${p.ref} • ${naira(p.amount)}` }), el('span', { className: 'badge ' + (p.status === 'approved' ? 'ok' : p.status === 'pending' ? 'warn' : 'bad'), textContent: p.status.toUpperCase() }))) : [el('span', { className: 'small-t', textContent: 'No payments yet.' })])); }
  box.append(plans, out, mine); loadMine().catch(() => {});
}
async function renderSettings() {
  const box = $('tab-settings'); box.replaceChildren(); try {
    const f = await api('/api/admin/features'); const o = await api('/api/admin/overview'); const card = el('div', { className: 'card' }, el('h2', { textContent: 'Bot features (everywhere)' }));
    f.features.forEach((x) => { const cb = el('input', { type: 'checkbox', checked: x.on, onchange: async () => { try { await api('/api/admin/features', { id: x.id, on: cb.checked }); show(x.label + (cb.checked ? ' enabled' : ' disabled'), 'ok'); } catch (e) { cb.checked = !cb.checked; show(e.message, 'err'); } } }); card.append(el('div', { className: 'row' }, el('span', { textContent: x.label }), el('label', { className: 'switch' }, cb, el('span')))); });
    const mcb = el('input', { type: 'checkbox', checked: o.maintenance, onchange: async () => { try { await api('/api/admin/maintenance', { on: mcb.checked }); show('Maintenance ' + (mcb.checked ? 'ON' : 'OFF'), 'ok'); } catch (e) { mcb.checked = !mcb.checked; show(e.message, 'err'); } } });
    card.append(el('div', { className: 'row' }, el('span', { textContent: '🛠️ Maintenance mode' }), el('label', { className: 'switch' }, mcb, el('span')))); box.append(card);
  } catch (e) { show(e.message, 'err'); }
}
async function renderAdmin() {
  const box = $('tab-admin'); box.replaceChildren(); try {
    const pend = await api('/api/admin/payments?status=pending'); const c1 = el('div', { className: 'card' }, el('h2', { textContent: 'Payments waiting' }));
    if (!pend.payments.length) c1.append(el('span', { className: 'small-t', textContent: 'Nothing waiting 🎉' }));
    pend.payments.forEach((p) => c1.append(el('div', { className: 'row' }, el('div', {}, el('b', { textContent: `${p.ref} • ${naira(p.amount)}` }), el('div', { className: 'small-t', textContent: `${p.senderName || p.email} • ${p.planName}` })), el('div', {}, el('button', { className: 'small', textContent: 'Approve', onclick: async () => { try { await api(`/api/admin/payments/${p.id}/approve`, {}); show('Approved ' + p.ref, 'ok'); renderAdmin(); } catch (e) { show(e.message, 'err'); } } }), el('button', { className: 'small ghost', textContent: 'Reject', onclick: async () => { try { await api(`/api/admin/payments/${p.id}/reject`, {}); renderAdmin(); } catch (e) { show(e.message, 'err'); } } })))));
    const ge = el('input', { placeholder: 'user e-mail', type: 'email' }), gd = el('input', { placeholder: 'days', inputMode: 'numeric' }), gw = el('input', { placeholder: 'WhatsApp number (optional)' });
    const c2 = el('div', { className: 'card' }, el('h2', { textContent: 'Give premium' }), ge, gd, gw, el('button', { textContent: 'Grant', onclick: async () => { try { await api('/api/admin/grant', { email: ge.value, days: gd.value, whatsapp: gw.value }); show('Premium granted', 'ok'); } catch (e) { show(e.message, 'err'); } } }));
    const u = await api('/api/admin/users'); const c3 = el('div', { className: 'card' }, el('h2', { textContent: `Users (${u.users.length})` })); u.users.slice(0, 50).forEach((x) => c3.append(el('div', { className: 'row' }, el('span', { textContent: x.email }), el('span', { className: 'badge ' + (x.premium ? 'ok' : ''), textContent: x.premium ? 'PREMIUM' : 'FREE' }))));
    box.append(c1, c2, c3);
  } catch (e) { show(e.message, 'err'); }
}
boot();
