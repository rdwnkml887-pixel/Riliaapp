const $=id=>document.getElementById(id);
let mode='login', user=null, userData=null, unsubIncoming=null, unsubSent=null, unsubCouple=null;
const say=m=>{$('notice').textContent=m};

function setMode(m){
  mode=m;
  $('loginTab').classList.toggle('selected',m==='login');
  $('registerTab').classList.toggle('selected',m==='register');
  $('nameWrap').style.display=m==='register'?'block':'none';
  $('authSubmit').textContent=m==='login'?'Masuk':'Buat akun';
}
$('loginTab').onclick=()=>setMode('login');
$('registerTab').onclick=()=>setMode('register');
setMode('login');

function makeCode(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length:8},()=>chars[Math.floor(Math.random()*chars.length)]).join('');
}

async function loadProfile(u,name=''){
  const userRef=db.collection('users').doc(u.uid);
  let snap=await userRef.get();

  if(!snap.exists){
    const inviteCode=makeCode();
    const displayName=name||u.email.split('@')[0]||'Pengguna RILIA';
    await userRef.set({
      uid:u.uid,email:u.email,displayName,inviteCode,partnerUid:null,
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('pairCodes').doc(inviteCode).set({
      ownerUid:u.uid,ownerName:displayName,partnerUid:null,partnerName:null,
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });
    snap=await userRef.get();
  }

  const data=snap.data();
  // Perbaikan akun lama: buat dokumen kode jika belum ada.
  const codeRef=db.collection('pairCodes').doc(data.inviteCode);
  const codeSnap=await codeRef.get();
  if(!codeSnap.exists){
    await codeRef.set({
      ownerUid:u.uid,ownerName:data.displayName,partnerUid:null,partnerName:null,
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });
  }
  return data;
}

$('authForm').onsubmit=async e=>{
  e.preventDefault();
  $('authSubmit').disabled=true;
  try{
    const email=$('email').value.trim(), password=$('password').value;
    if(mode==='register'){
      const name=$('displayName').value.trim();
      if(!name) throw Error('Isi nama panggilan.');
      const cred=await auth.createUserWithEmailAndPassword(email,password);
      await loadProfile(cred.user,name);
      say('Akun berhasil dibuat.');
    }else{
      await auth.signInWithEmailAndPassword(email,password);
      say('Berhasil masuk ke RILIA.');
    }
  }catch(e){say('Gagal: '+(e.message||e.code||'Kesalahan tidak diketahui'));}
  finally{$('authSubmit').disabled=false;}
};

$('logout').onclick=()=>auth.signOut();

auth.onAuthStateChanged(async u=>{
  user=u;
  $('authPanel').classList.toggle('hidden',!!u);
  $('userPanel').classList.toggle('hidden',!u);
  if(unsubIncoming){unsubIncoming();unsubIncoming=null;}
  if(unsubSent){unsubSent();unsubSent=null;}
  if(unsubCouple){unsubCouple();unsubCouple=null;}
  if(!u){if(typeof startSpace==='function')startSpace();say('Masuk atau daftar untuk menggunakan RILIA.');return;}
  try{
    userData=await loadProfile(u);
    $('hello').textContent='Halo, '+userData.displayName;
    $('myCode').textContent=userData.inviteCode;
    await refreshPair();
    watchInvites();
  }catch(e){say('Gagal memuat akun: '+(e.message||e.code));}
});

async function refreshPair(){
  const snap=await db.collection('users').doc(user.uid).get();
  userData=snap.data();
  if(userData.partnerUid){
    const partner=await db.collection('users').doc(userData.partnerUid).get();
    $('pairStatus').textContent=partner.exists
      ?'Terhubung dengan '+partner.data().displayName+'.'
      :'Akun pasangan sudah terhubung.';
  }else{
    $('pairStatus').textContent='Belum terhubung dengan pasangan.';
  }
  startCoupleWatch();
  if(typeof startSpace==='function')startSpace();
}

$('copyCode').onclick=async()=>{
  try{await navigator.clipboard.writeText(userData.inviteCode);say('Kode undangan disalin.');}
  catch(e){say('Kode undangan: '+userData.inviteCode);}
};

// FIX UTAMA:
// Jangan membaca users/{ownerUid} milik akun lain. Rules memang melarangnya.
// Data pemilik kode diambil dari pairCodes/{kode}, yang memang mengizinkan get.
$('joinForm').onsubmit=async e=>{
  e.preventDefault();
  const inviteCode=$('joinCode').value.trim().toUpperCase();
  try{
    if(!inviteCode) throw Error('Masukkan kode pasangan.');
    if(inviteCode===userData.inviteCode) throw Error('Tidak bisa memakai kode sendiri.');
    if(userData.partnerUid) throw Error('Akun kamu sudah terhubung.');

    const codeSnap=await db.collection('pairCodes').doc(inviteCode).get();
    if(!codeSnap.exists) throw Error('Kode tidak ditemukan.');
    const codeData=codeSnap.data();
    if(!codeData.ownerUid) throw Error('Data pemilik kode tidak lengkap.');
    if(codeData.ownerUid===user.uid) throw Error('Kode tersebut milik akunmu.');
    if(codeData.partnerUid) throw Error('Pemilik kode sudah terhubung dengan pasangan.');

    const inviteId=codeData.ownerUid+'_'+user.uid;
    const inviteRef=db.collection('pairInvites').doc(inviteId);
    await inviteRef.set({
      recipientUid:codeData.ownerUid,
      requesterUid:user.uid,
      requesterName:userData.displayName||'Pengguna RILIA',
      inviteCode:inviteCode,
      status:'pending',
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });

    $('joinCode').value='';
    say('Permintaan berhasil dikirim. Menunggu persetujuan pasangan.');
  }catch(e){
    console.error('RILIA pairing request error:',e);
    say('Gagal mengirim: '+(e.message||e.code||'Kesalahan tidak diketahui'));
  }
};

function watchInvites(){
  unsubIncoming=db.collection('pairInvites')
    .where('recipientUid','==',user.uid)
    .where('status','==','pending')
    .onSnapshot(snapshot=>{
      const box=$('incoming');
      if(snapshot.empty){box.textContent='Tidak ada permintaan masuk.';return;}
      box.innerHTML='';
      snapshot.forEach(doc=>{
        const data=doc.data();
        const row=document.createElement('div');row.className='invite';
        const label=document.createElement('span');
        label.textContent=(data.requesterName||'Pengguna')+' ingin terhubung.';
        const button=document.createElement('button');button.textContent='Terima';
        button.onclick=()=>acceptInvite(doc.id,data);
        row.append(label,button);box.append(row);
      });
    },error=>say('Gagal memuat permintaan masuk: '+(error.message||error.code)));

  unsubSent=db.collection('pairInvites')
    .where('requesterUid','==',user.uid)
    .where('status','==','accepted')
    .onSnapshot(async snapshot=>{
      if(snapshot.empty)return;
      try{
        const invite=snapshot.docs[0].data();
        const myRef=db.collection('users').doc(user.uid);
        const mine=await myRef.get();
        if(!mine.data().partnerUid){
          await myRef.update({partnerUid:invite.recipientUid});
          await refreshPair();
          say('Pasangan berhasil terhubung.');
        }
      }catch(e){say('Gagal memperbarui status pasangan: '+(e.message||e.code));}
    },error=>say('Gagal memeriksa status undangan: '+(error.message||error.code)));
}

async function acceptInvite(id,data){
  try{
    if(userData.partnerUid) throw Error('Akun kamu sudah terhubung.');
    const inviteRef=db.collection('pairInvites').doc(id);
    await db.runTransaction(async tx=>{
      const inviteSnap=await tx.get(inviteRef);
      const myRef=db.collection('users').doc(user.uid);
      const mySnap=await tx.get(myRef);
      if(!inviteSnap.exists||inviteSnap.data().status!=='pending')
        throw Error('Permintaan sudah tidak berlaku.');
      if(mySnap.data().partnerUid) throw Error('Akun kamu sudah terhubung.');
      tx.update(inviteRef,{
        status:'accepted',
        acceptedAt:firebase.firestore.FieldValue.serverTimestamp()
      });
      tx.update(myRef,{partnerUid:data.requesterUid});
    });
    await refreshPair();
    say('Permintaan diterima. Pasangan sedang disinkronkan.');
  }catch(e){
    say('Gagal menerima permintaan: '+(e.message||e.code));
  }
}

// ===== Hari jadian =====
const DAY=86400000;
const utc=(y,m,d)=>Date.UTC(y,m,d);
function parseDate(s){const [y,m,d]=s.split('-').map(Number);return {y,m:m-1,d};}
function todayUtc(){const n=new Date();return utc(n.getFullYear(),n.getMonth(),n.getDate());}
function daysInMonth(y,m){return new Date(y,m+1,0).getDate();}
function nextOccurrence(start,monthly,today){
  const t=new Date(today);let y=t.getUTCFullYear(),m=t.getUTCMonth();
  for(let i=0;i<14;i++){
    const mm=monthly?(m+i)%12:start.m, yy=monthly?y+Math.floor((m+i)/12):y+(i>0?i:0);
    if(!monthly&&i>1)break;
    const dd=Math.min(start.d,daysInMonth(yy,mm));
    const ts=utc(yy,mm,dd);
    if(ts>=today)return ts;
  }
  return null;
}
function coupleId(){return [user.uid,userData.partnerUid].sort().join('_');}

function startCoupleWatch(){
  if(unsubCouple){unsubCouple();unsubCouple=null;}
  const box=$('loveCounter');
  if(!userData||!userData.partnerUid){box.textContent='Hubungkan dengan pasangan dulu.';return;}
  unsubCouple=db.collection('couples').doc(coupleId()).onSnapshot(snap=>{
    if(!snap.exists){box.textContent='Tanggal jadian belum diatur. Pilih tanggal di bawah lalu simpan.';return;}
    const s=snap.data().startDate; $('startDate').value=s;
    const st=parseDate(s), today=todayUtc();
    const diff=Math.floor((today-utc(st.y,st.m,st.d))/DAY);
    if(diff<0){box.textContent='Jadian dimulai dalam '+(-diff)+' hari.';return;}
    const yearly=new Date(nextOccurrence(st,false,today)||today);
    const monthly=nextOccurrence(st,true,today);
    const left=ts=>Math.round((ts-today)/DAY);
    let txt=(diff+1)+' hari bersama ♡';
    if(monthly!==null)txt+='\nBulanan berikutnya: '+left(monthly)+' hari lagi';
    txt+='\nAnniversary tahunan: '+left(yearly.getTime())+' hari lagi';
    box.style.whiteSpace='pre-line';box.textContent=txt;
  },e=>{box.textContent='Gagal memuat tanggal jadian: '+(e.message||e.code);});
}

$('dateForm').onsubmit=async e=>{
  e.preventDefault();
  try{
    if(!userData.partnerUid) throw Error('Hubungkan dengan pasangan dulu.');
    const v=$('startDate').value;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw Error('Pilih tanggal dulu.');
    await db.collection('couples').doc(coupleId()).set({
      startDate:v,updatedBy:user.uid,
      updatedAt:firebase.firestore.FieldValue.serverTimestamp()
    });
    say('Tanggal jadian disimpan.');
  }catch(err){say('Gagal menyimpan tanggal: '+(err.message||err.code));}
};
