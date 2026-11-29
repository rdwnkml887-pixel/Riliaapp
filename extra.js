// Statistik pasangan + Hati Harian (streak & topik harian)
const fmtD=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>fmtD(new Date()), yday=()=>fmtD(new Date(Date.now()-864e5));
const QS=['Apa hal kecil yang paling bikin kamu jatuh cinta ke pasanganmu?','Kalau kita bisa liburan ke mana saja besok, kamu pilih ke mana?','Apa kenangan favoritmu bersama kita sejauh ini?','Hal apa yang ingin kamu lakukan bareng aku bulan ini?','Apa yang bikin kamu merasa paling disayang?','Lagu apa yang mengingatkanmu pada kita?','Makanan apa yang ingin kamu masak atau makan berdua?','Apa mimpi terbesarmu yang ingin kita capai bareng?','Apa yang kamu syukuri dari hubungan kita hari ini?','Kalau kita punya satu hari bebas tanpa gangguan, apa rencanamu?'];
const topicNow=()=>{const n=new Date();return QS[Math.floor(new Date(n.getFullYear(),n.getMonth(),n.getDate())/864e5)%QS.length];};
let st={},nPhotos=0,nEv=0,ans={};

function renderStats(){
  const s=$('stats');s.innerHTML='';
  const g=mk('div');g.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0';
  [[lastDays===null?'-':lastDays,'Bersama selama'],[nEv,'Kisah cinta kalian'],[petData?1:0,'Pet'],
   [st.missions||0,'Misi'],[nPhotos,'Kenangan'],[st.streak||0,'Streak cinta']].forEach(([v,l])=>{
    const c=mk('div');c.style.cssText='background:#fff;border:2px solid #f7b6d2;border-radius:16px;padding:12px 4px;text-align:center';
    const b=mk('b',v);b.style.fontSize='22px';const t=mk('div',l);t.style.fontSize='11px';c.append(b,t);g.append(c);});
  const k=mk('button','💗 Hati Harian');k.className='primary';k.type='button';k.onclick=()=>go('har');
  s.append(g,k);
}

function renderHar(){
  const w=$('har');w.innerHTML='';
  const tapped=st.day===today()?(st.tapped||[]):[],mine=tapped.includes(user.uid);
  const c1=mk('div');c1.style.cssText='background:#fff;border:2px solid #f7b6d2;border-radius:20px;padding:16px;text-align:center;margin-bottom:14px';
  const e=mk('div','🔥 '+(st.streak||0)+' hari');e.style.fontSize='30px';
  c1.append(mk('b','Love Streak kalian'),e,mk('div','Tekan hati setiap hari, berdua, supaya streak terus naik.'));
  const hb=mk('button',mine?(tapped.length>=2?'💗 Kalian berdua sudah ♡':'💗 Terkirim, menunggu pasangan'):'💗 Kirim hati hari ini');
  hb.className='primary';hb.disabled=mine;hb.onclick=tapHeart;c1.append(hb);
  const c2=mk('div');c2.style.cssText='background:#fff;border:2px solid #d9d0fb;border-radius:20px;padding:16px';
  c2.append(mk('b','💭 Topik hari ini'),mk('p',topicNow()));
  const mineA=ans[user.uid],other=Object.keys(ans).find(k=>k!==user.uid);
  if(mineA===undefined){
    const i=document.createElement('input');i.placeholder='Jawabanmu...';i.maxLength=300;
    const b=mk('button','Kirim jawaban');b.className='primary';
    b.onclick=async()=>{const v=i.value.trim();if(!v)return;
      try{await sub('har').doc('a_'+today()).set({[user.uid]:v},{merge:true});}catch(x){say('Gagal kirim jawaban: '+(x.message||x.code));}};
    c2.append(i,b);
  }else{
    c2.append(mk('div','Jawabanmu: '+mineA));
    c2.append(mk('div',other?'Pasangan: '+ans[other]:'Pasangan belum menjawab.'));
  }
  w.append(mk('h2','Hati Harian'),c1,c2);
}

async function tapHeart(){
  const ref=sub('har').doc('state');
  try{await db.runTransaction(async tx=>{
    const s=await tx.get(ref);
    const d=s.exists?s.data():{streak:0,missions:0,lastFull:'',day:'',tapped:[]};
    if(d.day!==today()){d.day=today();d.tapped=[];}
    if(!d.tapped.includes(user.uid))d.tapped.push(user.uid);
    if(d.tapped.length>=2&&d.lastFull!==today()){d.streak=d.lastFull===yday()?(d.streak||0)+1:1;d.lastFull=today();d.missions=(d.missions||0)+1;}
    tx.set(ref,d);});}
  catch(e){say('Gagal kirim hati: '+(e.message||e.code));}
}

function initStats(){
  const bad=e=>say('Gagal memuat statistik: '+(e.message||e.code));
  sp.unsub.push(sub('har').doc('state').onSnapshot(s=>{st=s.exists?s.data():{};renderStats();renderHar();},bad));
  sp.unsub.push(sub('har').doc('a_'+today()).onSnapshot(s=>{ans=s.exists?s.data():{};renderHar();},bad));
  sp.unsub.push(sub('photos').onSnapshot(s=>{nPhotos=s.size;renderStats();},bad));
  sp.unsub.push(sub('events').onSnapshot(s=>{nEv=s.size;renderStats();},bad));
  renderStats();renderHar();
}

const _s3=startSpace;
startSpace=function(){_s3();if(user&&userData&&userData.partnerUid)initStats();};
