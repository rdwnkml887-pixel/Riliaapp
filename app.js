const $=id=>document.getElementById(id);
let mode='login', currentUser=null, myInviteCode=null;
const notice=(msg)=>{$('notice').textContent=msg};
function setMode(next){mode=next;$('loginTab').classList.toggle('selected',mode==='login');$('registerTab').classList.toggle('selected',mode==='register');$('displayName').parentElement.style.display=mode==='register'?'block':'none';$('authSubmit').textContent=mode==='login'?'Masuk':'Buat akun';$('password').autocomplete=mode==='login'?'current-password':'new-password'}
$('loginTab').onclick=()=>setMode('login');$('registerTab').onclick=()=>setMode('register');setMode('login');
function makeCode(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let out='';for(let i=0;i<8;i++)out+=chars[Math.floor(Math.random()*chars.length)];return out}
async function ensureUserDoc(user,name=''){
 const ref=db.collection('users').doc(user.uid), snap=await ref.get();
 if(!snap.exists){
  const code=makeCode(), displayName=name||user.email?.split('@')[0]||'Pengguna RILIA';
  await ref.set({uid:user.uid,email:user.email||'',displayName,inviteCode:code,partnerUid:null,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
  await db.collection('pairCodes').doc(code).set({ownerUid:user.uid,ownerName:displayName,partnerUid:null,partnerName:null,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
 }
 const fresh=await ref.get();return fresh.data();
}
$('authForm').addEventListener('submit',async e=>{e.preventDefault();$('authSubmit').disabled=true;try{
 const email=$('email').value.trim(),password=$('password').value;
 if(mode==='register'){const name=$('displayName').value.trim();if(!name)throw Error('Isi nama panggilan terlebih dahulu.');const cred=await auth.createUserWithEmailAndPassword(email,password);await ensureUserDoc(cred.user,name);notice('Akun RILIA berhasil dibuat.');}
 else{await auth.signInWithEmailAndPassword(email,password);notice('Berhasil masuk ke RILIA.');}
 }catch(err){notice(err.message||'Terjadi kesalahan.')}finally{$('authSubmit').disabled=false}});
$('logout').onclick=()=>auth.signOut();
auth.onAuthStateChanged(async user=>{currentUser=user;$('authPanel').classList.toggle('hidden',!!user);$('userPanel').classList.toggle('hidden',!user);if(!user){notice('Masuk atau daftar untuk menggunakan akun RILIA.');return}
 try{const data=await ensureUserDoc(user);myInviteCode=data.inviteCode;$('hello').textContent='Halo, '+(data.displayName||'');$('myCode').textContent=data.inviteCode||'—';await refreshPair(data)}catch(err){notice('Gagal memuat profil: '+err.message)}});
async function refreshPair(data){
 const pair=await db.collection('pairCodes').doc(data.inviteCode).get();
 const partnerUid=pair.exists?pair.data().partnerUid:null;
 if(partnerUid){$('pairStatus').textContent='Terhubung dengan '+(pair.data().partnerName||'pasangan')+'.';}
 else{$('pairStatus').textContent='Belum terhubung dengan pasangan.';}
}
$('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(myInviteCode);notice('Kode undangan disalin.')}catch(e){notice('Kode kamu: '+myInviteCode)}};
$('joinForm').addEventListener('submit',async e=>{e.preventDefault();const code=$('joinCode').value.trim().toUpperCase();if(!code){notice('Masukkan kode pasangan.');return}if(code===myInviteCode){notice('Kamu tidak bisa memasukkan kode milik sendiri.');return}
 try{const pairRef=db.collection('pairCodes').doc(code), mine=db.collection('users').doc(currentUser.uid);
 await db.runTransaction(async tx=>{const a=await tx.get(mine),b=await tx.get(pairRef);if(!a.exists||!b.exists)throw Error('Kode tidak ditemukan. Periksa kembali kode pasangan.');if(b.data().ownerUid===currentUser.uid)throw Error('Kamu tidak bisa memasukkan kode milik sendiri.');if(a.data().partnerUid||b.data().partnerUid)throw Error('Salah satu akun sudah terhubung dengan pasangan lain.');tx.update(pairRef,{partnerUid:currentUser.uid,partnerName:a.data().displayName});tx.update(mine,{partnerUid:b.data().ownerUid});});
 $('joinCode').value='';notice('Berhasil menghubungkan akun pasangan!');const fresh=await mine.get();await refreshPair(fresh.data());
 }catch(err){notice(err.message||'Gagal menghubungkan pasangan.')}});
