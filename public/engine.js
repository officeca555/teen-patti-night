/* Teen Patti rules. Runs on the server (real games) and in the browser (practice against the computer). */
(function (root) {
const web = root.crypto && root.crypto.getRandomValues ? root.crypto : require('crypto').webcrypto;
const rand = n => { const a = new Uint32Array(1), max = Math.floor(2 ** 32 / n) * n; do web.getRandomValues(a); while (a[0] >= max); return a[0] % n; };
const id = () => Array.from({ length: 16 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[rand(32)]).join('');
const BOOT = 10, CHIPS = 1000, LOAN = 500, CAP = 8 * BOOT, POT_LIMIT = 150 * BOOT, SEATS = 8;
const TURN = 40000, SIDE = 15000;
const NAMES = ['High card', 'Pair', 'Colour', 'Sequence', 'Pure sequence', 'Trail'];
const VARIANTS = { classic: 'Classic', muflis: 'Muflis', ak47: 'AK47', joker: 'Joker', mix: 'Surprise' };
const RULE = { classic: 'Best hand wins', muflis: 'Lowest hand wins', ak47: 'A, K, 4 and 7 are jokers', joker: 'is the joker' };

/* card = {r:2..14, s:0..3}. A hand scores kind*15^3 + tie-breakers, so a bigger number is a better hand. */
function plain(h) {
  const r = h.map(c => c.r).sort((a, b) => b - a), flush = h.every(c => c.s === h[0].s), n = (k, a, b, c) => k * 3375 + a * 225 + b * 15 + c;
  if (r[0] === r[2]) return n(5, r[0], 0, 0);
  let run = 0;                                   // A-K-Q is highest, A-2-3 second, then K-Q-J down to 4-3-2
  if (r[0] === 14 && r[1] === 3 && r[2] === 2) run = 13.5; else if (r[0] - r[1] === 1 && r[1] - r[2] === 1) run = r[0];
  if (run) return n(flush ? 4 : 3, run, 0, 0);
  if (flush) return n(2, r[0], r[1], r[2]);
  if (r[0] === r[1]) return n(1, r[0], r[2], 0);
  if (r[1] === r[2]) return n(1, r[1], r[0], 0);
  return n(0, r[0], r[1], r[2]);
}
const wild = (c, v, j) => v === 'ak47' ? [14, 13, 4, 7].includes(c.r) : v === 'joker' ? c.r === j : false;
function score(h, v, j) {
  const keep = h.filter(c => !wild(c, v, j));
  if (keep.length === 3) return plain(h);
  if (!keep.length) return plain([{ r: 14, s: 0 }, { r: 14, s: 1 }, { r: 14, s: 2 }]);
  if (keep.length === 1) return plain([0, 1, 2].map(s => ({ r: keep[0].r, s })));
  let best = 0;
  for (let r = 2; r < 15; r++) for (let s = 0; s < 4; s++) if (!keep.some(c => c.r === r && c.s === s)) best = Math.max(best, plain([...keep, { r, s }]));
  return best;
}
const kind = n => NAMES[Math.floor(n / 3375)];
function deck() { const d = []; for (let r = 2; r < 15; r++) for (let s = 0; s < 4; s++) d.push({ r, s }); for (let i = 51; i; i--) { const k = rand(i + 1);[d[i], d[k]] = [d[k], d[i]]; } return d; }

class Game {
  constructor() { Object.assign(this, { phase: 'lobby', players: [], set: { variant: 'classic', hands: 10 }, hand: 0, dealer: -1, turn: null, stake: BOOT, pot: 0, deadline: 0, variant: 'classic', joker: 0, side: null, result: null, events: [], seq: 0, odds: {} }); }
  ev(k, p, n) { this.events.push({ q: ++this.seq, k, p, n }); if (this.events.length > 24) this.events.shift(); }
  get(pid) { return this.players.find(p => p.id === pid); }
  byKey(k) { return k ? this.players.find(p => p.key === k && !p.bot) : undefined; }   // id is public, key is the player's secret
  live() { return this.players.filter(p => p.in && !p.packed); }
  after(p) { const a = this.players, i = a.indexOf(p); for (let k = 1; k <= a.length; k++) { const q = a[(i + k) % a.length]; if (q.in && !q.packed) return q; } }
  before(p) { const a = this.players, i = a.indexOf(p); for (let k = 1; k <= a.length; k++) { const q = a[(i - k + a.length * 2) % a.length]; if (q.in && !q.packed) return q; } }
  host() { return this.players.find(p => !p.bot && !p.gone); }

  join(name, face, bot) {
    this.sweep();
    if (this.players.length >= SEATS) throw new Error('The table is full (8 players).');
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (!name) throw new Error('Type your name first.');
    if (this.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new Error('That name is taken. Try another.');
    const p = { id: id().slice(0, 6), key: id(), miss: 0, name, face: Math.abs(face | 0) % 8, bot: !!bot, chips: CHIPS, loan: 0, in: false, packed: false, seen: false, cards: [], bet: 0, last: '', rounds: 0, shown: false, gone: false };
    this.players.push(p); return p;
  }
  addBot() {
    const free = ['Bunty', 'Pinky', 'Chintu', 'Guddu', 'Rosy', 'Lucky', 'Tinku', 'Sweety'].filter(n => !this.players.some(p => p.name === n));
    const used = this.players.map(p => p.face), face = [0, 1, 2, 3, 4, 5, 6, 7].find(f => !used.includes(f)) ?? rand(8);
    return this.join(free[rand(free.length)], face, true);
  }
  leave(pid) {
    const p = this.get(pid); if (!p) return; p.gone = true;
    if (['bet', 'side'].includes(this.phase) && p.in && !p.packed) {
      if (this.side && (this.side.to === pid || this.side.from === pid)) this.side = null, this.phase = 'bet';
      this.pack(p);
    }
    this.sweep();
  }
  sweep() { if (!['bet', 'side', 'show'].includes(this.phase)) { this.players = this.players.filter(p => !p.gone); } else this.players = this.players.filter(p => !(p.gone && !p.in)); }

  start(now) {
    if (!['lobby', 'over'].includes(this.phase)) return;
    this.sweep(); if (this.players.length < 2) throw new Error('You need at least 2 players. Add a computer player to try it.');
    for (const p of this.players) p.chips = CHIPS, p.loan = 0;
    this.hand = 0; this.deal(now);
  }
  deal(now) {
    this.phase = 'show'; for (const p of this.players) p.in = false; this.phase = 'lobby'; this.sweep();
    if (this.players.length < 2) { this.result = null; return; }
    this.hand++; this.dealer = (this.dealer + 1) % this.players.length;
    const all = ['classic', 'muflis', 'ak47', 'joker'];
    this.variant = this.set.variant === 'mix' ? all[rand(4)] : this.set.variant; this.joker = this.variant === 'joker' ? 2 + rand(13) : 0;
    const d = deck(); this.pot = 0; this.stake = BOOT; this.side = null; this.result = null;
    for (const p of this.players) {
      if (p.chips < 4 * BOOT) p.chips += LOAN, p.loan += LOAN;
      Object.assign(p, { in: true, packed: false, seen: false, shown: false, bet: 0, last: '', rounds: 0, peek: null, cards: [d.pop(), d.pop(), d.pop()] });
      this.pay(p, BOOT);
    }
    this.phase = 'bet'; this.ev('deal'); this.pass(this.players[this.dealer], now + 1800);
  }
  pay(p, n) { p.chips -= n; p.bet += n; this.pot += n; }
  pass(from, now) { const p = this.after(from); this.turn = p.id; this.deadline = now + TURN; this.think = now + 1100 + rand(1700); this.now = now; }

  /* What this player may do right now */
  options(p) {
    const o = { see: ['bet', 'side'].includes(this.phase) && p.in && !p.packed && !p.seen };
    if (this.phase === 'side' && this.side.to === p.id) o.answer = true;
    if (this.phase !== 'bet' || this.turn !== p.id) return o;
    const k = p.seen ? 2 : 1, min = this.stake * k, live = this.live(); o.turn = true;
    if (min > p.chips) { o.allin = p.chips; return o; }
    o.bets = [min]; if (this.stake * 2 <= CAP && min * 2 <= p.chips) o.bets.push(min * 2);
    if (live.length === 2) { const q = live.find(x => x !== p); if (!p.seen || q.seen) o.show = min; else o.noshow = q.name; }
    else if (p.seen && this.before(p).seen) o.side = min, o.sideWith = this.before(p).name;
    return o;
  }
  act(pid, a, now) {
    const p = this.get(pid); if (!p) return; const o = this.options(p);
    if (a.t === 'see' && o.see) { p.seen = true; p.last = 'Seen'; this.ev('see', pid); return; }
    if (a.t === 'answer' && o.answer) return this.answer(!!a.yes, now);
    if (!o.turn) return;
    this.now = now; p.miss = 0;
    if (a.t === 'pack') return this.pack(p, now);
    if (a.t === 'bet' && o.bets && o.bets.includes(a.n)) {
      this.pay(p, a.n); this.stake = p.seen ? a.n / 2 : a.n; p.rounds++; p.last = (p.seen ? 'Chaal ' : 'Blind ') + a.n; this.ev('bet', pid, a.n);
      return this.pot >= POT_LIMIT ? this.showdown(null, now, 'Pot limit reached') : this.pass(p, now);
    }
    if (a.t === 'show' && o.show) { this.pay(p, o.show); p.last = 'Show'; this.ev('bet', pid, o.show); return this.showdown(p, now, `${p.name} asked for a show`); }
    if (a.t === 'allin' && o.allin !== undefined) { const n = p.chips; this.pay(p, n); p.last = 'All in'; this.ev('bet', pid, n); return this.showdown(null, now, `${p.name} is all in`); }
    if (a.t === 'side' && o.side) {
      const q = this.before(p); this.pay(p, o.side); p.rounds++; p.last = 'Side show'; this.ev('bet', pid, o.side); this.ev('side', pid);
      this.side = { from: pid, to: q.id }; this.phase = 'side'; this.deadline = now + SIDE; this.think = now + 1800 + rand(1200);
    }
  }
  answer(yes, now) {
    const p = this.get(this.side.from), q = this.get(this.side.to); this.side = null; this.phase = 'bet';
    if (!yes) { q.last = 'Refused'; this.ev('refuse', q.id); return this.pass(p, now); }
    p.peek = { name: q.name, cards: q.cards }; q.peek = { name: p.name, cards: p.cards };
    const lose = this.value(q) >= this.value(p) ? p : q; lose.packed = true; lose.last = 'Lost side show'; this.ev('pack', lose.id);
    this.pass(p, now);
  }
  value(p) { const n = score(p.cards, this.variant, this.joker); return this.variant === 'muflis' ? -n : n; }
  pack(p, now = this.now || Date.now()) {
    p.packed = true; p.last = 'Packed'; this.ev('pack', p.id); const live = this.live();
    if (live.length === 1) return this.win(live, now, 'Everyone else packed', 5500);
    if (this.turn === p.id) this.pass(p, now);
  }
  showdown(asker, now, why) {
    const live = this.live(); for (const p of live) p.shown = true;
    const top = Math.max(...live.map(p => this.value(p))); let w = live.filter(p => this.value(p) === top);
    if (asker && w.length > 1) w = w.filter(p => p !== asker);        // equal hands: whoever paid for the show loses
    this.win(w, now, why, 10000);
  }
  win(w, now, why, ms) {
    const each = Math.floor(this.pot / w.length); w.forEach((p, i) => p.chips += each + (i ? 0 : this.pot - each * w.length));
    this.result = { ids: w.map(p => p.id), names: w.map(p => p.name), pot: this.pot, why, kind: w[0].shown ? kind(score(w[0].cards, this.variant, this.joker)) : '' };
    this.phase = 'show'; this.turn = null; this.side = null; this.deadline = now + ms; this.ev('win', w[0].id, this.pot);
  }
  next(now) { if (this.phase !== 'show') return; if (this.hand >= this.set.hands) { this.phase = 'over'; this.ev('over'); this.sweep(); } else this.deal(now); }

  stop() { if (this.phase !== 'show') for (const p of this.players) p.chips += p.bet, p.bet = 0; this.pot = 0; this.side = null; this.turn = null; this.phase = 'over'; this.ev('over'); this.sweep(); } // an unfinished hand is refunded

  /* Call a few times a second. Returns true when something changed. */
  tick(now) {
    const q = this.seq, ph = this.phase;
    if (ph === 'show' && now >= this.deadline) { this.next(now); return true; }
    if (ph === 'side') { const p = this.get(this.side.to); if (p.bot && now >= this.think) this.answer(this.luck(p) > .55, now); else if (now >= this.deadline) this.answer(false, now); }
    if (ph === 'bet') { const p = this.get(this.turn); if (p.bot) { if (now >= this.think) this.bot(p, now); } else if (now >= this.deadline) { this.now = now; if (++p.miss > 1) this.leave(p.id); else this.pack(p, now); } }   // away for two turns: give up the seat
    return q !== this.seq || ph !== this.phase;
  }
  /* 0..1: share of random hands this hand beats */
  luck(p) {
    const k = this.variant + this.joker;
    this.odds[k] ??= Array.from({ length: 600 }, () => { const d = deck(), n = score(d.slice(0, 3), this.variant, this.joker); return this.variant === 'muflis' ? -n : n; }).sort((a, b) => a - b);
    const v = this.value(p); return this.odds[k].filter(x => x < v).length / 600;
  }
  bot(p, now) {
    const r = rand(100) / 100;
    if (!p.seen && r < [.25, .45, .7][Math.min(2, p.rounds)] + (this.stake > 4 * BOOT ? .25 : 0)) { this.act(p.id, { t: 'see' }, now); this.think = now + 900 + rand(1200); return; }
    const o = this.options(p); if (o.allin !== undefined) return this.act(p.id, { t: !p.seen || this.luck(p) > .6 ? 'allin' : 'pack' }, now);
    const up = o.bets[1], low = o.bets[0];
    if (!p.seen) return this.act(p.id, o.show && p.rounds > 2 && r > .5 ? { t: 'show' } : { t: 'bet', n: up && r > .78 ? up : low }, now);
    const l = this.luck(p), heat = Math.min(.3, this.stake / CAP * .3) + Math.min(.15, p.rounds * .03);
    if (l < .3 + heat && r < .85) return this.act(p.id, { t: 'pack' }, now);
    if (o.show && (l < .8 || p.rounds > 4) && r > .35) return this.act(p.id, { t: 'show' }, now);
    if (o.side && l > .45 && r > .7) return this.act(p.id, { t: 'side' }, now);
    this.act(p.id, { t: 'bet', n: up && l > .8 && r > .4 ? up : low }, now);
  }

  /* What one screen may know. The wall gets nobody's cards until a show; a phone gets only its own, once seen. */
  view(pid, now) {
    const me = pid && this.get(pid), v = this.variant, j = this.joker, open = p => ({ cards: p.cards.map(c => ({ ...c, w: wild(c, v, j) })), kind: kind(score(p.cards, v, j)) });
    const out = {
      phase: this.phase, set: this.set, hand: this.hand, pot: this.pot, stake: this.stake, turn: this.turn, side: this.side, result: this.result, variant: v, joker: j,
      left: Math.max(0, this.deadline - now), total: this.phase === 'side' ? SIDE : TURN, events: this.events.slice(-12), host: this.host()?.id, dealer: this.players[this.dealer]?.id,
      players: this.players.map(p => ({ id: p.id, name: p.name, face: p.face, bot: p.bot, chips: p.chips, loan: p.loan, in: p.in, packed: p.packed, seen: p.seen, bet: p.bet, last: p.last, off: !!p.off, ...(p.shown ? open(p) : {}) }))
    };
    if (me) out.me = { id: me.id, options: this.options(me), ...(me.seen || me.shown ? open(me) : {}), peek: me.peek };
    return out;
  }
}
const api = { Game, score, plain, kind, id, VARIANTS, RULE, BOOT, CHIPS };
if (typeof module !== 'undefined') module.exports = api; else root.TP = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
