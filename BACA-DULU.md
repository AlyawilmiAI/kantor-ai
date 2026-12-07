# Kantor AI Alya

Dashboard berisi 6 karyawan AI yang bisa kamu beri tugas, dan yang bekerja sendiri sesuai jadwal.

| Karyawan | Peran | Tugas |
|---|---|---|
| Raka | Bos | Memeriksa hasil kerja: siap dipakai atau perlu revisi |
| Sari | Manajer | To-do harian, jadwal posting, rencana belajar |
| Dimas | Periset Tren | Ide konten berkebun, makeup, food & travel |
| Nadia | Penulis Script | Script TikTok/Reels: hook, isi, CTA |
| Bayu | Caption & Hashtag | Caption dan hashtag |
| Tari | Asisten Karier | Cover letter, latihan interview, poin CV |

---

## Langkah 1 — Install Node.js (sekali saja)

1. Buka **https://nodejs.org**
2. Download versi **LTS**, lalu install (klik Next sampai selesai).

## Langkah 2 — Ambil API key gratis

1. Buka **https://aistudio.google.com** dan login pakai akun Google.
2. Klik **Get API key**, lalu **Create API key**.
3. Salin key-nya (diawali `AIza...`). Jangan bagikan ke siapa pun.

## Langkah 3 — Jalankan program

- **Windows:** ekstrak zip, lalu klik dua kali `MULAI-WINDOWS.bat`.
- **Mac:** klik kanan `MULAI-MAC.command`, pilih **Open**.

Jendela hitam akan muncul dan browser otomatis membuka **http://localhost:3000**.
Kalau browser tidak terbuka sendiri, ketik alamat itu di Chrome.

## Langkah 4 — Isi pengaturan

1. Klik **Pengaturan** di kanan atas.
2. Pilih **Google Gemini**, lalu tempel API key-mu.
3. Cek bagian "Tentang kamu" dan ubah kalau perlu.
4. Klik **Simpan pengaturan**.

Mau lihat tampilannya dulu tanpa API key? Pilih **Mode demo**.

## Langkah 5 — Coba beri tugas

1. Di kartu **Dimas**, klik **Beri tugas**, pilih salah satu tugas contoh, lalu klik **Kerjakan**.
2. Setelah itu minta **Nadia** menulis script dari ide Dimas. Karyawan bisa membaca hasil kerja rekannya.
3. Klik **Minta Raka cek semua hasil**. Raka akan memberi label *Siap dipakai* atau *Perlu revisi* beserta catatannya.

---

## Jadwal otomatis ("kerja saat kamu tidur")

Jadwal bawaannya seperti ini (bisa diubah di Pengaturan):

- 05:00 Dimas mencari ide konten
- 05:30 Nadia menulis script
- 06:00 Bayu membuat caption
- 06:30 Sari menyusun to-do hari ini
- 21:00 Raka memeriksa semua hasil

Penting: jadwal **hanya berjalan selama jendela hitam terbuka dan laptop menyala** (tidak sleep).
Kalau laptop baru dinyalakan setelah jam jadwal lewat, tugas hari itu tetap dikerjakan sekali.

## Mengubah karyawan

Buka `agents.js` pakai Notepad atau VS Code. Di sana kamu bisa mengganti nama, peran, instruksi, dan tugas contoh tiap karyawan.
Setelah diubah, tutup jendela hitam lalu jalankan lagi.

## Di mana data tersimpan?

- `config.json` berisi pengaturan dan API key. **Jangan dibagikan atau di-upload ke GitHub.**
- `data/kerja.json` berisi semua hasil kerja tim.

## Kalau ada masalah

| Masalah | Solusi |
|---|---|
| "Node.js belum terpasang" | Ulangi Langkah 1, lalu restart laptop |
| "Port 3000 sudah dipakai" | Program sudah jalan di jendela lain, langsung buka localhost:3000 |
| Error kuota atau limit dari Gemini | Tunggu sebentar, atau ganti model ke `gemini-3.5-flash-lite` |
| Error "model not found" | Cek nama model terbaru di aistudio.google.com, lalu ganti di Pengaturan |
| Halaman tidak muncul | Pastikan jendela hitam masih terbuka |

## Ide pengembangan berikutnya

1. Upload ke GitHub sebagai portofolio (file `.gitignore` sudah menyembunyikan API key).
2. Online-kan di Render.com supaya jadwal jalan 24 jam tanpa laptop.
3. Tambahkan fitur Auto-DM Instagram.
4. Tambahkan password di halaman depan.
