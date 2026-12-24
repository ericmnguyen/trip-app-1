// The trip itself lives in trip.enc, locked with the key at the end of the link: #KEY.page
const HASH=()=>location.hash.match(/^#([\w-]{22})(?:\.(.*))?$/);
let K='';
const page=()=>{const m=HASH();return m&&m[2]||'now'},H=p=>'#'+K+'.'+p;
async function unlock(k){
  const b=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt());
  const f=b(await(await fetch('trip.enc')).text()),key=await crypto.subtle.importKey('raw',b(k),'AES-GCM',false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:f.slice(0,12)},key,f.slice(12))));
}
async function boot(k){
  let d;try{d=await unlock(k)}catch(e){document.getElementById('lock').hidden=false;return false}
  K=k;try{localStorage.setItem('trip.key',k)}catch(e){}
  const m=HASH();if(!m||m[1]!==k||!m[2])history.replaceState(null,'',location.pathname+H(m&&m[2]||'now'));
  document.getElementById('lock').hidden=true;start(d);return true;
}
{let k='';const m=HASH();try{k=localStorage.getItem('trip.key')||''}catch(e){}
boot(m?m[1]:k);
document.getElementById('unlock').onclick=async()=>{const m=document.getElementById('key').value.match(/[\w-]{22}(?=\.|\s|$)/);if(!m||!await boot(m[0]))document.getElementById('key').value=''};}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

function start({DAYS,STOPS,TODO,CAMS,LOOP,FERRY_TO}){

const $=i=>document.getElementById(i),E=encodeURIComponent;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const KEY='melb26.v1';
let S={done:{},todo:{},shots:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

// ---------- icons
const P={now:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',trip:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',map:'<path d="M9 4 3 6.500v13L9 17l6 3 6-2.500v-13L15 7 9 4zM9 4v13M15 7v13"/>',film:'<rect x="3" y="7" width="12" height="11" rx="2"/><path d="m15 11 6-3v9l-6-3"/>',todo:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',check:'<path d="m5 13 4 4L19 7"/>',go:'<path d="M12 3 21 12 12 21 3 12z"/><path d="M9 14v-2.500h5.500M12.500 9.500l2 2-2 2"/>',car:'<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2M18 16v2"/>',see:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.500"/>',eat:'<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2.500 0-3-3-3-5s1-6 3-6z"/>',bed:'<path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-8v5M6.500 11.500h.01"/>',ferry:'<path d="M3 15h18l-2.500 5h-13zM6 15v-5h9l3 5M9 10V6h3v4"/>',rest:'<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2 2 0 0 1 0 4.500h-2M8 3v3M12 3v3"/>',home:'<path d="m3 11 9-7 9 7M6 9v11h12V9"/>',phone:'<path d="M6 3h4l1.500 5L9 9.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',link:'<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
sun:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M5 19l1.700-1.700M17.300 6.700 19 5"/>',cloud:'<path d="M7 18a4.500 4.500 0 0 1 0-9 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 18 18z"/>',rain:'<path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.300A3.500 3.500 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>',storm:'<path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.300A3.500 3.500 0 0 1 17 14M13 11l-3 5h4l-3 5"/>'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// ---------- one drawing per day
const sun=(x,y,r,c='#ffc61a')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const pa=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const gum=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0C-2-20-8-34-14-46l4-2C-5-38-1-34 0-28 2-38 8-44 14-52l3 3C8-38 4-20 4 0z" fill="#f1e6d6"/><ellipse cx="-16" cy="-54" rx="17" ry="11" fill="#4e7d56"/><ellipse cx="16" cy="-60" rx="20" ry="13" fill="#5c8f62"/><ellipse cx="0" cy="-68" rx="18" ry="11" fill="#41704b"/></g>`;
const waves=(y,c,o)=>{let s='';for(let x=-10;x<420;x+=46)s+=`<path d="M${x+(o||0)} ${y}q11-6 23 0" stroke="${c}" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;return s};
const ART={
1:'#ffdf9e|'+sun(318,120,34,'#ff9d3c')+pa('M0 150Q90 108 200 140T400 122V260H0z','#d99a4e')+pa('M0 178Q120 150 240 172T400 158V260H0z','#b9813d')+pa('M165 260Q205 210 214 176L222 176Q250 215 300 260z','#23363d')+'<path d="M222 252L219 232M218 222L217.500 208M217.500 200V192" stroke="#ffc61a" stroke-width="4"/>'+gum(62,196,1.15)+gum(352,184,.8),
2:'#bfe3ea|'+sun(60,140,22)+pa('M0 160Q80 120 170 148T400 130V260H0z','#6f9a6b')+'<g>'+pa('M210 176V122h38v54z','#e0a35c')+pa('M206 124l23-16 23 16z','#8d4630')+pa('M252 176v-46h50v46z','#f0c98b')+pa('M248 132h58v-8h-58z','#8d4630')+pa('M306 176v-60h16v-16l9-12 9 12v16h16v60z','#d98f4e')+'<g fill="#5a3324"><path d="M223 176v-24h12v24zM262 146h10v12h-10zM282 146h10v12h-10zM270 176v-12h14v12zM326 176v-26h10v26z"/></g></g>'+pa('M0 176Q200 166 400 176V260H0z','#c9a46a')+pa('M34 260C40 214 60 200 88 182l26 4C100 206 108 232 128 260z','#e9f7f8')+pa('M18 260C24 224 30 206 60 188l28-6C58 204 48 226 44 260zM112 186l30 2C162 206 168 236 168 260h-46C104 232 100 208 112 186z','#8b7b6c'),
3:'#a9dcea|'+sun(330,110,24)+'<g fill="#3f7f95">'+pa('M150 176V96h20v80zM174 176V74h16l4-10 4 10v102zM202 176v-66h24v66zM230 176V88l12-12 12 12v88zM258 176v-52h26v52zM128 176v-44h18v44z','#3f7f95')+'</g>'+pa('M0 172H400V214H0z','#1f8fae')+waves(190,'#bfe9f2')+waves(204,'#bfe9f2',20)+pa('M0 212Q200 200 400 214V260H0z','#f3d59b')+'<g><path d="M50 232C54 190 48 160 58 124" stroke="#7a5438" stroke-width="7" fill="none"/><path d="M58 124c-22-14-40-4-46 12 16-10 32-10 46-12zM58 124c-10-24-32-22-44-12 20 0 32 4 44 12zM58 124c4-24 28-28 42-16-20 2-30 6-42 16zM58 124c20-10 40 2 44 18-14-12-28-16-44-18z" fill="#2f7d5b"/></g>'+pa('M296 232l22-38 22 38z','#c93c20')+pa('M312 232l6-38 6 38z','#fff'),
4:'#cfe9da|'+sun(330,96,24)+pa('M0 172L96 104Q130 122 168 118T246 104L400 176V260H0z','#5f8f5b')+pa('M96 104Q130 122 168 118T246 104L262 112Q200 138 82 114z','#3f6b45')+pa('M40 214Q120 176 214 182T392 214Q300 240 200 238T40 214z','#3aa0b8')+pa('M172 200Q190 176 214 180T246 204Q208 214 172 200z','#7fb06b')+pa('M0 226Q200 246 400 222V260H0z','#79a35c')+'<g transform="translate(300 236) scale(1.15)"><path d="M-8-22C-20-40 18-46 20-24 20-12-2-10-8-22z" fill="#4a3a30"/><path d="M16-30C26-44 20-56 26-66" stroke="#4a3a30" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M24-68l12 4-11 3z" fill="#2a211b"/><path d="M2-14V6M12-14V6" stroke="#4a3a30" stroke-width="3"/></g>',
5:'#ffd9a0|'+sun(96,132,34,'#ff8f3c')+pa('M0 152H400V260H0z','#1c86a3')+pa('M66 152h60l14 60H50z','#ffb766')+waves(176,'#8ad3e2')+waves(200,'#8ad3e2',22)+pa('M168 208l6-70 10-16 14 4 8 22 6 60z','#d98a4a')+pa('M184 122l14 4 8 22 6 60h-18z','#b96d38')+pa('M232 200l4-46 12-10 10 12 5 44z','#d98a4a')+pa('M248 144l10 12 5 44h-13z','#b96d38')+pa('M282 190l3-30 9-6 8 10 3 26z','#d98a4a')+pa('M400 100L344 106Q330 130 334 160T320 208L310 260H400z','#c97a40')+pa('M400 92L342 100 344 110 400 108z','#6f9a4b')+'<path d="M164 209h52M228 201h40M278 191h30M316 214q-8 14-10 30" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
6:'#bfe3ea|'+sun(210,112,24)+pa('M0 176Q60 150 130 164T400 150V200H0z','#7fae8d')+pa('M0 180H400V260H0z','#1c86a3')+waves(198,'#8ad3e2')+waves(240,'#8ad3e2',18)+'<g>'+pa('M196 206H356L338 232H214z','#fff')+pa('M196 206H356L352 212H200z','#c93c20')+pa('M222 206v-20h104v20zM246 186v-14h52v14z','#fff')+pa('M262 172v-14h16v14z','#c93c20')+'<g fill="#23363d"><path d="M230 192h12v7h-12zM250 192h12v7h-12zM270 192h12v7h-12zM290 192h12v7h-12zM254 176h36v5h-36z"/></g></g>'+pa('M52 260C58 210 50 150 34 84h20C66 150 76 200 76 260z','#efe3d2')+pa('M64 176C84 160 100 150 128 144l3 8C108 162 90 176 74 194z','#efe3d2')+'<g><ellipse cx="78" cy="152" rx="22" ry="27" fill="#8f979b"/><circle cx="82" cy="122" r="19" fill="#9aa3a7"/><circle cx="62" cy="110" r="10" fill="#8f979b"/><circle cx="102" cy="110" r="10" fill="#8f979b"/><circle cx="62" cy="111" r="5" fill="#e9d9d5"/><circle cx="102" cy="111" r="5" fill="#e9d9d5"/><ellipse cx="84" cy="126" rx="5" ry="7.500" fill="#23292c"/><circle cx="74" cy="119" r="2.300" fill="#23292c"/><circle cx="93" cy="119" r="2.300" fill="#23292c"/></g>'+pa('M0 92C20 70 60 66 92 84 70 92 40 100 0 108z','#4e7d56'),
7:'#b5e2ee|'+sun(70,134,24)+pa('M150 170L236 104 300 140 340 122 400 158V190H150z','#5b8468')+pa('M0 170H400V214H0z','#25a9b8')+waves(186,'#c9f0f2')+waves(202,'#c9f0f2',22)+pa('M0 214Q140 196 400 220V260H0z','#fbf3df')+'<path d="M0 214Q140 196 400 220" stroke="#fff" stroke-width="6" fill="none"/>'+pa('M286 240Q278 192 316 186T372 208Q400 214 400 240z','#c4b6a4')+pa('M292 214Q298 190 322 189 340 192 334 204 318 200 308 212 300 226 292 214z','#e2703a')+'<g transform="translate(130 238) scale(1.1)" fill="#a5653f"><path d="M-14 4C-18-20-4-32 6-36L8-46l4-2 0-12 4 10 5-10 0 14 8 6-9 4C18-20 16-8 8 4z"/><path d="M-12 0C-30 6-40 4-50 6l0-4C-36-2-26-4-14-12z"/><path d="M12-22l8 8-3 3-8-6z"/><path d="M-10 0h24v4h-24z"/></g>',
8:'#c6e6f2|'+sun(60,112,24)+pa('M0 166Q100 138 210 158T400 142V190H0z','#6f9f7a')+pa('M0 176H400V214H0z','#2b93b4')+waves(192,'#bfe6f0')+pa('M0 208Q200 198 400 212V228Q200 216 0 226z','#f3d59b')+pa('M0 224Q200 214 400 226V260H0z','#0f6f8f')+waves(240,'#7fc6da',12)+'<g>'+pa('M206 196h104l-14 18h-78z','#c93c20')+pa('M254 192V112l44 78z','#fff')+pa('M248 192v-66l-32 64z','#ffc61a')+'<path d="M251 196V108" stroke="#5a3324" stroke-width="4"/></g><g stroke="#23363d" stroke-width="3" fill="none" stroke-linecap="round"><path d="M112 150q8-9 14 0q7-9 14 0M150 136q6-7 11 0q6-7 11 0"/></g>',
9:'#ffd0a6|'+sun(330,132,30,'#ff8f3c')+pa('M0 150H400V260H0z','#2a8fa8')+waves(168,'#a6dde8')+waves(186,'#a6dde8',20)+pa('M0 260V120L60 112Q110 130 128 160T196 206L230 260z','#7c9c5a')+pa('M140 260C150 226 120 206 84 190S40 158 66 128l8 2C62 158 78 168 112 184S178 222 182 260z','#23363d')+'<path d="M160 254C162 228 138 210 100 194S52 160 68 132" stroke="#ffc61a" stroke-width="3" fill="none" stroke-dasharray="9 8"/>'+pa('M250 208l10-44 16-14 20 8 12 50z','#6b5a52')+'<path d="M272 206v-16a8 9 0 0 1 17 0v16z" fill="#2a8fa8"/><path d="M244 209h72" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'};
const scene=(n,crop)=>{const [sky,b]=[ART[n].slice(0,7),ART[n].slice(8)];return `<svg viewBox="${crop||'0 0 400 260'}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-400" y="-200" width="1200" height="500" fill="${sky}"/>${b}</svg>`};
const CROP={1:'140 90 170 170',2:'200 80 180 180',3:'130 50 170 170',4:'220 90 170 170',5:'150 90 170 170',6:'10 60 170 170',7:'40 110 150 150',8:'180 90 160 160',9:'20 90 170 170'};

// ---------- helpers
const byDay=d=>STOPS.filter(s=>s.d===d);
const title=d=>d.title||`${d.from} to ${d.to}`;
const cur=()=>STOPS.find(s=>!S.done[s.id]);
const hm=m=>m>=60?`${Math.floor(m/60)} h${m%60?' '+m%60+' min':''}`:m+' min';
const dayDate=(d,o)=>new Date(d.date+'T12:00:00').toLocaleDateString('en-AU',o||{weekday:'short',day:'numeric',month:'short'}).replace(',','');
const today=()=>{const n=new Date(),k=[n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-');return DAYS.find(d=>d.date===k)};
const prevQ=s=>{const l=byDay(s.d),i=l.indexOf(s);let p=i?l[i-1]:null;if(p&&p.k==='ferry')return FERRY_TO;return p?p.q:DAYS[s.d-1].start};
const dirL=(q,o)=>`https://www.google.com/maps/dir/?api=1&destination=${E(q)}${o?'&origin='+E(o):''}&travelmode=driving`;
const embed=(a,b)=>`https://maps.google.com/maps?saddr=${E(a)}&daddr=${b.map(E).join('+to:')}&dirflg=d&output=embed`;
const place=q=>`https://maps.google.com/maps?q=${E(q)}&z=13&output=embed`;
const tel=p=>`<a href="tel:${p.replace(/ /g,'')}">${I('phone')}${p}</a>`;
function putMap(el,src,title,link){
  if(el.dataset.src===src&&el.querySelector('iframe')&&navigator.onLine)return;
  el.dataset.src=src;
  if(!navigator.onLine){el.innerHTML=`<div class="off"><h3>No signal, so the map can't load</h3><p class="soft">Google Maps still works if you downloaded the area.</p><a class="btn dark" href="${link}" target="_blank" rel="noopener">${I('go')}Open Google Maps</a></div>`;return}
  const f=document.createElement('iframe');f.src=src;f.title=title;f.allowFullscreen=true;f.referrerPolicy='no-referrer-when-downgrade';el.replaceChildren(f);
}

// ---------- weather (Open-Meteo, free, no key)
let W=null;try{W=JSON.parse(localStorage.getItem(KEY+'.wx'))}catch(e){}
const wIcon=c=>c<2?'sun':c<50?'cloud':c<95?'rain':'storm';
const wText=c=>c===0?'Clear':c<3?'Some cloud':c===3?'Cloudy':c<50?'Fog':c<60?'Drizzle':c<70?'Rain':c<80?'Snow':c<83?'Showers':c<95?'Snow':'Storms';
const wx=n=>{const r=W&&W.d&&W.d[n-1];return r&&r.hi!=null?r:null};
async function loadWx(){
  if(!navigator.onLine||(W&&Date.now()-W.at<18e5))return;
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${DAYS.map(d=>d.wx[1])}&longitude=${DAYS.map(d=>d.wx[2])}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset&timezone=Australia%2FSydney&forecast_days=16&past_days=7`;
    const r=await fetch(u);if(!r.ok)throw 0;const j=await r.json();
    W={at:Date.now(),d:DAYS.map((d,i)=>{const x=j[i].daily,k=x.time.indexOf(d.date);return k<0?null:{c:x.weather_code[k],hi:x.temperature_2m_max[k],lo:x.temperature_2m_min[k],r:x.precipitation_probability_max[k],g:x.wind_gusts_10m_max[k],up:x.sunrise[k].slice(11),dn:x.sunset[k].slice(11)}})};
    try{localStorage.setItem(KEY+'.wx',JSON.stringify(W))}catch(e){}
    draw();
  }catch(e){}
}

// ---------- pages
function drawNow(){
  const s=cur(),d=DAYS[(s?s.d:DAYS.length)-1],w=wx(d.n),all=STOPS.length,left=STOPS.filter(x=>!S.done[x.id]).length;
  $('hero').innerHTML=scene(d.n)+`<div class="wrap t"><div><div class="d">Day ${d.n}, ${dayDate(d)}</div><h1>${s?esc(title(d)):'You made it home'}</h1></div>${w?`<div class="wx">${I(wIcon(w.c))}<b>${Math.round(w.hi)}°</b><small>${esc(d.wx[0])}</small></div>`:''}</div>`;
  $('hero').style.background=ART[d.n].slice(0,7);
  const pos=((all-left)/all)*100;
  $('road').innerHTML=`<div class="ln"></div>`+DAYS.map(x=>{const f=STOPS.findIndex(q=>q.d===x.n)/all*100,ok=byDay(x.n).every(q=>S.done[q.id]);return `<button data-goday="${x.n}" aria-label="Day ${x.n}" class="${ok?'ok':x.n===d.n?'on':''}" style="left:calc(28px + (100% - 56px)*${f/100})"><i>${x.n}</i></button>`}).join('')+`<svg class="car" viewBox="0 0 42 24" style="left:calc(28px + (100% - 56px)*${pos/100})" aria-hidden="true"><path d="M2 18v-6l7-2 5-7h14l6 7 6 2v6z" fill="#c93c20"/><path d="M15 5h6v5h-9zM23 5h4l4 5h-8z" fill="#d8f0f5"/><circle cx="11" cy="18.500" r="4.500" fill="#10242b"/><circle cx="32" cy="18.500" r="4.500" fill="#10242b"/><circle cx="11" cy="18.500" r="1.700" fill="#fff"/><circle cx="32" cy="18.500" r="1.700" fill="#fff"/></svg>`;
  // banner
  const td=today();let b='';
  if(s&&td&&td.n>s.d)b=`<div class="ban"><span>Today is Day ${td.n}. You are still on Day ${s.d}.</span><button class="btn" data-jump="${td.n}">Go to Day ${td.n}</button></div>`;
  else{const g=TODO[0][1].filter(t=>!S.todo[t[0]]).length;if(s&&s.id==='1a'&&g)b=`<div class="ban"><span>${g} job${g>1?'s':''} left before you go</span><a class="btn" style="text-decoration:none" href="${H('todo')}">See them</a></div>`}
  $('ban').innerHTML=b;
  if(!s){$('next').innerHTML=`<div class="next"><h2>That's the whole loop done</h2><p class="n">Now go make the film.</p><div class="ex"><button data-undo>Undo last tick</button></div></div>`;$('mapT').textContent='The whole loop';putMap($('nowMap'),loopSrc(),'Whole trip',dirL(LOOP[0]));$('after').innerHTML='';return}
  $('next').innerHTML=`<div class="next"><div class="k"><span class="row">${I(s.k)}Next stop</span><span>${s.op?'Optional':'Stop '+(STOPS.indexOf(s)+1)+' of '+all}</span></div><h2>${esc(s.n)}</h2>
  <div class="facts">${s.lv?`<span>Leave ${s.lv}</span>`:''}<span>Arrive ${s.t}</span>${s.dr?`<span>${I('car')}${hm(s.dr)}</span>`:''}</div>
  ${s.w&&s.w!=='You'?`<p class="n"><b>Driving:</b> ${esc(s.w)}</p>`:''}${s.o?`<p class="n">${esc(s.o)}</p>`:''}
  ${s.s?`<div class="shot">${I('film')}<span><b>Film this:</b> ${esc(s.s)}</span></div>`:''}
  <div class="act"><a class="btn dark" href="${dirL(s.q)}" target="_blank" rel="noopener">${I('go')}Directions</a><button class="btn white" data-done="${s.id}">${I('check')}Been there</button></div>
  <div class="ex">${s.p?tel(s.p):s.l?`<a href="${s.l[1]}" target="_blank" rel="noopener">${esc(s.l[0])}</a>`:'<span></span>'}<button data-skip="${s.id}">Skip this one</button></div></div>`;
  $('mapT').textContent=s.dr?'The drive there':'Where it is';
  if(page()==='now')putMap($('nowMap'),s.dr?embed(prevQ(s),[s.q]):place(s.q),'Map to '+s.n,dirL(s.q));
  const i=STOPS.indexOf(s);$('after').innerHTML=STOPS.slice(i+1).filter(x=>!S.done[x.id]).slice(0,4).map(x=>row(x,x.d!==s.d)).join('');
}
const row=(s,showDay)=>{const v=S.done[s.id],c=cur();return `<li class="stop${v?' x':''}${c&&c.id===s.id?' cur':''}"><button class="tick" role="checkbox" aria-checked="${!!v}" aria-label="${esc(s.n)}" data-tog="${s.id}"><i>${I('check')}</i></button><div><div class="tm">${showDay?`Day ${s.d}, `:''}<b>${s.t}</b>${s.dr?`, ${hm(s.dr)} drive`:''}${s.op?', optional':''}${v===2?', skipped':''}</div><h3>${esc(s.n)}</h3>${s.o&&!v?`<p>${esc(s.o)}</p>`:''}${s.w&&s.w!=='You'&&!v?`<p>${esc(s.w)}</p>`:''}</div><a class="go" href="${dirL(s.q)}" target="_blank" rel="noopener" aria-label="Directions to ${esc(s.n)}">${I('go')}</a></li>`};
let open=null;
function drawTrip(){
  const n=STOPS.filter(s=>S.done[s.id]===1).length,c=cur();if(open===null)open=new Set([c?c.d:DAYS.length]);
  $('prog').textContent=`${n} of ${STOPS.length} stops visited`;
  $('days').innerHTML=DAYS.map(d=>{const w=wx(d.n),l=byDay(d.n),m=l.reduce((a,s)=>a+(s.dr||0),0);return `<details class="day" id="day-${d.n}" data-d="${d.n}"${open.has(d.n)?' open':''}><summary>${scene(d.n,CROP[d.n])}<div class="h"><div class="d"><span>Day ${d.n}, ${dayDate(d)}</span><span>${l.filter(s=>S.done[s.id]).length}/${l.length}</span></div><h3 style="font-size:20px">${esc(title(d))}</h3><div class="m"><span>${I('car')}${m?hm(m):'No long drive'}</span>${w?`<span>${I(wIcon(w.c))}${Math.round(w.hi)}°, ${w.r}% rain</span>`:''}<span>${I(d.n===DAYS.length?'home':'bed')}${esc(d.stay)}</span></div></div></summary><ul>${l.map(s=>row(s)).join('')}</ul></details>`}).join('');
}
const loopSrc=()=>embed(LOOP[0],LOOP.slice(1));
let mapDay=0;
function drawMap(){
  $('chips').innerHTML=[0,...DAYS.map(d=>d.n)].map(n=>`<button data-map="${n}" aria-pressed="${n===mapDay}">${n?'Day '+n:'Whole loop'}</button>`).join('');
  if(!mapDay){const t=STOPS.reduce((a,s)=>a+(s.dr||0),0);$('mapSub').textContent=`About ${Math.round(t/60)} hours of driving over ${DAYS.length} days`;
    if(page()==='map')putMap($('bigMap'),loopSrc(),'Whole trip route','https://www.google.com/maps');
    $('openG').href='https://www.google.com/maps/dir/'+LOOP.filter((x,i)=>![3,6,8,11].includes(i)).map(E).join('/');
    $('legT').textContent='Driving each day';$('legs').innerHTML=DAYS.map(d=>`<li><span>Day ${d.n}, ${esc(title(d))}</span><b>${(x=>x?hm(x):'None')(byDay(d.n).reduce((a,s)=>a+(s.dr||0),0))}</b></li>`).join('');return}
  const d=DAYS[mapDay-1],l=byDay(mapDay),q=l.map(s=>s.k==='ferry'?[s.q,FERRY_TO]:[s.q]).flat();
  $('mapSub').textContent=`${dayDate(d)}, ${title(d)}`;
  if(page()==='map')putMap($('bigMap'),embed(d.start,q),`Day ${mapDay} route`,dirL(l[l.length-1].q));
  $('openG').href='https://www.google.com/maps/dir/'+[d.start,...q].map(E).join('/');
  $('legT').textContent='Leg by leg';$('legs').innerHTML=l.map(s=>`<li><span>${esc(s.n)}</span><b>${s.dr?hm(s.dr):'Nearby'}</b></li>`).join('');
}
let cam='iPhone',shotDay=null;
const tminus=(t,m)=>{let x=+t.slice(0,2)*60+ +t.slice(3)-m;return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};
function drawFilm(){
  const c=cur(),n=c?c.d:DAYS.length,w=wx(n);if(shotDay===null)shotDay=n;
  $('frame').innerHTML=scene(5).replace('</svg>','<g stroke="#fff" stroke-width="1.300" opacity=".85"><path d="M133 35V260M267 35V260M0 110H400M0 185H400"/></g><g fill="#4d7a3e"><path d="M0 260C6 226 2 210-4 196 10 214 16 236 18 260zM14 260c4-30 14-44 26-54-8 18-10 36-10 54zM34 260c2-22 10-34 24-42-8 14-10 26-10 42zM-2 260c-2-20 8-40 14-60 4 22 4 40 2 60z"/></g></svg>');
  $('lightT').textContent=`Best light, Day ${n}`;
  $('light').innerHTML=w?`<div>Sunrise<b>${tminus(w.up,0)}</b></div><div>Golden hour<b>${tminus(w.dn,60)}</b></div><div>Sunset<b>${tminus(w.dn,0)}</b></div>`:'<div>Sunrise<b>6:00</b></div><div>Golden hour<b>19:40</b></div><div>Sunset<b>20:40</b></div>';
  $('cams').innerHTML=Object.keys(CAMS).map(k=>`<button data-cam="${k}" aria-pressed="${k===cam}">${k}</button>`).join('');
  $('set').innerHTML=CAMS[cam].map(r=>`<li><b><span>${r[0]}</span><span>${r[1]}</span></b><p class="soft sm">${r[2]}</p></li>`).join('');
  $('moves').innerHTML=[['','Hold','Nothing moves but the scene.',5],['push','Push in','Two slow steps forward.',9],['slide','Slide past','Step sideways, past something close.',3],['tilt','Tilt up','Start on the ground, reveal the view.',7],['follow','Follow','Walk behind, knees soft.',1]].map(m=>`<div><div class="mv ${m[0]}">${scene(m[3])}</div><h3>${m[1]}</h3><p class="soft sm">${m[2]}</p></div>`).join('');
  $('shotDays').innerHTML=DAYS.map(d=>`<button data-sd="${d.n}" aria-pressed="${d.n===shotDay}">Day ${d.n}</button>`).join('');
  $('shots').innerHTML=byDay(shotDay).filter(s=>s.s).map(s=>tick('shots',s.id,s.n,`<p>${esc(s.s)}</p>`)).join('');
}
const tick=(g,id,h,x)=>`<li class="${S[g][id]?'x':''}"><button class="tick sq" role="checkbox" aria-checked="${!!S[g][id]}" aria-label="${esc(h)}" data-g="${g}" data-t="${id}"><i>${I('check')}</i></button><div class="tx"><h3>${esc(h)}</h3>${x||''}</div></li>`;
function drawTodo(){
  const a=TODO.flatMap(g=>g[1]),l=a.filter(t=>!S.todo[t[0]]).length;$('todoSub').textContent=l?`${l} of ${a.length} left`:'All done';
  $('todos').innerHTML=TODO.map(g=>`<section class="b"><h2>${g[0]}</h2><ul class="todo">${g[1].map(t=>tick('todo',t[0],t[1],(t[2]?`<p>${esc(t[2])}</p>`:'')+(t[3]||t[4]?`<div class="lk">${t[3]?tel(t[3]):''}${t[4]?`<a href="${t[4][1]}" target="_blank" rel="noopener">${I('link')}${t[4][0]}</a>`:''}</div>`:''))).join('')}</ul></section>`).join('');
}
function draw(){drawNow();drawTrip();drawMap();drawFilm();drawTodo()}

// ---------- navigation
const PAGES=[['now','Now'],['trip','Trip'],['map','Map'],['film','Film'],['todo','To do']];
function route(){
  const h=PAGES.some(p=>p[0]===page())?page():'now';
  for(const [p] of PAGES)$(p).hidden=p!==h;
  $('nav').innerHTML=PAGES.map(p=>`<a href="${H(p[0])}"${p[0]===h?' aria-current="page"':''}>${I(p[0])}${p[1]}</a>`).join('');
  if(h==='now')drawNow();if(h==='map')drawMap();scrollTo(0,0);
}
let last=null,tt;
function toast(m,undo){$('toast').innerHTML=`<span>${esc(m)}</span>${undo?'<button data-undo>Undo</button>':''}`;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,5000)}
const snap=()=>{last=JSON.stringify(S.done)};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.done||D.skip){const id=D.done||D.skip;snap();S.done[id]=D.done?1:2;save();draw();const c=cur();toast(c?'Next: '+c.n:'Trip complete',1);scrollTo({top:0,behavior:'smooth'})}
  else if(D.tog){snap();S.done[D.tog]?delete S.done[D.tog]:S.done[D.tog]=1;save();draw()}
  else if('undo' in D){if(last===null){const k=STOPS.filter(s=>S.done[s.id]).pop();if(k)delete S.done[k.id]}else S.done=JSON.parse(last);last=null;save();draw();$('toast').hidden=true}
  else if(D.jump){snap();STOPS.forEach(s=>{if(s.d<+D.jump&&!S.done[s.id])S.done[s.id]=2});save();draw();toast('Earlier stops marked as skipped',1)}
  else if(D.goday){open=new Set([+D.goday]);drawTrip();location.hash=H('trip');setTimeout(()=>$('day-'+D.goday).scrollIntoView(),60)}
  else if(D.map!==undefined){mapDay=+D.map;const x=$('chips').scrollLeft;drawMap();$('chips').scrollLeft=x}
  else if(D.cam){cam=D.cam;drawFilm()}
  else if(D.sd){shotDay=+D.sd;const x=$('shotDays').scrollLeft;drawFilm();$('shotDays').scrollLeft=x}
  else if(D.t){S[D.g][D.t]?delete S[D.g][D.t]:S[D.g][D.t]=1;save();drawTodo();drawFilm();drawNow()}
  else if(b.id==='share')share();
});
$('days').addEventListener('toggle',e=>{const n=+e.target.dataset.d;e.target.open?open.add(n):open.delete(n)},true);
async function share(){
  const u=location.origin+location.pathname+H('ticks=')+Object.entries(S.done).map(([k,v])=>k+v).join('.')+'~'+Object.keys(S.todo).join('.');
  try{if(navigator.share){await navigator.share({title:'My road trip ticks',url:u});return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(u);toast('Link copied. Send it to the other phone.')}catch(e){prompt('Copy this link',u)}
}
function take(){
  const m=page().match(/^ticks=([^~]*)~?(.*)$/);if(!m)return;
  snap();for(const x of m[1].split('.')){const id=x.slice(0,2),v=+x[2];if(STOPS.some(s=>s.id===id)&&(v===1||v===2)&&S.done[id]!==1)S.done[id]=v}
  const ids=TODO.flatMap(g=>g[1]).map(t=>t[0]);for(const x of m[2].split('.'))if(ids.includes(x))S.todo[x]=1;
  save();history.replaceState(null,'',location.pathname+H('now'));toast('Ticks from the other phone added',1);
}
addEventListener('hashchange',()=>{if(page().startsWith('ticks=')){take();draw()}route()});
for(const v of ['online','offline'])addEventListener(v,()=>{for(const m of ['nowMap','bigMap'])$(m).dataset.src='';loadWx();route()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){loadWx();drawNow()}});
take();draw();route();loadWx();


}
