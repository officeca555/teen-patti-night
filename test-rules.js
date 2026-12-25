// node test-rules.js : checks hand ranking, betting rules, secrecy, and thousands of full computer games
const assert = require('assert'), { Game, score, kind, CHIPS } = require('./public/engine.js');
const S = 'shdc', R = { T: 10, J: 11, Q: 12, K: 13, A: 14 }, h = t => t.split(' ').map(c => ({ r: R[c[0]] || +c[0], s: S.indexOf(c[1]) }));
const order = ['As Ah Ac', '2s 2h 2c', 'As Ks Qs', 'As 2s 3s', 'Ks Qs Js', '4s 3s 2s', 'As Kh Qs', 'As 2h 3s', 'Ks Qh Js', '4s 3h 2s', 'As Ks Js', '5s 3s 2s', 'As Ah Kc', 'As Ah 2c', '2s 2h Ac', 'As Kh Jc', '5s 3h 2c'];
for (let i = 1; i < order.length; i++) assert(score(h(order[i - 1])) > score(h(order[i])), order[i - 1] + ' beats ' + order[i]);
assert.equal(kind(score(h('As 9h 9c'), 'ak47')), 'Trail'); assert.equal(kind(score(h('5s 6s 9c'), 'joker', 9)), 'Pure sequence'); assert.equal(kind(score(h('2s 9h 7c'), 'joker', 7)), 'Pair');
// betting
let g = new Game(), a = g.join('A', 0), b = g.join('B', 1), c = g.join('C', 2); assert.throws(() => g.join('a', 1)); g.start(0);
assert.equal(g.pot, 30); const [x, y, z] = [g.get(g.turn), g.after(g.get(g.turn)), g.before(g.get(g.turn))];
assert.deepEqual(g.options(x).bets, [10, 20]); g.act(y.id, { t: 'bet', n: 10 }, 0); assert.equal(g.pot, 30, 'out of turn ignored'); g.act(x.id, { t: 'bet', n: 500 }, 0); assert.equal(g.pot, 30, 'made-up amount ignored');
g.act(x.id, { t: 'bet', n: 20 }, 0); g.act(y.id, { t: 'see' }, 0); assert.deepEqual(g.options(y).bets, [40, 80]); assert(!g.options(y).side, 'no side show against a blind player');
assert(!JSON.stringify(g.view(null, 0)).includes('"cards"'), 'wall sees no cards'); assert(!g.view(x.id, 0).me.cards, 'blind phone gets no cards'); assert.equal(g.view(y.id, 0).me.cards.length, 3);
g.act(y.id, { t: 'bet', n: 40 }, 0); assert.equal(g.stake, 20); g.act(z.id, { t: 'see' }, 0); assert(g.options(z).side); g.act(z.id, { t: 'side' }, 0); assert.equal(g.phase, 'side'); g.act(y.id, { t: 'answer', yes: true }, 0); assert.equal(g.live().length, 2);
const s = g.live().find(p => p.seen); assert.equal(g.turn, x.id); g.act(x.id, { t: 'bet', n: 20 }, 0); assert.equal(g.options(s).show, undefined, 'seen cannot ask a blind player for a show'); g.act(s.id, { t: 'bet', n: 40 }, 0); assert.equal(g.options(x).show, 20); g.act(x.id, { t: 'show' }, 0); assert.equal(g.phase, 'show');
// secrecy and people who walk away
assert(!g.players.some(p => JSON.stringify(g.players.map(q => g.view(q.id, 0))).includes(p.key)), 'no screen is ever sent a secret key');
g = new Game(); g.join('A', 0); g.join('B', 1); g.join('C', 2); g.start(0); { let t = 0; while (g.players.length > 1 && t < 3e6) g.tick(t += 1000); assert(g.players.length <= 1, 'absent players lose their seat'); }
// full games: chips never appear or vanish, every game ends
let hands = 0, shows = 0;
for (let n = 0; n < 400; n++) {
  g = new Game(); g.set = { variant: ['classic', 'muflis', 'ak47', 'joker', 'mix'][n % 5], hands: 10 }; for (let i = 0; i < 2 + n % 7; i++) g.addBot(); let t = 0, k = 0; g.start(t);
  while (g.phase !== 'over') { t += 400; g.tick(t); assert(++k < 200000); if (g.phase === 'show') shows += g.players.some(p => p.shown) && g.left !== g.hand ? (g.left = g.hand, 1) : 0; const sum = g.players.reduce((q, p) => q + p.chips - p.loan, 0) + (['bet', 'side'].includes(g.phase) ? g.pot : 0); assert.equal(sum, CHIPS * g.players.length); assert(g.players.every(p => p.chips >= 0)); }
  hands += g.hand;
}
console.log(`All rules pass. ${hands} hands played by the computer, ${Math.round(shows / hands * 100)}% ended in a show.`);
