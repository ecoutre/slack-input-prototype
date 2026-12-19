// AI layer. Every method is async and returns plain data so this local,
// heuristic implementation can be swapped for a real model call later.
const AI = (() => {
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const first = (s) => s.split(/[.!?]/)[0].trim();

  const DECISION = /(^decision:|\bdecided\b|\bwe will\b|let'?s go with)/i;
  const ACTION = /\b(action item|can you|could you|todo|need to|will own|i can own|by (monday|tuesday|wednesday|thursday|friday))\b/i;
  const RISK = /\b(blocked|blocking|failing|failed|broken|risk|urgent|outage)\b/i;

  async function digest(messages, users, me) {
    await delay(500);
    const name = (u) => users[u].name.split(' ')[0];
    const decisions = [], actions = [], risks = [], mentions = [];
    for (const m of messages) {
      const line = { id: m.id, who: name(m.user), text: first(m.text.replace(/^(decision|action item):\s*/i, '').replace(/@\w+\s*/g, '')) };
      if (m.text.includes('@' + me)) mentions.push(line);
      else if (DECISION.test(m.text)) decisions.push(line);
      else if (RISK.test(m.text)) risks.push(line);
      else if (ACTION.test(m.text)) actions.push(line);
    }
    const people = [...new Set(messages.map((m) => name(m.user)))];
    const headline = messages.length
      ? `${messages.length} new message${messages.length > 1 ? 's' : ''} from ${people.join(', ')}.`
      : 'You are all caught up.';
    return { headline, mentions, decisions, risks, actions };
  }

  async function rewrite(text, style) {
    await delay(350);
    let t = text.trim().replace(/\s+/g, ' ');
    if (!t) return t;
    if (style === 'shorter') {
      t = t.replace(/\b(just|really|basically|actually|very|kind of|sort of|I think that|I think)\b\s*/gi, '');
      const parts = t.split(/(?<=[.!?])\s+/);
      t = parts.slice(0, Math.max(1, Math.ceil(parts.length / 2))).join(' ');
    } else if (style === 'clearer') {
      t = t.replace(/\b(u)\b/gi, 'you').replace(/\b(pls|plz)\b/gi, 'please').replace(/\bthx\b/gi, 'thanks');
      t = t.charAt(0).toUpperCase() + t.slice(1);
      if (!/[.!?]$/.test(t)) t += '.';
    } else if (style === 'friendlier') {
      if (!/^(hey|hi|hello)/i.test(t)) t = 'Hey! ' + t.charAt(0).toLowerCase() + t.slice(1);
      if (!/(thanks|thank you|🙏)/i.test(t)) t = t.replace(/[.!]?$/, '') + ' — thanks so much! 🙏';
    }
    return t;
  }

  async function draftReply(msg, users) {
    await delay(400);
    const who = users[msg.user].name.split(' ')[0];
    if (/\?/.test(msg.text)) return `Good question, ${who} — let me check and get back to you shortly.`;
    if (RISK.test(msg.text)) return `Thanks for flagging, ${who}. Anything I can do to help unblock?`;
    if (ACTION.test(msg.text)) return `On it, ${who}. I'll follow up here when it's done.`;
    return `Thanks ${who}! 👍`;
  }

  // Answers a question by retrieving the most relevant messages across the workspace.
  async function answer(question, state) {
    await delay(650);
    const words = question.toLowerCase().match(/[a-z]{4,}/g) || [];
    const stop = new Set(['what', 'when', 'where', 'which', 'about', 'there', 'that', 'this', 'with', 'have', 'does', 'anything', 'happening', 'should']);
    const terms = words.filter((w) => !stop.has(w));
    const all = state.messages.flatMap((m) => [m, ...(state.replies[m.id] || []).map((r) => ({ ...r, ch: m.ch }))]);
    const scored = all
      .filter((m) => m.user !== 'relay')
      .map((m) => ({ m, s: terms.reduce((n, w) => n + (m.text.toLowerCase().includes(w.replace(/s$/, '')) ? 1 : 0), 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || b.m.t - a.m.t)
      .slice(0, 3);
    if (!scored.length) {
      return { text: "I couldn't find anything about that in your channels yet. Try asking about the launch, staging, or design.", sources: [] };
    }
    const chName = (id) => state.channels.find((c) => c.id === id).name;
    const lines = scored.map(({ m }) => `${state.users[m.user].name.split(' ')[0]} in #${chName(m.ch)}: “${first(m.text)}.”`);
    return { text: `Here's what I found:\n• ${lines.join('\n• ')}`, sources: scored.map(({ m }) => m.id) };
  }

  return { digest, rewrite, draftReply, answer };
})();
