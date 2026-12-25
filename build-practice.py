"""Makes practice.html: one file, you against the computer, no server needed."""
import base64, pathlib, re
d = pathlib.Path(__file__).parent; P = d / "public"
T = {"woff2": "font/woff2", "webp": "image/webp"}
css = (P / "ui.css").read_text()
css = re.sub(r"url\((\w[\w-]*\.(woff2|webp))\)", lambda m: f"url(data:{T[m[2]]};base64," + base64.b64encode((P / m[1]).read_bytes()).decode() + ")", css)
page = '''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Teen Patti practice</title>
<meta name="claude:search" content="A playable Teen Patti (3 patti, Indian poker) table for one person against four computer players, with play chips only. A richly lit green felt, leather and brass table shows the pot and the players, and the panel beside it holds your three cards with blind, chaal, show, side show and pack. Includes Classic, Muflis, AK47 and Joker games.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>''' + css + '''
#app{height:100%;display:grid;grid-template-columns:minmax(0,1.75fr) minmax(300px,1fr)}
#wall .tl{display:none}#me{max-width:none;width:100%;margin:0;height:100%;overflow-y:auto}
#pick{position:absolute;left:50%;transform:translateX(-50%);top:6px;z-index:5;font-size:14px}
.hand .cs{--cw:clamp(60px,17dvh,136px)}
@media(max-aspect-ratio:1/1){#app{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,46fr) minmax(0,54fr)}#me{padding-top:10px;gap:8px}.hand{min-height:110px;gap:6px}.acts{gap:8px}.acts button{min-height:50px;font-size:17px}.hand .cs{--cw:clamp(50px,9.6dvh,120px)}#me .rule{display:none}#me{background-size:100% 150px,cover}#me .top{--m:42px}#me .stat{padding:7px 12px 9px}#me .acts{margin-top:14px}#me .kind{font-size:22px}}
</style></head><body><div id="app"><div style="position:relative"><div id="wall"></div><select id="pick" aria-label="Game type"></select></div><main id="me"></main></div>
<script>''' + (P / "engine.js").read_text() + "</script><script>" + (P / "ui.js").read_text() + '''</script><script>
{const $=i=>document.getElementById(i);let g,me;const now=()=>Date.now();
const draw=()=>{const t=now();UI.wall($('wall'),g.view(null,t),{small:true});UI.phone($('me'),g.view(me,t),a=>{UI.wake();if(a.t==='lobby')fresh(g.set.variant);else g.act(me,a,now());draw()})};
function fresh(v){g=new TP.Game();g.set={variant:v,hands:10};me=g.join('You',0).id;for(let i=0;i<4;i++)g.addBot();g.start(now());$('wall')._s=undefined;draw()}
$('pick').innerHTML=Object.entries(TP.VARIANTS).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');$('pick').onchange=e=>fresh(e.target.value);
const start=d=>{if(d&&d.g){g=Object.assign(new TP.Game(),d.g);me=d.me;$('pick').value=g.set.variant;draw()}else fresh('classic');setInterval(()=>{if(g.tick(now()))draw()},200)};
const h=window.claude?.hot;h?.snapshot?.(()=>({g:{...g,odds:{},now:0},me}));h?.ready?h.ready(start):start(h?.data)}
</script></body></html>'''
(d / "practice.html").write_text(page)
