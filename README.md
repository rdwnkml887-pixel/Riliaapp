# RILIA v3 — Pairing dengan persetujuan

## Perubahan
- Kode undangan berada di `pairCodes/{code}`; pencarian profil publik tidak diperlukan.
- Pemilik kode menerima permintaan.
- Pemilik akun harus menyetujui sebelum pasangan terhubung.
- `users` tidak mengizinkan list.
- Permintaan pasangan tersimpan di `pairInvites`.

## Instalasi
1. Unggah semua file ke root GitHub Pages, menggantikan file versi sebelumnya.
2. Firebase Console > Firestore Database > Rules: ganti seluruh rules dengan isi `firestore.rules`, lalu Publish.
3. Pastikan Authentication Email/Password aktif.
4. Muat ulang website. Logout lalu login kembali agar dokumen `pairCodes` dibuat untuk akun lama.
5. Untuk mencoba pairing, gunakan akun kedua dengan email berbeda pada browser/perangkat lain.

## Catatan
Ini MVP web. Sebelum penggunaan luas, lakukan pengujian keamanan dan tambahkan rate limiting, verifikasi email, serta proses penghapusan akun/data. Firebase Web config bersifat publik; Rules adalah lapisan kontrol akses.
