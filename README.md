# 🏢 Kantor AI — Tim AI Agent Pribadi

Dashboard berisi tim **7 AI agent** yang masing-masing punya peran sendiri. Mereka bekerja sesuai jadwal otomatis, saling membaca hasil kerja rekannya, lalu diperiksa oleh agent "Bos" sebelum dipakai.

Dibuat oleh **Alya Wilmi Akbar** sebagai proyek portofolio **AI Automation**.

> *English summary:* A self-hosted "AI office" dashboard: 7 role-based AI agents (manager, trend researcher, script writer, caption writer, career assistant, app marketer, and a reviewer "boss") that run on a daily schedule, share context with each other, and have their output reviewed before use. Built with Node.js (zero dependencies) and the Gemini API.

---

## ✨ Fitur

- **7 karyawan AI dengan peran berbeda**, masing-masing punya instruksi dan contoh tugas sendiri.
- **Kerja tim:** setiap agent membaca hasil kerja terbaru rekannya. Contohnya, Nadia menulis script dari ide Dimas, lalu Bayu membuat caption dari script Nadia.
- **Quality control otomatis:** agent Bos (Raka) menilai setiap hasil sebagai *Siap dipakai* atau *Perlu revisi*, lengkap dengan catatan, dan hasil yang perlu revisi bisa dikirim balik untuk diperbaiki.
- **Jadwal otomatis harian:** tim bekerja sendiri di pagi hari tanpa perlu diperintah.
- **Tahan gangguan:** kalau server AI sedang sibuk, program mencoba ulang otomatis lalu pindah ke model cadangan.
- **Bisa pakai Gemini atau Claude**, dan tersedia mode demo tanpa API key.
- **Tanpa instalasi library:** cukup Node.js, tanpa `npm install`.

## 👥 Tim

| Agent | Peran | Tugas |
|---|---|---|
| Raka | Bos | Memeriksa kualitas hasil kerja tim |
| Sari | Manajer | To-do harian dan jadwal posting |
| Dimas | Periset Tren | Ide konten berkebun, makeup, food & travel |
| Nadia | Penulis Script | Script TikTok/Reels (hook, isi, CTA) |
| Bayu | Caption & Hashtag | Caption dan hashtag |
| Tari | Asisten Karier | Cover letter, latihan interview, poin CV |
| Yuki | Tim EjaBahasaJepang | Konten dan promosi aplikasi belajar bahasa Jepang |

## ⚙️ Alur kerja

```
05:00 Dimas  → cari ide konten
05:30 Nadia  → tulis script dari ide Dimas
06:00 Bayu   → buat caption dari script Nadia
06:30 Sari   → susun to-do hari ini
21:00 Raka   → periksa semua hasil (siap / revisi)
```

## 🛠️ Teknologi

- **Backend:** Node.js (modul bawaan `http`, `fs`, `fetch`), tanpa dependensi
- **Frontend:** HTML, CSS, dan JavaScript murni
- **AI:** Google Gemini API (bisa diganti ke Claude API)
- **Penyimpanan:** file JSON lokal
- **Penjadwal:** scheduler internal yang bisa mengejar tugas yang terlewat

## 🚀 Cara menjalankan

1. Install [Node.js](https://nodejs.org) versi LTS.
2. Download repository ini, lalu jalankan `node server.js`. Di Windows bisa juga klik dua kali `MULAI-WINDOWS.bat`.
3. Buka `http://localhost:3000`, klik **Pengaturan**, lalu isi API key Gemini (gratis dari [Google AI Studio](https://aistudio.google.com)).

Panduan lengkap ada di [BACA-DULU.md](BACA-DULU.md).

## 🗺️ Rencana pengembangan

- [ ] Deploy online (Render) supaya berjalan 24 jam
- [ ] Fitur Auto-DM Instagram (balas komentar dengan kata kunci lewat DM)
- [ ] Login dengan password
- [ ] Integrasi WhatsApp

---

📫 **Kontak:** [LinkedIn — Alya Wilmi Akbar](https://www.linkedin.com/in/alyawilmi)
