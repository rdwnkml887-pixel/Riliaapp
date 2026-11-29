// Service worker sederhana: selalu ambil versi terbaru dari jaringan (tidak menyimpan file lama).
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).catch(()=>new Response('Offline. Sambungkan internet untuk memakai RILIA.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})));});
