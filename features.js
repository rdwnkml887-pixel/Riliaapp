// Chat, Lokasi, Kenangan, Kalender (semua khusus pasangan yang terhubung)
let sp={unsub:[],watch:null,last:0};
const sub=n=>db.collection('couples').doc(coupleId()).collection(n);
const mk=(t,c)=>{const e=document.createElement(t);if(c)e.textContent=c;return e;};

document.querySelectorAll('#space .tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#space .tabs button').forEach(x=>x.classList.toggle('selected',x===b));
  ['chat','loc','mem','cal','pet'].forEach(t=>$('t-'+t).classList.toggle('hidden',t!==b.dataset.t));
});

function stopSpace(){
  sp.unsub.forEach(f=>f());sp.unsub=[];
  if(sp.watch!==null){navigator.geolocation.clearWatch(sp.watch);sp.watch=null;}
}

function startSpace(){
  stopSpace();
  const box=$('space');
  if(!user||!userData||!userData.partnerUid){box.classList.add('hidden');return;}
  box.classList.remove('hidden');
  const err=n=>e=>say('Gagal memuat '+n+': '+(e.message||e.code));

  // CHAT
  sp.unsub.push(sub('messages').orderBy('at').limitToLast(100).onSnapshot(s=>{
    const m=$('msgs');m.innerHTML='';
    if(s.empty){m.textContent='Belum ada pesan. Mulai dulu ♡';return;}
    s.forEach(d=>{const x=d.data(),mine=x.from===user.uid;
      const r=mk('div',(mine?'Kamu: ':'Pasangan: ')+x.text);r.style.textAlign=mine?'right':'left';r.style.margin='4px 0';m.append(r);});
    m.scrollTop=m.scrollHeight;
  },err('chat')));

  // LOKASI
  sp.unsub.push(sub('locations').onSnapshot(s=>{
    const b=$('locBox');b.innerHTML='';
    const o=s.docs.find(d=>d.id!==user.uid);
    if(!o){b.textContent='Pasangan belum membagikan lokasi.';return;}
    const x=o.data();
    const t=x.at?x.at.toDate().toLocaleString('id-ID'):'baru saja';
    b.append(mk('div','Lokasi pasangan (terakhir: '+t+')'));
    const f=document.createElement('iframe');f.style.cssText='width:100%;height:220px;border:0;border-radius:12px;margin-top:8px';
    f.src='https://www.openstreetmap.org/export/embed.html?bbox='+(x.lng-.005)+','+(x.lat-.003)+','+(x.lng+.005)+','+(x.lat+.003)+'&layer=mapnik&marker='+x.lat+','+x.lng;
    const l=mk('a','Buka di peta');l.href='https://www.openstreetmap.org/?mlat='+x.lat+'&mlon='+x.lng+'#map=17/'+x.lat+'/'+x.lng;l.target='_blank';
    b.append(f,l);
  },err('lokasi')));
  $('locBtn').textContent=sp.watch===null?'Bagikan lokasiku':'Berhenti bagikan lokasi';

  // KENANGAN
  sp.unsub.push(sub('photos').orderBy('at','desc').limit(30).onSnapshot(s=>{
    const p=$('photos');p.innerHTML='';
    if(s.empty){p.textContent='Belum ada foto.';return;}
    s.forEach(d=>{const x=d.data(),w=mk('div');w.style.margin='12px 0';
      const i=document.createElement('img');i.src=x.img;i.style.cssText='width:100%;border-radius:12px';
      w.append(i);if(x.caption)w.append(mk('div',x.caption));
      if(x.by===user.uid){const k=mk('button','Hapus');k.className='light';k.onclick=()=>d.ref.delete().catch(e=>say('Gagal hapus: '+e.message));w.append(k);}
      p.append(w);});
  },err('foto')));

  // KALENDER
  sp.unsub.push(sub('events').orderBy('date').onSnapshot(s=>{
    const b=$('evs');b.innerHTML='';
    if(s.empty){b.textContent='Belum ada hari spesial.';return;}
    s.forEach(d=>{const x=d.data(),q=parseDate(x.date),n=Math.round((utc(q.y,q.m,q.d)-todayUtc())/DAY);
      const r=mk('div',x.title+' · '+x.date+' · '+(n>0?n+' hari lagi':n===0?'HARI INI ♡':'sudah lewat'));
      r.style.margin='6px 0';
      if(x.by===user.uid){const k=mk('button','Hapus');k.className='light';k.onclick=()=>d.ref.delete();r.append(' ',k);}
      b.append(r);});
  },err('kalender')));
}

$('msgForm').onsubmit=async e=>{e.preventDefault();
  const t=$('msgText').value.trim();if(!t)return;$('msgText').value='';
  try{await sub('messages').add({from:user.uid,text:t.slice(0,1000),at:firebase.firestore.FieldValue.serverTimestamp()});}
  catch(x){say('Gagal kirim pesan: '+(x.message||x.code));}};

$('locBtn').onclick=async()=>{
  if(sp.watch!==null){navigator.geolocation.clearWatch(sp.watch);sp.watch=null;
    try{await sub('locations').doc(user.uid).delete();}catch(e){}
    $('locBtn').textContent='Bagikan lokasiku';say('Berbagi lokasi dihentikan.');return;}
  if(!navigator.geolocation){say('Perangkat tidak mendukung lokasi.');return;}
  sp.watch=navigator.geolocation.watchPosition(pos=>{
    if(Date.now()-sp.last<15000)return;sp.last=Date.now();
    sub('locations').doc(user.uid).set({lat:pos.coords.latitude,lng:pos.coords.longitude,
      at:firebase.firestore.FieldValue.serverTimestamp()}).catch(e=>say('Gagal kirim lokasi: '+e.message));
  },e=>{say('Izin lokasi ditolak atau gagal: '+e.message);sp.watch=null;$('locBtn').textContent='Bagikan lokasiku';},
  {enableHighAccuracy:true});
  $('locBtn').textContent='Berhenti bagikan lokasi';say('Lokasimu sekarang dibagikan ke pasangan.');
};

function shrink(f){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{
  const k=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement('canvas');
  c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);
  URL.revokeObjectURL(i.src);ok(c.toDataURL('image/jpeg',.7));};i.onerror=no;i.src=URL.createObjectURL(f);});}

$('photoIn').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const img=await shrink(f);
    if(img.length>900000)throw Error('Foto terlalu besar.');
    await sub('photos').add({by:user.uid,img,caption:$('photoCap').value.trim().slice(0,200),
      at:firebase.firestore.FieldValue.serverTimestamp()});
    $('photoCap').value='';say('Foto tersimpan.');
  }catch(x){say('Gagal upload foto: '+(x.message||x.code));}
  e.target.value='';};

$('evForm').onsubmit=async e=>{e.preventDefault();
  try{await sub('events').add({by:user.uid,title:$('evTitle').value.trim().slice(0,80),date:$('evDate').value});
    $('evTitle').value='';}catch(x){say('Gagal tambah acara: '+(x.message||x.code));}};
