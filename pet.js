// Couple Pet versi game: ruangan, koin, level, perawatan, belanja, dekorasi, petualangan
let petData=null,petTimer=null,petTab='care',petInit=false;
const petRef=()=>sub('pet').doc('main');
const HR=36e5,INC=n=>firebase.firestore.FieldValue.increment(n);
const RATE={hunger:4,happy:3,clean:2},LEG={hunger:'lastFed',happy:'lastPlayed'};
const stat=(p,k)=>{const b=p[k+'0']??100,at=p[k+'At']??p[LEG[k]]??Date.now();return Math.max(0,Math.min(100,Math.round(b-(Date.now()-at)/HR*RATE[k])));};
const FOODS={apel:['🍎','Apel',5,30,5],burger:['🍔','Burger',15,60,15],steak:['🥩','Steak',30,100,30]};
const WALLS=[['#f8d7c4',0],['#d8e8f8',20],['#e0f5d8',20],['#f6dcf0',20]];
const FLOORS=[['#e6b98f',0],['#c9b28f',20],['#b8d0b0',20],['#d9c2e8',20]];
const FURN=[['🪴',25],['🛋️',40],['🖼️',25],['🧸',25]],SPOT=[6,74,24,58];
const DURS=[[30,'30 menit',10,20],[120,'2 jam',40,70],[360,'6 jam',120,180]];
const petFace=lv=>['🐣','🐥','🐱','🦊'][Math.min(lv,4)-1];
const has=(p,id)=>(id[0]!=='u'&&id.slice(1)==='0')||(p.owned||[]).includes(id);

async function up(o,msg){try{await petRef().update(o);if(msg)say(msg);}catch(e){say('Gagal: '+(e.message||e.code));}}
const buy=(price,o,msg)=>{if((petData.coins||0)<price)return say('Koin tidak cukup 🪙');up({...o,coins:INC(-price)},msg);};
const gain=(k,n)=>({[k+'0']:Math.min(100,stat(petData,k)+n),[k+'At']:Date.now()});
const btn=(t,f,c)=>{const b=mk('button',t);b.type='button';b.className=c||'light';b.onclick=f;b.style.margin='4px';return b;};

function bar(label,v){const w=mk('div');w.style.margin='6px 0';
  const p=document.createElement('progress');p.max=100;p.value=v;p.style.width='100%';
  w.append(mk('div',label+': '+v+'%'),p);return w;}

function renderPet(){
  const b=$('petBox');b.innerHTML='';$('petActs').innerHTML='';b.style.textAlign='left';
  const p=petData;
  if(!p){
    b.style.textAlign='center';b.append(mk('div','Belum ada peliharaan. Adopsi satu berdua ♡'));
    const i=document.createElement('input');i.placeholder='Nama peliharaan';i.maxLength=20;
    b.append(i,btn('Adopsi',async()=>{const n=i.value.trim();if(!n)return say('Beri nama dulu.');
      try{await petRef().set({name:n,xp:0,coins:100,lastFed:Date.now(),lastPlayed:Date.now(),by:user.uid});}
      catch(e){say('Gagal adopsi: '+(e.message||e.code));}},'primary'));return;}
  if(p.coins===undefined&&!petInit){petInit=true;up({coins:100});}
  const hu=stat(p,'hunger'),ha=stat(p,'happy'),cl=stat(p,'clean'),lv=Math.floor(p.xp/50)+1,low=Math.min(hu,ha,cl);
  const away=p.adv&&p.adv.until>Date.now(),back=p.adv&&p.adv.until<=Date.now();
  // bar atas
  const top=mk('div');top.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px';
  const xp=document.createElement('progress');xp.max=50;xp.value=p.xp%50;xp.style.cssText='flex:1;margin:0 10px';
  top.append(mk('b','Lv '+lv),xp,mk('b','🪙 '+(p.coins||0)));
  // ruangan
  const room=mk('div');room.style.cssText='position:relative;height:250px;border-radius:20px;overflow:hidden;background:'+WALLS[p.wall||0][0];
  const fl=mk('div');fl.style.cssText='position:absolute;left:0;right:0;bottom:0;height:34%;background:'+FLOORS[p.floor||0][0];room.append(fl);
  FURN.forEach((f,i)=>{if(!has(p,'u'+i))return;const e=mk('div',f[0]);e.style.cssText='position:absolute;bottom:34%;font-size:36px;left:'+SPOT[i]+'%';room.append(e);});
  const pe=mk('div',away?'🎒':low<25?'😢':petFace(lv));pe.style.cssText='position:absolute;bottom:30%;left:0;right:0;text-align:center;font-size:76px';
  const say1=away?p.name+' sedang jalan-jalan… pulang '+new Date(p.adv.until).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
    :back?p.name+' sudah pulang! Ambil hadiahnya di Petualangan.':low<25?'Aku butuh perhatian…':low<60?'Temani aku dong ♡':'Aku senang sama kalian ♡';
  const bub=mk('div',say1);bub.style.cssText='position:absolute;top:10px;left:10px;right:10px;background:#fff;border-radius:14px;padding:6px 10px;font-size:13px;text-align:center';
  room.append(pe,bub);
  // menu bawah
  const nav=mk('div');nav.style.cssText='display:flex;justify-content:space-around;margin:10px 0';
  [['care','🧼 Perawatan'],['deco','🏠 Dekorasi'],['shop','🛒 Belanja'],['adv','🧭 Petualangan']].forEach(([k,l])=>
    nav.append(btn(l,()=>{petTab=k;renderPet();},petTab===k?'primary':'light')));
  const pn=mk('div');pn.style.cssText='background:#fff;border-radius:16px;padding:12px';
  if(petTab==='care'){
    pn.append(mk('b',p.name),bar('Kenyang',hu),bar('Bahagia',ha),bar('Bersih',cl));
    pn.append(btn('🍖 Makan biasa (gratis)',()=>up({...gain('hunger',25),xp:INC(3)})));
    Object.entries(FOODS).forEach(([id,f])=>{const n=(p.inv||{})[id]||0;
      if(n>0)pn.append(btn(f[0]+' '+f[1]+' ×'+n,()=>up({...gain('hunger',f[3]),xp:INC(f[4]),['inv.'+id]:INC(-1)})));});
    pn.append(btn('🛁 Mandi',()=>up({...gain('clean',60),xp:INC(5)})),
      btn('🎾 Main (+2🪙)',()=>up({...gain('happy',40),xp:INC(5),coins:INC(2)})));
  }else if(petTab==='shop'){
    pn.append(mk('b','Makanan'));
    Object.entries(FOODS).forEach(([id,f])=>pn.append(btn(f[0]+' '+f[1]+' · '+f[2]+'🪙',()=>buy(f[2],{['inv.'+id]:INC(1)},f[1]+' dibeli.'))));
    pn.append(mk('div','Dekorasi'));
    WALLS.forEach((w,i)=>{if(!has(p,'w'+i))pn.append(btn('Dinding '+i+' · '+w[1]+'🪙',()=>buy(w[1],{owned:firebase.firestore.FieldValue.arrayUnion('w'+i),wall:i},'Dinding dipasang.')));});
    FLOORS.forEach((w,i)=>{if(!has(p,'f'+i))pn.append(btn('Lantai '+i+' · '+w[1]+'🪙',()=>buy(w[1],{owned:firebase.firestore.FieldValue.arrayUnion('f'+i),floor:i},'Lantai dipasang.')));});
    FURN.forEach((f,i)=>{if(!has(p,'u'+i))pn.append(btn(f[0]+' · '+f[1]+'🪙',()=>buy(f[1],{owned:firebase.firestore.FieldValue.arrayUnion('u'+i)},'Perabot dipasang.')));});
  }else if(petTab==='deco'){
    pn.append(mk('b','Pilih dinding'));
    WALLS.forEach((w,i)=>{if(has(p,'w'+i)){const k=btn('Dinding '+i,()=>up({wall:i}),(p.wall||0)===i?'primary':'light');k.style.background=w[0];pn.append(k);}});
    pn.append(mk('div','Pilih lantai'));
    FLOORS.forEach((w,i)=>{if(has(p,'f'+i)){const k=btn('Lantai '+i,()=>up({floor:i}),(p.floor||0)===i?'primary':'light');k.style.background=w[0];pn.append(k);}});
    pn.append(mk('div','Perabot dibeli otomatis tampil di ruangan. Beli lagi di Belanja.'));
  }else{
    if(back){pn.append(mk('div','🎁 Hadiah: '+p.adv.reward+'🪙'),btn('Ambil hadiah',()=>up({adv:firebase.firestore.FieldValue.delete(),coins:INC(p.adv.reward),xp:INC(Math.round(p.adv.reward/2))},'Hadiah diambil!'),'primary'));}
    else if(away)pn.append(mk('div',p.name+' masih jalan-jalan. Tunggu sampai pulang ♡'));
    else{pn.append(mk('b','Kirim '+p.name+' jalan-jalan'));
      DURS.forEach(d=>pn.append(btn('🧭 '+d[1]+' ('+d[2]+'-'+d[3]+'🪙)',()=>up({adv:{until:Date.now()+d[0]*60000,reward:d[2]+Math.floor(Math.random()*(d[3]-d[2]+1))}},'Berangkat!'))));}
  }
  b.append(top,room,nav,pn);
}

function startPet(){
  petInit=false;
  sp.unsub.push(petRef().onSnapshot(s=>{petData=s.exists?s.data():null;renderPet();},
    e=>say('Gagal memuat peliharaan: '+(e.message||e.code))));
  petTimer=setInterval(()=>{if(petData)renderPet();},30000);
  sp.unsub.push(()=>{clearInterval(petTimer);petTimer=null;petData=null;});
}

const _startSpace=startSpace;
startSpace=function(){_startSpace();if(user&&userData&&userData.partnerUid)startPet();};
