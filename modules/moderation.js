'use strict';
const fs = require('fs');
const path = require('path');
const { box, num } = require('./ui');

/** Extra group tools under $ (the original kick/ban/warn/mute/antilink/tagall... live in main.js, also under $). */
function createModeration({ store, world, economy, root, now = Date.now, log = console, isAdminFn }) {
  const F = () => store.data.flood;
  const hits = new Map();         // `${chat}|${user}` -> [timestamps]
  const noticed = new Map();
  const warnFile = path.join(root, 'data', 'warnings.json');
  const adminOk = async (c) => { if (c.isOwner) return true; try { return !!(c.getIsAdmin && await c.getIsAdmin()); } catch (_) { return false; } };
  const groupOnly = (c) => { if (!c.isGroup) { c.reply(box('👥 GROUP', ['This command works in groups only.'])); return true; } return false; };

  const cmds = {
    async antiflood(c, a) {
      if (groupOnly(c)) return; if (!(await adminOk(c))) return c.reply(box('🔒 ADMINS ONLY', ['Only group admins can change this.']));
      const v = String(a).trim().toLowerCase(); const cur = F()[c.chatId] || { on: false, limit: 6 };
      if (v === 'on' || v === 'off') cur.on = v === 'on'; else if (/^\d+$/.test(v) && +v >= 3 && +v <= 20) { cur.limit = +v; cur.on = true; }
      else return c.reply(box('🌊 ANTIFLOOD', [`Status: ${cur.on ? 'ON' : 'OFF'}  •  limit: ${cur.limit} messages / 10s`, 'Use $antiflood on | off | <3-20>', 'Members who flood get their messages deleted', '(the bot must be a group admin).']));
      F()[c.chatId] = cur; store.save(); return c.reply(box('🌊 ANTIFLOOD', [cur.on ? `✅ ON — limit ${cur.limit} messages / 10s` : '🔕 OFF']));
    },
    async groupstats(c) {
      if (groupOnly(c)) return; let meta = null; try { meta = await c.sock.groupMetadata(c.chatId); } catch (_) {}
      const wg = world._data().groups[c.chatId]; const top = wg ? Object.entries(wg.members).sort((a, b) => b[1] - a[1]).slice(0, 3) : [];
      return c.reply(box('📊 GROUP STATS', [...(meta ? [`👥 Members: ${num((meta.participants || []).length)}`, `🛡️ Admins: ${num((meta.participants || []).filter((p) => p.admin).length)}`] : ['(member data unavailable)']), `📈 World XP: ${num(wg ? wg.xp : 0)}`, ...top.map(([j, x], i) => `${['🥇', '🥈', '🥉'][i]} ${economy.label(j)} — ${num(x)} XP`), `🌊 Antiflood: ${F()[c.chatId] && F()[c.chatId].on ? 'ON' : 'OFF'}`]));
    },
    async members(c) { if (groupOnly(c)) return; try { const m = await c.sock.groupMetadata(c.chatId); return c.reply(box('👥 MEMBERS', [`Total: ${num(m.participants.length)}`, `Admins: ${num(m.participants.filter((p) => p.admin).length)}`])); } catch (_) { return c.reply(box('👥 MEMBERS', ['Could not read the member list.'])); } },
    async poll(c, a) {
      const parts = String(a).split('|').map((x) => x.trim()).filter(Boolean);
      if (parts.length < 3 || parts.length > 13) return c.reply(box('📊 POLL', ['Use $poll Question | option 1 | option 2 | ...', '(2-12 options)']));
      try { await c.sock.sendMessage(c.chatId, { poll: { name: parts[0].slice(0, 200), values: parts.slice(1).map((x) => x.slice(0, 80)), selectableCount: 1 } }); } catch (e) { log.error('[mod] poll failed:', e.message); await c.reply('⚠️ Could not create the poll.'); }
    },
    async resetwarn(c) {
      if (groupOnly(c)) return; if (!(await adminOk(c))) return c.reply(box('🔒 ADMINS ONLY', ['Only group admins can reset warnings.']));
      const t = c.target; if (!t) return c.reply(box('⚠️ RESETWARN', ['Use $resetwarn @user (or reply to them).']));
      let data = {}; try { data = JSON.parse(fs.readFileSync(warnFile, 'utf8')); } catch (_) {}
      if (data[c.chatId] && data[c.chatId][t]) { delete data[c.chatId][t]; try { fs.writeFileSync(warnFile, JSON.stringify(data)); } catch (e) { return c.reply(box('⚠️ RESETWARN', ['❌ Could not save.'])); } return c.reply(box('✅ WARNINGS CLEARED', [`${economy.label(t)} now has 0 warnings.`])); }
      return c.reply(box('⚠️ RESETWARN', [`${economy.label(t)} has no warnings.`]));
    },
  };
  const aliases = { antispam: 'antiflood', stats: undefined };
  delete aliases.stats;

  /** Called for every group message. Returns true if the message was removed for flooding. */
  async function guard(raw) {
    const cfg = F()[raw.chatId]; if (!cfg || !cfg.on || !raw.isGroup || raw.message.key.fromMe || raw.isOwner) return false;
    const k = `${raw.chatId}|${raw.senderId}`; const t = now(); const arr = (hits.get(k) || []).filter((x) => t - x < 10000); arr.push(t); hits.set(k, arr); if (hits.size > 5000) hits.clear();
    if (arr.length <= cfg.limit) return false;
    if (isAdminFn) { try { const r = await isAdminFn(raw.sock, raw.chatId, raw.senderId); if (r && r.isSenderAdmin) return false; } catch (_) {} }
    try { await raw.sock.sendMessage(raw.chatId, { delete: raw.message.key }); } catch (e) { log.error('[mod] could not delete flood message (is the bot admin?)', e.message); return false; }
    if (t - (noticed.get(k) || 0) > 30000) { noticed.set(k, t); try { await raw.sock.sendMessage(raw.chatId, { text: box('🌊 SLOW DOWN', [`@${raw.senderId.split('@')[0]}, please do not flood the chat.`]), mentions: [raw.senderId] }); } catch (_) {} }
    return true;
  }
  return { cmds, aliases, guard };
}
module.exports = { createModeration };
