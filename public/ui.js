/* Draws the wall (UI.wall) and the phone (UI.phone) from what the server sends. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SUIT=['M50 4C62 24 94 40 94 64c0 22-28 28-38 12 0 10 4 16 10 20H34c6-4 10-10 10-20C34 92 6 86 6 64 6 40 38 24 50 4Z','M50 94C20 68 4 52 4 31 4 6 38 2 50 26 62 2 96 6 96 31c0 21-16 37-46 63Z','M50 3 87 50 50 97 13 50Z','M50 4a22 22 0 0 1 19 33 22 22 0 1 1-13 37c0 11 4 18 10 22H34c6-4 10-11 10-22a22 22 0 1 1-13-37A22 22 0 0 1 50 4Z'];
const RANK={11:'J',12:'Q',13:'K',14:'A'}, rank=r=>RANK[r]||r;
const card=c=>c?`<span class="card${c.s==1||c.s==2?' r':''}${c.w?' w':''}" role="img" aria-label="${rank(c.r)} of ${['spades','hearts','diamonds','clubs'][c.s]}${c.w?', joker':''}"><b>${rank(c.r)}</b><svg viewBox="0 0 100 100"><path d="${SUIT[c.s]}"/></svg></span>`:'<span class="card back"></span>';
const three=cs=>[0,1,2].map(i=>card(cs&&cs[i])).join('');
// eight faces: skin, background, hair, then what makes each one different
const F=[['#c98a5b','#0c7f86','#22141c','turban'],['#e0a878','#ffbb2e','#2b1620','bun'],['#9a6238','#fff4e0','#1d1118','tache'],['#d79a6a','#7a3fa0','#3a1a22','long'],['#b87a4a','#e8622c','#e9e4e0','beard'],['#8b5530','#36b3b0','#20121a','curls'],['#e6b48a','#2d5fb8','#4a2a20','cap'],['#c48858','#e58aa8','#c9c2c4','specs']];
function face(i){const [s,b,h,k]=F[i%8],D='#201018';
 const back={long:`<path d="M22 88V44a28 28 0 0 1 56 0v44Z" fill="${h}"/>`,bun:`<circle cx="50" cy="14" r="11" fill="${h}"/><path d="M23 52a27 29 0 0 1 54 0Z" fill="${h}"/>`,curls:[24,36,50,64,76].map((x,n)=>`<circle cx="${x}" cy="${[38,25,20,25,38][n]}" r="13" fill="${h}"/>`).join('')}[k]||'';
 const top={turban:`<path d="M22 44C18 14 40 8 52 10c20 0 32 14 26 34C62 32 40 32 22 44Z" fill="#d3215f"/><path d="M26 34C40 20 60 18 76 28M34 22c12-6 26-6 36 0" stroke="#ffbb2e" stroke-width="3" fill="none"/><circle cx="52" cy="24" r="5" fill="#fff4e0"/>`,
  bun:`<path d="M26 46C28 22 72 22 74 46 64 34 54 32 50 28 46 32 36 34 26 46Z" fill="${h}"/><circle cx="50" cy="40" r="3" fill="#d3202f"/><circle cx="25" cy="64" r="4" fill="#ffbb2e"/><circle cx="75" cy="64" r="4" fill="#ffbb2e"/>`,
  tache:`<path d="M26 42C26 18 74 14 75 42 62 30 44 34 26 42Z" fill="${h}"/><path d="M50 65c-8-5-18-2-22-8 0 12 14 15 22 11 8 4 22 1 22-11-4 6-14 3-22 8Z" fill="${h}"/>`,
  long:`<path d="M26 48C26 20 74 20 74 48 66 38 60 30 44 30 40 38 32 40 26 48Z" fill="${h}"/><circle cx="50" cy="41" r="2.6" fill="#d3202f"/>`,
  beard:`<path d="M26 40C28 18 72 18 74 40 62 32 38 32 26 40Z" fill="${h}"/><path d="M25 54c0 44 50 44 50 0-4 10-10 10-25 9-15 1-21 1-25-9Z" fill="${h}"/><path d="M42 72q8 5 16 0" stroke="${D}" stroke-width="3" fill="none"/>`,
  curls:`<path d="M27 42C32 28 68 28 73 42 60 36 40 36 27 42Z" fill="${h}"/>`,
  cap:`<path d="M24 42C24 14 76 14 76 42Z" fill="#d3202f"/><path d="M22 40h70q-6 8-22 6H22Z" fill="#8f1420"/>`,
  specs:`<path d="M25 44C26 18 74 18 75 44 66 32 34 32 25 44Z" fill="${h}"/><g fill="none" stroke="${D}" stroke-width="3"><circle cx="39" cy="52" r="9"/><circle cx="61" cy="52" r="9"/><path d="M48 52h4"/></g>`}[k];
 return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><g><path fill="${b}" d="M0 0h100v100H0z"/>${back}<path d="M12 104c2-20 20-24 38-24s36 4 38 24Z" fill="${['#ffbb2e','#d3215f','#2d5fb8','#0c7f86','#fff4e0','#d3202f','#ffbb2e','#7a3fa0'][i%8]}"/><path d="M42 70h16v14q-8 7-16 0Z" fill="${s}"/><ellipse cx="50" cy="52" rx="25" ry="28" fill="${s}"/><path d="M58 26c26 8 22 48-6 54 14-14 16-36 6-54Z" fill="#20101822"/><ellipse cx="40" cy="52" rx="3.4" ry="4.2" fill="${D}"/><ellipse cx="60" cy="52" rx="3.4" ry="4.2" fill="${D}"/>${k=='beard'||k=='tache'?'':`<path d="M41 66q9 8 18 0" stroke="${D}" stroke-width="3" fill="none" stroke-linecap="round"/>`}${top}</g><circle cx="50" cy="50" r="47" fill="none" stroke="#fff4e0" stroke-width="5"/></svg>`}
const petals=Array.from({length:28},(_,i)=>`<use href="#buta" transform="rotate(${i*360/28} 50 50)"/>`).join('');
const cloth=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><path id="buta" d="M50 3.5c2.6 2.6 2.6 5.6 0 7.4-2.6-1.8-2.6-4.8 0-7.4Z"/></defs><g fill="#ffbb2e">${petals}</g><circle cx="50" cy="50" r="37" fill="none" stroke="#ffbb2e" stroke-width=".7" stroke-dasharray="2 1.4"/><circle cx="50" cy="50" r="36" fill="#b8174f"/></svg>`;
function qr(url){const q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})}
const rule=v=>v.variant==='joker'?`Joker: every ${rank(v.joker)} is wild`:`${TP.VARIANTS[v.variant]}: ${TP.RULE[v.variant].replace(/^[BL]/,c=>c.toLowerCase())}`;

/* sound, only on the wall */
let ac;const wake=()=>{try{ac??=new AudioContext();ac.resume()}catch{}};
const beep=(f,at=0,d=.12,t='triangle',v=.16)=>{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)};
const SND={deal(){for(let i=0;i<9;i++)beep(190+i%3*30,i*.08,.05,'square',.07)},bet(){beep(1900,0,.05);beep(2500,.06,.09)},see(){beep(520,0,.1);beep(700,.08,.1)},pack(){beep(200,0,.2,'sawtooth',.07)},side(){beep(620,0,.12);beep(620,.16,.12)},win(){[523,659,784,1047,1319].forEach((f,i)=>beep(f,i*.1,.32))},over(){[523,523,659,784,1047].forEach((f,i)=>beep(f,i*.16,.4))}};

/* opt: {url, act(action) or null, qr:bool} */
function wall(el,v,opt={}){
  const st=el._s??={q:v.events.at(-1)?.q||0};el.classList.add('wall');
  const fresh=v.events.filter(e=>e.q>st.q);st.q=v.events.at(-1)?.q||st.q;
  if(v.phase==='lobby'){
    if(el.contains(document.activeElement)&&document.activeElement.tagName==='SELECT'&&st.n===v.players.length)return;st.n=v.players.length;
    el.innerHTML=`<div class="lobby"><div><h1>Teen Patti Night</h1><p>Scan the code and your phone holds your cards. Everyone starts with 1,000 play chips.</p>
     <div class="people">${v.players.map(p=>`<div>${face(p.face)}<b>${esc(p.name)}</b>${opt.act?`<button class="x" data-k="${p.id}" aria-label="Remove ${esc(p.name)}">×</button>`:''}</div>`).join('')||'<p>Waiting for the first player…</p>'}</div>
     ${opt.act?`<div class="set"><label>Game <select id="variant">${Object.entries(TP.VARIANTS).map(([k,n])=>`<option value="${k}"${k===v.set.variant?' selected':''}>${n}</option>`).join('')}</select></label>
     <label>Hands <select id="hands">${[5,10,20,40].map(n=>`<option${n===v.set.hands?' selected':''}>${n}</option>`).join('')}</select></label>
     <button class="quiet" id="bot"${v.players.length>7?' disabled':''}>Add computer player</button><button id="start"${v.players.length<2?' disabled':''}>Start game</button></div>`:''}</div>
     <div class="scan"><div class="fan">${[[14,0],[14,1],[14,3]].map(([r,s])=>card({r,s})).join('')}</div><div class="qr">${qr(opt.url)}</div><p class="url">${esc(opt.url.replace(/^https?:\/\//,''))}</p></div></div>`;
    if(opt.act){for(const k of ['variant','hands'])el.querySelector('#'+k).onchange=e=>opt.act({t:'set',k,v:k==='hands'?+e.target.value:e.target.value});
      el.querySelectorAll('.x').forEach(x=>x.onclick=()=>opt.act({t:'kick',who:x.dataset.k}));el.querySelector('#bot').onclick=()=>{wake();opt.act({t:'bot'})};el.querySelector('#start').onclick=()=>{wake();opt.act({t:'start'})}}
    return;
  }
  if(v.phase==='over'){
    const o=[...v.players].sort((a,b)=>(b.chips-b.loan)-(a.chips-a.loan)),hi=Math.max(1,o[0].chips-o[0].loan);
    el.innerHTML=`<div class="over"><h1>${esc(o[0].name)} takes the night</h1><div style="height:7cqmin"></div><div class="podium">${o.map(p=>{const n=p.chips-p.loan;return`<div style="height:${Math.max(30,n/hi*100)}%">${face(p.face)}<b>${esc(p.name)}</b><span class="num" style="font-size:max(16px,4cqmin)">${n}</span></div>`}).join('')}</div>${v.players.some(p=>p.loan)?'<p style="margin:0">Chips borrowed from the house are taken off.</p>':''}${opt.act?'<button id="lobby">New game</button>':''}</div>`;
    if(opt.act)el.querySelector('#lobby').onclick=()=>opt.act({t:'lobby'});fresh.forEach(e=>SND[e.k]?.());return;
  }
  const n=v.players.length,R=v.result,big=v.phase==='show';
  const pos=v.players.map((p,i)=>{const a=Math.PI/2+(i+.5*(n%2?0:1))*2*Math.PI/n;return[50+41*Math.cos(a),48.5+34.5*Math.sin(a)]});
  const who=id=>esc(v.players.find(p=>p.id===id)?.name||'');
  el.innerHTML=`<div class="table">${cloth}</div>
  <div class="tl"><h1>Teen Patti</h1><p>Hand ${v.hand} of ${v.set.hands}</p></div>
  <div class="mid">${big?`<h2>${esc(R.names.join(' and '))} ${R.names.length>1?'split':'wins'} ${R.pot}</h2><p>${R.kind?`with ${/^[AEIOU]/.test(R.kind)?'an':'a'} ${R.kind.toLowerCase()}. `:''}${esc(R.why)}</p>`:
   `<div class="pile">${'<i></i>'.repeat(Math.min(12,2+Math.floor(v.pot/60)))}</div><div class="num" id="pot">${v.pot}</div><p>${v.side?`${who(v.side.from)} asks ${who(v.side.to)} for a side show`:`Blind ${v.stake}, chaal ${v.stake*2}`}</p>`}<span class="rule">${rule(v)}</span></div>
  ${v.players.map((p,i)=>{const on=(v.side?v.side.to:v.turn)===p.id,won=big&&R.ids.includes(p.id);
   return`<div class="seat${on?' on':''}${p.packed||!p.in?' off':''}${won?' won':''}${p.cards?' open':''}" data-id="${p.id}" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><div class="hd">${face(p.face)}${p.in&&!p.packed?`<div class="cs">${three(p.cards)}</div>`:''}</div><div class="nm"><b>${esc(p.name)}</b>${p.chips}${v.dealer===p.id?' · dealer':''}${on?`<div class="time"><i style="animation-duration:${v.total}ms;animation-delay:${v.left-v.total}ms"></i></div>`:''}</div><span class="say">${p.cards?p.kind:!p.in?'Next hand':esc(p.last)||'Blind'}</span></div>`}).join('')}
  ${opt.url&&!opt.small?`<div class="bl"><div class="qr">${qr(opt.url)}</div><span class="t">Scan to join<br>the next hand</span></div>`:''}`;
  for(const e of fresh){SND[e.k]?.();
    if(e.k==='deal'){el.querySelectorAll('.seat').forEach((s,i)=>{s.classList.add('dealt');s.querySelectorAll('.card').forEach((k,j)=>k.style.animationDelay=(i*.06+j*.22)+'s')})}
    const i=v.players.findIndex(p=>p.id===e.p);if((e.k==='bet'||e.k==='win')&&i>=0&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      for(let k=0;k<(e.k==='win'?7:3);k++){const ch=document.createElement('i');ch.className='chip';el.append(ch);const seat={left:pos[i][0]+'%',top:pos[i][1]+'%'},pot={left:'48%',top:'40%'};
        ch.animate(e.k==='win'?[pot,seat]:[seat,pot],{duration:520,delay:k*70,easing:'cubic-bezier(.3,.6,.3,1)',fill:'both'}).onfinish=()=>ch.remove()}}}
}

/* act(action) sends a move */
function phone(el,v,act){
  const m=v.me,p=m&&v.players.find(x=>x.id===m.id);el.classList.add('phone');if(!p)return;const o=m.options,turn=v.players.find(x=>x.id===(v.side?v.side.to:v.turn));
  const mine=o.turn||o.answer;if(mine&&!el._mine)try{navigator.vibrate?.([90,60,90])}catch{}el._mine=mine;
  const R=v.result,b=(t,x='',c='',d='')=>`<button class="${c}" data-a='${JSON.stringify(t)}'>${x}${d?`<small>${d}</small>`:''}</button>`;
  let stat,cls='';
  if(v.phase==='lobby')stat=v.players.length<2?'You are in. Waiting for more players.':v.host===p.id?'Everyone in?':'You are in. The game starts soon.';
  else if(v.phase==='over'){const s=[...v.players].sort((a,b)=>(b.chips-b.loan)-(a.chips-a.loan));stat=s[0].id===p.id?'You won the night!':`${esc(s[0].name)} won the night`}
  else if(v.phase==='show')stat=R.ids.includes(p.id)?`You ${R.ids.length>1?'share':'win'} the pot of ${R.pot}!`:`${esc(R.names.join(' and '))} ${R.names.length>1?'split':'wins'} ${R.pot}`;
  else if(!p.in)stat='You join from the next hand.';else if(p.packed)stat='You packed. Wait for the next hand.';
  else if(o.answer)stat=`${esc(v.players.find(x=>x.id===v.side.from).name)} wants a side show. The lower hand packs.`;
  else if(o.turn)stat='Your turn';else stat=v.side?'Side show going on':`${esc(turn?.name||'')}'s turn`;
  if(mine)cls=' me';
  const word=p.seen?'Chaal':'Blind';let a='';
  if(v.host===p.id&&v.phase==='lobby')a=b({t:'bot'},'Add computer player','quiet')+(v.players.length>1?b({t:'start'},'Start game'):'');
  else if(v.host===p.id&&v.phase==='over')a=b({t:'lobby'},'New game','wide');
  else if(o.answer)a=b({t:'answer',yes:false},'Refuse','quiet')+b({t:'answer',yes:true},'Accept');
  else if(o.turn){
    if(o.allin!==undefined)a=b({t:'allin'},`All in ${o.allin}`,'wide','Everyone shows their cards');
    else a=o.bets.map((n,i)=>b({t:'bet',n},`${word} ${n}`,o.bets.length<2?'wide':'',i?'Raise':'')).join('')+(o.show?b({t:'show'},`Show ${o.show}`,'','Open both hands'):'')+(o.side?b({t:'side'},`Side show ${o.side}`,'',`Compare with ${esc(o.sideWith)}`):'');
    a+=b({t:'pack'},'Pack','quiet'+(o.show||o.side?'':' wide'))}
  const html=`<div class="top">${face(p.face)}<div><b>${esc(p.name)}</b><br>${p.loan?`Owes the house ${p.loan}`:v.hand&&v.phase!=='lobby'?`Hand ${v.hand} of ${v.set.hands}`:'Play chips'}</div><div class="g"><span class="num">${p.chips}</span><br>${['bet','side','show'].includes(v.phase)?`Pot ${v.pot}`:'chips'}</div></div>
  <div class="stat${cls}" role="status">${stat}${mine?`<div class="time"><i style="animation-duration:${v.total}ms;animation-delay:${v.left-v.total}ms"></i></div>`:''}</div>
  <div class="hand">${p.in&&['bet','side','show'].includes(v.phase)?`<div class="cs">${three(m.cards)}</div>${m.cards?`<p class="num" style="font-size:24px">${m.kind}</p>`:o.see?`${b({t:'see'},'See my cards','quiet')}<p>Playing blind costs half.</p>`:''}<p style="font-size:15px">${rule(v)}</p>${m.peek?`<div class="peek">${esc(m.peek.name)} had ${m.peek.cards.map(card).join('')}</div>`:''}`:v.phase==='lobby'?`<p>${v.players.length} at the table: ${v.players.map(x=>esc(x.name)).join(', ')}</p>`:''}</div>
  ${o.noshow?`<p style="margin:0;text-align:center;font-size:15px">${esc(o.noshow)} is blind, so you can't ask for a show.</p>`:''}
  <div class="acts">${a}</div>`;
  const key=html.replace(/animation-delay:[^"]*/g,'');if(el._h===key)return;el._h=key;el.innerHTML=html;
  el.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{act(JSON.parse(x.dataset.a));el.querySelectorAll('.acts button').forEach(y=>y.disabled=true);el._h='';});
}
root.UI={wall,phone,face,esc,wake};
})(window);
