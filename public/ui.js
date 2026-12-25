/* Draws the wall (UI.wall) and the phone (UI.phone) from what the server sends. */
(function(root){
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const RANK={11:'J',12:'Q',13:'K',14:'A'}, rank=r=>RANK[r]||r;
const card=c=>c?`<span class="card f${c.w?' w':''}" role="img" aria-label="${rank(c.r)} of ${['spades','hearts','diamonds','clubs'][c.s]}${c.w?', joker':''}" style="background-position:${(c.r-2)/12*100}% ${c.s/3*100}%"></span>`:'<span class="card back"></span>';
const three=cs=>[0,1,2].map(i=>card(cs&&cs[i])).join('');
const num=x=>x.toLocaleString('en-IN');
const medal=(f,name,inner='')=>`<span class="medal" style="--f:${f}" aria-hidden="true">${esc([...String(name||'')][0]||'').toUpperCase()}${inner}</span>`;
// table position (in table units) to screen %, measured from the 3D camera that rendered the picture
const CAM={"wide": [9.99667, 2.03945, 50.0, 0.0, -13.60323, 48.43571, -0.0, 0.04079], "tall": [11.9084, 1.74608, 50.0, 0.0, -9.18309, 48.90707, -0.0, 0.03492]};
const spot=(k,x,y)=>{const m=CAM[k],w=m[6]*x+m[7]*y+1;return[(m[0]*x+m[1]*y+m[2])/w,(m[3]*x+m[4]*y+m[5])/w]};
function qr(url){const q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})}
const rule=v=>v.variant==='joker'?`Joker: every ${rank(v.joker)} is wild`:`${TP.VARIANTS[v.variant]}: ${TP.RULE[v.variant].replace(/^[BL]/,c=>c.toLowerCase())}`;

/* sound, only on the wall */
let ac;const wake=()=>{try{ac??=new AudioContext();ac.resume()}catch{}};
const beep=(f,at=0,d=.12,t='triangle',v=.16)=>{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)};
const hush=(at,d,f,v)=>{if(!ac||ac.state!=='running')return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2;const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;q.Q.value=.8;g.gain.value=v;s.connect(q).connect(g).connect(ac.destination);s.start(ac.currentTime+at)};
const clink=at=>{for(const [f,v] of [[3150,.07],[4720,.05],[6890,.03]])beep(f*(1+Math.random()*.04),at,.07,'sine',v)};
const SND={deal(){for(let i=0;i<9;i++)hush(i*.11,.12,2600,.5)},bet(){clink(.3);clink(.37);clink(.45)},see(){hush(0,.16,1800,.45)},pack(){hush(0,.22,900,.5)},side(){beep(587,0,.5,'sine',.12);beep(880,.14,.6,'sine',.1)},win(){for(let i=0;i<9;i++)clink(.1+i*.07);[392,494,587,784].forEach((f,i)=>beep(f,i*.1,.9,'sine',.1))},over(){[392,494,587,784,988].forEach((f,i)=>beep(f,i*.16,1.2,'sine',.11))}};

/* opt: {url, act(action) or null, qr:bool} */
function wall(el,v,opt={}){
  let st=el._s;if(!st||!el.querySelector('.ui')){st=el._s={q:v.events.at(-1)?.q||0,pot:v.pot};el.classList.add('wall');el.innerHTML='<div class="bg"></div><div class="ui"></div>';
    if(!el._ro){el._ro=new ResizeObserver(()=>{const k=el.clientWidth/el.clientHeight<1.25;if(el._last&&k!==el.classList.contains('sq'))wall(el,...el._last)});el._ro.observe(el)}}
  el._last=[v,opt];const ui=el.querySelector('.ui'),fresh=v.events.filter(e=>e.q>st.q);st.q=v.events.at(-1)?.q||st.q;
  el.classList.toggle('full',v.phase==='lobby'||v.phase==='over');el.classList.toggle('over',v.phase==='over');const sq=el.clientWidth/el.clientHeight<1.25;el.classList.toggle('sq',sq);el.classList.toggle('few',!sq&&v.players.length<7);
  if(v.phase==='lobby'){
    if(ui.contains(document.activeElement)&&document.activeElement.tagName==='SELECT'&&st.n===v.players.length)return;st.n=v.players.length;
    ui.innerHTML=`<div class="lobby"><div><h1>Teen Patti Night</h1><p>Scan the code and your phone holds your cards. Everyone starts with 1,000 play chips.</p>
     <div class="people">${v.players.map(p=>`<div>${medal(p.face,p.name)}<b>${esc(p.name)}</b>${opt.act?`<button class="x" data-k="${p.id}" aria-label="Remove ${esc(p.name)}">×</button>`:''}</div>`).join('')||'<p style="margin:0">Waiting for the first player…</p>'}</div>
     ${opt.act?`<div class="set"><label>Game <select id="variant">${Object.entries(TP.VARIANTS).map(([k,n])=>`<option value="${k}"${k===v.set.variant?' selected':''}>${n}</option>`).join('')}</select></label>
     <label>Hands <select id="hands">${[5,10,20,40].map(n=>`<option${n===v.set.hands?' selected':''}>${n}</option>`).join('')}</select></label>
     <button class="quiet" id="bot"${v.players.length>7?' disabled':''}>Add computer player</button><button id="start"${v.players.length<2?' disabled':''}>Start game</button></div>`:''}</div>
     <div class="scan"><div class="qr">${qr(opt.url)}</div><p class="url">${esc(opt.url.replace(/^https?:\/\//,''))}</p></div></div>`;
    if(opt.act){for(const k of ['variant','hands'])ui.querySelector('#'+k).onchange=e=>opt.act({t:'set',k,v:k==='hands'?+e.target.value:e.target.value});
      ui.querySelectorAll('.x').forEach(x=>x.onclick=()=>opt.act({t:'kick',who:x.dataset.k}));ui.querySelector('#bot').onclick=()=>{wake();opt.act({t:'bot'})};ui.querySelector('#start').onclick=()=>{wake();opt.act({t:'start'})}}
    return;
  }
  if(v.phase==='over'){
    const o=[...v.players].sort((a,b)=>(b.chips-b.loan)-(a.chips-a.loan)),n=p=>(p.chips-p.loan).toLocaleString('en-IN'),rest=o.slice(1);if(!o.length)return;
    ui.innerHTML=`<div class="final">${medal(o[0].face,o[0].name)}<h1>${esc(o[0].name)} takes the night</h1><span class="num">${n(o[0])} chips</span><div class="rank" style="--r:${rest.length>4?Math.ceil(rest.length/2):rest.length||1}">${rest.map(p=>`<div>${medal(p.face,p.name)}<b>${esc(p.name)}</b><span>${n(p)}</span></div>`).join('')}</div>${v.players.some(p=>p.loan)?'<span style="color:var(--soft)">Chips borrowed from the house are taken off.</span>':''}${opt.act?'<button id="lobby">New game</button>':''}</div>`;
    if(opt.act)ui.querySelector('#lobby').onclick=()=>opt.act({t:'lobby'});fresh.forEach(e=>SND[e.k]?.());return;
  }
  const n=v.players.length,R=v.result,big=v.phase==='show',cam=sq?'tall':'wide',[rx,ry]=sq?[2.3,2.2]:[3.2,1.75];
  const pos=v.players.map((p,i)=>{const a=-Math.PI/2-(i+.5*(n%2?0:1))*2*Math.PI/n;const q=spot(cam,(rx+.2)*Math.cos(a),(ry+.2)*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.82);if(sq){q[0]=50+(q[0]-50)*1.2;q[1]=50+(q[1]-50)*1.2}return[Math.min(sq?87:92,Math.max(sq?13:8,q[0])),Math.min(sq?87:89,Math.max(sq?13:11,q[1]))]}),mid=spot(cam,0,.45);
  const who=id=>esc(v.players.find(p=>p.id===id)?.name||''),flip=fresh.some(e=>e.k==='win');
  ui.innerHTML=`${opt.small?'':`<div class="tl"><h1>Teen Patti</h1><p>Hand ${v.hand} of ${v.set.hands}</p></div>`}
  <div class="mid">${big?`<h2>${esc(R.names.join(' and '))} ${R.names.length>1?'split':'wins'} ${num(R.pot)}</h2><p>${R.kind?`${R.kind}. `:''}${esc(R.why)}</p>`:
   `<div class="pile p${v.pot<120?0:v.pot<350?1:v.pot<800?2:3}"></div><div class="num" id="pot">${num(v.pot)}</div><p>${v.side?`${who(v.side.from)} asks ${who(v.side.to)} for a side show`:`Blind ${v.stake}, chaal ${v.stake*2}`}</p>`}<p class="rule">${rule(v)}</p></div>
  ${v.players.map((p,i)=>{const on=(v.side?v.side.to:v.turn)===p.id,won=big&&R.ids.includes(p.id);
   return`<div class="seat${on?' on':''}${p.packed||!p.in?' off':''}${won?' won':''}${p.cards?' open':''}" style="left:${pos[i][0]}%;top:${pos[i][1]}%;--dx:${(mid[0]-pos[i][0])*.9}cqw;--dy:${(mid[1]-pos[i][1])*.9}cqh"><div class="hd">${medal(p.face,p.name,on?`<i class="ring" style="animation-duration:${v.total}ms;animation-delay:${v.left-v.total}ms"></i>`:'')}${p.in&&!p.packed?`<div class="cs${p.cards&&flip?' flip':''}">${three(p.cards)}</div>`:''}</div><div class="plate"><b>${esc(p.name)}</b><div><span>${num(p.chips)}</span><span>${p.cards?p.kind:!p.in?'Next hand':esc(p.last)||'Blind'}</span></div>${v.dealer===p.id?'<span class="medal d" style="--f:8" title="Dealer">D</span>':''}</div></div>`}).join('')}
  ${opt.url&&!opt.small?`<div class="bl"><div class="qr">${qr(opt.url)}</div><span>Scan to join<br>the next hand</span></div>`:''}`;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,pot=ui.querySelector('#pot'),from=st.pot;st.pot=big?0:v.pot;
  if(pot&&!still&&v.pot>from){const t0=performance.now()+320,to=v.pot;pot.textContent=num(from);const go=t=>{if(!pot.isConnected)return;const k=Math.min(1,Math.max(0,(t-t0)/450));pot.textContent=num(Math.round(from+(to-from)*k));if(k<1)requestAnimationFrame(go)};requestAnimationFrame(go)}
  for(const e of fresh){SND[e.k]?.();
    if(e.k==='deal')ui.querySelectorAll('.seat').forEach((s,i)=>{s.classList.add('dealt');s.querySelectorAll('.card').forEach((k,j)=>k.style.animationDelay=(i*.07+j*.32)+'s')});
    const i=v.players.findIndex(p=>p.id===e.p);if((e.k==='bet'||e.k==='win')&&i>=0&&!still)for(let k=0;k<(e.k==='win'?9:3);k++){const ch=document.createElement('i');ch.className='chip';ui.append(ch);const j=()=>(Math.random()-.5)*3,seat={left:pos[i][0]+j()+'%',top:pos[i][1]+'%'},c={left:mid[0]+j()+'%',top:mid[1]+j()+'%'};
        ch.animate(e.k==='win'?[c,seat]:[seat,c],{duration:560,delay:k*65,easing:'cubic-bezier(.3,.6,.2,1)',fill:'both'}).onfinish=()=>ch.remove()}}
}

/* act(action) sends a move */
function phone(el,v,act){
  const m=v.me,p=m&&v.players.find(x=>x.id===m.id);el.classList.add('phone');if(!p)return;const o=m.options,turn=v.players.find(x=>x.id===(v.side?v.side.to:v.turn));
  const mine=o.turn||o.answer;if(mine&&!el._mine)try{navigator.vibrate?.([90,60,90])}catch{}el._mine=mine;
  const R=v.result,b=(t,x='',c='',d='')=>`<button class="${c}" data-a='${JSON.stringify(t)}'>${x}${d?`<small>${d}</small>`:''}</button>`;
  let stat,cls='';
  if(v.phase==='lobby')stat=v.players.length<2?'You are in. Waiting for more players.':v.host===p.id?'Everyone in?':'You are in. The game starts soon.';
  else if(v.phase==='over'){const s=[...v.players].sort((a,b)=>(b.chips-b.loan)-(a.chips-a.loan));stat=s[0].id===p.id?'You won the night!':`${esc(s[0].name)} won the night`}
  else if(v.phase==='show')stat=R.ids.includes(p.id)?`You ${R.ids.length>1?'share':'win'} the pot of ${num(R.pot)}!`:`${esc(R.names.join(' and '))} ${R.names.length>1?'split':'wins'} ${num(R.pot)}`;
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
  const html=`<div class="top">${medal(p.face,p.name)}<div><b>${esc(p.name)}</b><br>${p.loan?`Owes the house ${p.loan}`:v.hand&&v.phase!=='lobby'?`Hand ${v.hand} of ${v.set.hands}`:'Play chips'}</div><div class="g"><span class="num">${num(p.chips)}</span><br>${['bet','side','show'].includes(v.phase)?`Pot ${num(v.pot)}`:'chips'}</div></div>
  <div class="stat${cls}" role="status">${stat}${mine?`<div class="time"><i style="animation-duration:${v.total}ms;animation-delay:${v.left-v.total}ms"></i></div>`:''}</div>
  <div class="hand">${p.in&&['bet','side','show'].includes(v.phase)?`${o.see?`<button class="cs" data-a='{"t":"see"}' aria-label="See my cards">${three()}</button>`:`<div class="cs${m.cards&&el._blind?' flip':''}">${three(m.cards)}</div>`}${m.cards?`<p class="kind">${m.kind}</p>`:o.see?`${b({t:'see'},'See my cards','quiet')}<p>Playing blind costs half.</p>`:''}<p class="rule">${rule(v)}</p>${m.peek?`<div class="peek">${esc(m.peek.name)} had ${m.peek.cards.map(card).join('')}</div>`:''}`:v.phase==='lobby'?`<p>${v.players.length} at the table: ${v.players.map(x=>esc(x.name)).join(', ')}</p>`:''}</div>
  ${o.noshow?`<p style="margin:0;text-align:center;font-size:15px">${esc(o.noshow)} is blind, so you can't ask for a show.</p>`:''}
  <div class="acts">${a}</div>`;
  const key=html.replace(/animation-delay:[^"]*/g,'').replace(' flip','');if(el._h===key)return;el._h=key;el.innerHTML=html;el._blind=!!o.see;
  el.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{const all=[...el.querySelectorAll('[data-a]')];all.forEach(y=>y.disabled=true);setTimeout(()=>all.forEach(y=>y.disabled=false),2500);el._h='';act(JSON.parse(x.dataset.a))});
}
root.UI={wall,phone,medal,esc,wake};
})(window);
