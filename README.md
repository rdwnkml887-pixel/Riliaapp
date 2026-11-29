# RILIA v2 — Akun dan Pairing

## Isi
- Registrasi email/password Firebase Authentication
- Login/logout
- Profil pengguna di Cloud Firestore
- Kode undangan 8 karakter
- Pairing dua akun menggunakan transaksi Firestore

## Sebelum dipakai
1. Isi `firebase-config.js` dengan konfigurasi Web App RILIA dari Firebase Console.
2. Publikasikan file di root repository GitHub Pages.
3. Terapkan isi `firestore.rules` melalui Firebase Console > Firestore Database > Rules > Publish.
4. Pastikan Authentication > Sign-in method > Email/Password aktif.

## Catatan keamanan dan batasan
Ini adalah MVP awal. Kode pairing dicari melalui query Firestore; untuk produksi, sebaiknya pairing dipindahkan ke backend tepercaya (misalnya Cloud Functions) dengan pembatasan percobaan, kode sekali pakai, dan verifikasi dua pihak. Jangan gunakan data sensitif sungguhan sebelum audit keamanan.
