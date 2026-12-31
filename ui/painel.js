
const KEY='hub-pokeidle',$=id=>document.getElementById(id);
const base={accounts:[['Conta principal','Livre'],['Conta 2','Outland'],['Conta 3','Captura e shiny'],['Conta 4','Ouro']].map(([name,role])=>({name,role,vip:'',linked:false})),channels:[],timers:{Twitch:0,Kick:0},notes:''};
let s;try{s={...base,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{s=base}
const save=()=>localStorage.setItem(KEY,JSON.stringify(s));
function el(tag,props={},...kids){const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n}
function vipText(p,date){p.className='vip';if(!date){p.textContent='VIP: sem data';return}
 const now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),d=Math.round((Date.parse(date)-today)/864e5);
 p.classList.add(d<=3?'bad':'ok');p.textContent=d<0?'VIP vencido':d===0?'VIP vence hoje':`VIP: ${d} dia${d>1?'s':''} restante${d>1?'s':''}`}
s.accounts.forEach((a,i)=>{const vip=el('p');vipText(vip,a.vip);
 const field=(label,key,type='text')=>el('label',{},label,el('input',{type,value:a[key],oninput:e=>{a[key]=e.target.value;save();if(key==='vip')vipText(vip,a.vip)}}));
 const linked=el('input',{type:'checkbox',checked:a.linked,onchange:e=>{a.linked=e.target.checked;save()}});
 $('accounts').append(el('section',{className:'card'+(i?'':' main')},el('span',{className:'badge',textContent:i+1}),field('Nome','name'),field('Função','role'),field('VIP até','vip','date'),vip,el('label',{className:'check'},linked,'Vinculada no jogo')))});
function channels(){$('channels').replaceChildren(...s.channels.map((c,i)=>el('li',{},el('a',{className:'btn',href:`https://${c.site}/${c.name}`,target:'_blank',rel:'noopener',textContent:`${c.name} (${c.site==='kick.com'?'Kick':'Twitch'})`}),el('button',{textContent:'Remover',onclick:()=>{s.channels.splice(i,1);save();channels()}}))))}
$('add').onsubmit=e=>{e.preventDefault();s.channels.push({site:$('site').value,name:$('channel').value});$('channel').value='';save();channels()};channels();
let audio;function beep(){try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();g.gain.value=.1;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.6)}catch{}}
const outs={};for(const site of ['Twitch','Kick']){const out=el('p',{className:'time'}),hours=el('select',{},...[1,3,5,10].map(h=>el('option',{value:h,textContent:h+' h'})));outs[site]=out;
 $('timers').append(el('section',{className:'card'},el('strong',{textContent:'Bônus '+site}),out,el('div',{className:'row'},el('label',{},'Duração',hours),el('button',{textContent:'Resgatei agora',onclick:()=>{s.timers[site]=Date.now()+hours.value*36e5;audio??=new AudioContext();save();tick()}}))))}
function tick(){let ended=[];for(const site in outs){const left=s.timers[site]-Date.now();if(s.timers[site]>0&&left<=0){s.timers[site]=-1;save();beep();new Notification('Hub Pokeidle',{body:`O bônus ${site} acabou. Dá para resgatar de novo.`})}
 if(s.timers[site]===-1)ended.push(site);const t=Math.ceil(left/1000),two=n=>String(n).padStart(2,'0');
 outs[site].textContent=s.timers[site]>0?`${Math.floor(t/3600)}:${two(Math.floor(t/60)%60)}:${two(t%60)}`:s.timers[site]===-1?'Acabou: resgate de novo':'Sem bônus marcado'}
 $('bonus').textContent=Object.keys(outs).filter(k=>s.timers[k]>0).map(k=>`${k} ${outs[k].textContent}`).join('   ');
 document.title=ended.length?`(!) Bônus ${ended.join(' e ')} acabou`:'Hub Pokeidle'}
tick();setInterval(tick,1000);$('notes').value=s.notes;$('notes').oninput=e=>{s.notes=e.target.value;save()};

const tabs=document.querySelectorAll('nav [data-aba]');
function openTab(name){for(const b of tabs)b.setAttribute('aria-current',String(b.dataset.aba===name));for(const id of ['painel','lives','ajuda'])$(id).hidden=name!==id;hub.aba(name)}
for(const b of tabs)b.onclick=()=>openTab(b.dataset.aba);
$('reload').onclick=()=>{openTab('jogo');hub.recarregar()};
$('print').onclick=async()=>{const b=$('print');openTab('jogo');await new Promise(r=>setTimeout(r,400));const ok=await hub.print().catch(()=>false);b.textContent=ok?'Copiado: cole com Ctrl + V':'Não deu certo, tente de novo';setTimeout(()=>b.textContent='Print para o Claude',4000)};
$('update').onclick=()=>hub.atualizar();
let since=0;const upt=()=>{const m=Math.floor((Date.now()-since)/6e4);$('uptime').textContent=since?`Hub aberta há ${m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'}`:''};setInterval(upt,3e4);
hub.aoMudar(e=>{since=e.since;upt();$('online').textContent=e.online===null?'Abrindo o jogo':e.online?'● Página do jogo aberta':'● Sem conexão, tentando de novo';$('online').className=e.online===false?'bad':e.online?'ok':'';$('ver').textContent='v'+e.version;$('update').hidden=!e.updateReady});
if(localStorage.getItem('visto'))openTab('jogo');else{localStorage.setItem('visto','1');openTab('ajuda')}
