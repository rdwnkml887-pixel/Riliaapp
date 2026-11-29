// Tampilan beranda: peta, pill jadian, tile menu, navigasi bawah
const PAGES=['chat','loc','mem','cal','pet','wid','har'];
let lastDocs=[],lastKm=null,lastDays=null,avs={},sat=false,baseL=null;
let map=null,layers=[],hp={partner:'Pasangan'},noticeT=null;
const esc2=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');

const STREET='https://tile.openstreetmap.org/{z}/{x}/{y}.png',SAT='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
function go(t){
  ['home','me',...PAGES].forEach(x=>document.body.classList.remove('pg-'+x));
  document.body.classList.add('pg-'+t);
  PAGES.forEach(p=>$('t-'+p).classList.toggle('hidden',p!==t));
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.g===t));
  if(t==='wid')renderWid();
  if(t==='me')renderStats();
  if(t==='har')renderHar();
  if(t==='chat'){try{localStorage.setItem('seen_'+user.uid,Date.now());}catch(e){}$('dot').classList.remove('on');}
  if(t==='home'&&map)setTimeout(()=>map.invalidateSize(),60);
}
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>go(b.dataset.g));

new MutationObserver(()=>{const n=$('notice');n.classList.add('show');clearTimeout(noticeT);noticeT=setTimeout(()=>n.classList.remove('show'),4000);})
  .observe($('notice'),{childList:true,characterData:true,subtree:true});

function km(a,b){const r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);
  const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;
  return 12742*Math.asin(Math.sqrt(h));}

function drawMap(docs){
  layers.forEach(l=>map.removeLayer(l));layers=[];
  const pts=[];document.body.classList.remove('together');$('pillSub').textContent='JADIAN';
  docs.forEach(d=>{const x=d.data(),me=d.id===user.uid,n=(me?userData.displayName:hp.partner)||'?';
    const ic=L.divIcon({className:'',html:avHtml(d.id,me,n),iconSize:[48,48],iconAnchor:[24,24]});
    layers.push(L.marker([x.lat,x.lng],{icon:ic}).addTo(map));pts.push([x.lat,x.lng]);});
  if(pts.length===2){
    layers.push(L.polyline(pts,{color:'#a78bfa',dashArray:'6 8',weight:4}).addTo(map));
    const mid=[(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2],d=km(pts[0],pts[1]);lastKm=d;document.body.classList.toggle('together',d<.1);$('pillSub').textContent=d<.1?'SEDANG BERSAMA 💞':'JADIAN';
    layers.push(L.marker(mid,{icon:L.divIcon({className:'',html:'<div class="km">'+(d<.1?'💞 Bersama':d<1?Math.round(d*1000)+' m':d.toFixed(d<10?1:0)+' km')+'</div>',iconSize:[70,24],iconAnchor:[35,12]})}).addTo(map));
    map.fitBounds(pts,{padding:[70,70],maxZoom:15});
  }else if(pts.length===1)map.setView(pts[0],14);
}

function initHome(){
  if(!map){map=L.map('map',{zoomControl:false}).setView([-2.5,118],4);
    baseL=L.tileLayer(STREET,{attribution:'© OpenStreetMap / Esri'}).addTo(map);}
  db.collection('users').doc(userData.partnerUid).get().then(s=>{if(s.exists)hp.partner=s.data().displayName;}).catch(()=>{});
  sp.unsub.push(sub('locations').onSnapshot(s=>{lastDocs=s.docs;drawMap(s.docs);},()=>{}));
  initExtras();
  sp.unsub.push(db.collection('couples').doc(coupleId()).onSnapshot(s=>{
    if(!s.exists){$('pillDays').textContent='atur tanggal';return;}
    const q=parseDate(s.data().startDate);
    lastDays=Math.floor((todayUtc()-utc(q.y,q.m,q.d))/DAY)+1;$('pillDays').textContent=lastDays+' hari';
  },()=>{}));
}

const _s2=startSpace;
startSpace=function(){
  _s2();
  const ok=!!(user&&userData&&userData.partnerUid);
  document.body.classList.toggle('paired',ok);
  if(!ok){['home','me',...PAGES].forEach(x=>document.body.classList.remove('pg-'+x));return;}
  initHome();
  if(![...document.body.classList].some(c=>c.startsWith('pg-')))go('home');
};

function avHtml(id,me,n){const i=avs[id];
  return '<div class="av'+(me?' me':'')+'"'+(i?' style="background:url('+i+') center/cover"':'')+'>'+(i?'':esc2(n[0].toUpperCase()))+'</div>';}

function renderWid(){
  const w=$('wid');w.innerHTML='';
  const card=(a,b,c)=>{const d=mk('div');d.style.cssText='background:#fff;border:2px solid #f7b6d2;border-radius:20px;padding:16px;margin:12px 0;text-align:center';
    const x=mk('div',a);x.style.fontSize='34px';d.append(x,mk('div',b),mk('b',c));return d;};
  const dist=lastKm===null?'belum ada lokasi':lastKm<1?Math.round(lastKm*1000)+' m':lastKm.toFixed(1)+' km';
  w.append(mk('h2','Widget'),card('💞','Jadian',lastDays===null?'-':lastDays+' hari'),card('📍','Jarak',dist),
    card('🐾','Peliharaan',petData?petData.name+' · Lv '+(Math.floor(petData.xp/50)+1):'belum diadopsi'));
  const k=mk('button','▦ Buka Kalender');k.className='light';k.onclick=()=>go('cal');w.append(k);
}

function tiny(f){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;
  const s=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,160,160);
  URL.revokeObjectURL(i.src);ok(c.toDataURL('image/jpeg',.7));};i.onerror=no;i.src=URL.createObjectURL(f);});}

$('avIn').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{await sub('profiles').doc(user.uid).set({img:await tiny(f)});say('Foto profil disimpan.');}
  catch(x){say('Gagal simpan foto profil: '+(x.message||x.code));}e.target.value='';};
$('setBtn').onclick=()=>go('me');
$('bell').onclick=()=>go('chat');
$('layerBtn').onclick=()=>{if(!baseL)return;sat=!sat;baseL.setUrl(sat?SAT:STREET);};

function initExtras(){
  sp.unsub.push(sub('profiles').onSnapshot(s=>{avs={};s.forEach(d=>avs[d.id]=d.data().img);if(map)drawMap(lastDocs);},()=>{}));
  sp.unsub.push(sub('messages').orderBy('at').limitToLast(1).onSnapshot(s=>{
    if(s.empty)return;const x=s.docs[0].data();let seen=0;
    try{seen=+localStorage.getItem('seen_'+user.uid)||0;}catch(e){}
    const t=x.at?x.at.toMillis():Date.now();
    $('dot').classList.toggle('on',x.from!==user.uid&&t>seen&&!document.body.classList.contains('pg-chat'));
  },()=>{}));
}
