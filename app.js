const toast = document.getElementById('toast');
function showToast(message){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2400)}
const dateInput=document.getElementById('startDate');
const saved=localStorage.getItem('r ilia-start-date');
function updateDays(date){
 if(!date)return;
 const start=new Date(date+'T00:00:00');
 const today=new Date();today.setHours(0,0,0,0);
 const diff=Math.floor((today-start)/86400000);
 if(Number.isFinite(diff)&&diff>=0){
  document.getElementById('days').textContent=diff+1;
  document.getElementById('anniversaryLabel').textContent='Dimulai sejak '+start.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 }
}
const storedDate=localStorage.getItem('r ilia-start-date');
if(storedDate){dateInput.value=storedDate;updateDays(storedDate)}
document.getElementById('saveDate').addEventListener('click',()=>{
 const value=dateInput.value;
 if(!value){showToast('Pilih tanggal jadian terlebih dahulu.');return}
 localStorage.setItem('r ilia-start-date',value);updateDays(value);showToast('Tanggal jadian tersimpan di perangkat ini.');
});
document.querySelectorAll('[data-feature]').forEach(button=>{
 button.addEventListener('click',()=>showToast(button.dataset.feature+' akan diaktifkan pada tahap berikutnya.'));
});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
