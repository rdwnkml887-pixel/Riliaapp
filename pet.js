// Couple Pet: peliharaan bersama, dirawat berdua
let petData=null,petTimer=null;
const petRef=()=>sub('pet').doc('main');
const HOUR=36e5;
const hungerOf=p=>Math.max(0,Math.round(100-(Date.now()-p.lastFed)/HOUR*4));
const happyOf=p=>Math.max(0,Math.round(100-(Date.now()-p.lastPlayed)/HOUR*3));
const petFace=lv=>['🐣','🐥','🐱','🦊'][Math.min(lv,4)-1];

function bar(label,v){const w=mk('div');w.style.margin='6px 0';
  const p=document.createElement('progress');p.max=100;p.value=v;p.style.width='100%';
  w.append(mk('div',label+': '+v+'%'),p);return w;}

function renderPet(){
  const b=$('petBox'),a=$('petActs');b.innerHTML='';a.innerHTML='';
  const p=petData;
  if(!p){
    b.append(mk('div','Belum ada peliharaan. Adopsi satu berdua ♡'));
    const i=document.createElement('input');i.id='petName';i.placeholder='Nama peliharaan';i.maxLength=20;
    const k=mk('button','Adopsi');k.className='primary';
    k.onclick=async()=>{const n=i.value.trim();if(!n)return say('Beri nama dulu.');
      try{await petRef().set({name:n,xp:0,lastFed:Date.now(),lastPlayed:Date.now(),by:user.uid});}
      catch(e){say('Gagal adopsi: '+(e.message||e.code));}};
    a.append(i,k);return;
  }
  const hu=hungerOf(p),ha=happyOf(p),lv=Math.floor(p.xp/50)+1,low=Math.min(hu,ha);
  const face=mk('div',low<25?'😢':petFace(lv));face.style.fontSize='64px';
  b.append(face,mk('div',p.name+' · Level '+lv+' ('+(p.xp%50)+'/50 XP)'),
    mk('div',low<25?'Dia butuh perhatian!':low<60?'Lumayan, tapi mulai butuh kamu.':'Dia senang ♡'),
    bar('Kenyang',hu),bar('Bahagia',ha));
  const act=(label,test,field,msg)=>{const k=mk('button',label);k.className='primary';
    k.onclick=async()=>{if(test()>=90)return say(msg);
      try{await petRef().update({[field]:Date.now(),xp:firebase.firestore.FieldValue.increment(5)});}
      catch(e){say('Gagal: '+(e.message||e.code));}};a.append(k);};
  act('🍖 Beri makan',()=>hu,'lastFed',p.name+' masih kenyang ♡');
  act('🎾 Ajak main',()=>ha,'lastPlayed',p.name+' sudah puas main ♡');
}

function startPet(){
  sp.unsub.push(petRef().onSnapshot(s=>{petData=s.exists?s.data():null;renderPet();},
    e=>say('Gagal memuat peliharaan: '+(e.message||e.code))));
  petTimer=setInterval(()=>{if(petData)renderPet();},60000);
  sp.unsub.push(()=>{clearInterval(petTimer);petTimer=null;petData=null;});
}

// sambungkan ke siklus hidup ruang pasangan
const _startSpace=startSpace;
startSpace=function(){_startSpace();if(user&&userData&&userData.partnerUid)startPet();};
