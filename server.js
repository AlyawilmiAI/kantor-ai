// =============================================================
//  KANTOR AI ALYA - server
//  Jalankan dengan:  node server.js
//  Lalu buka:        http://localhost:3000
//  Tidak perlu "npm install". Cukup Node.js versi 18 ke atas.
// =============================================================

// Zona waktu jadwal: WIB (penting saat dijalankan di server luar negeri seperti Render)
process.env.TZ = process.env.TZ || 'Asia/Jakarta';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { TIM, instruksiLengkap } = require('./agents');

const PORT = Number(process.env.PORT) || 3000;
// Di laptop: hanya bisa dibuka dari laptop itu sendiri. Di Render: terbuka ke internet (dilindungi password).
const HOST = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
const PASSWORD = process.env.KANTOR_PASSWORD || '';
const TOKEN = PASSWORD ? crypto.createHmac('sha256', PASSWORD).update('kantor-ai-sesi').digest('hex') : '';
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const FILE_KERJA = path.join(DATA_DIR, 'kerja.json');
const FILE_CONFIG = path.join(ROOT, 'config.json');
const MAX_HASIL = 500;

const CONFIG_AWAL = {
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-flash-latest',
  modelCadangan: 'gemini-3.5-flash-lite',
  profil: [
    'Nama: Alya Wilmi Akbar, tinggal di Serang, Banten.',
    'Lulusan S1 Teknik Informatika, pengalaman IT support dan admin operasional.',
    'Kreator konten: TikTok makeup (@ayylashopp03), TikTok food & travel (@halowill03), Facebook berkebun dengan suasana pedesaan.',
    'Freelance: affiliate, jual produk digital, clipper, edit video.',
    'Sedang mencari kerja tetap dan belajar AI automation.',
  ].join('\n'),
  jadwal: [
    { id: 'j1', agen: 'dimas', jam: '05:00', aktif: true, tugas: 'Beri 5 ide konten untuk hari ini: 2 berkebun (Facebook), 2 makeup (TikTok), 1 food & travel.' },
    { id: 'j2', agen: 'nadia', jam: '05:30', aktif: true, tugas: 'Tulis 2 script TikTok dari ide terbaru Dimas.' },
    { id: 'j3', agen: 'bayu', jam: '06:00', aktif: true, tugas: 'Buat caption dan hashtag untuk script terbaru Nadia.' },
    { id: 'j4', agen: 'sari', jam: '06:30', aktif: true, tugas: 'Susun to-do hari ini untuk Alya (maksimal 7 poin, urut prioritas), termasuk konten yang sudah disiapkan tim pagi ini.' },
    { id: 'j5', agen: 'raka', jam: '21:00', aktif: true, tugas: 'Cek semua hasil kerja yang belum diperiksa' },
  ],
  jadwalTerakhir: {},
};

// ---------- penyimpanan ----------
function bacaJSON(file, cadangan) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return cadangan; }
}
function tulisJSON(file, isi) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(isi, null, 2));
  fs.renameSync(tmp, file);
}
let config = { ...CONFIG_AWAL, ...bacaJSON(FILE_CONFIG, {}) };
let kerja = bacaJSON(FILE_KERJA, []);
if (!fs.existsSync(FILE_CONFIG)) tulisJSON(FILE_CONFIG, config);
// API key dari pengaturan Render (Environment) selalu diutamakan
if (process.env.GEMINI_API_KEY) { config.apiKey = process.env.GEMINI_API_KEY; config.provider = 'gemini'; }
const simpanConfig = () => tulisJSON(FILE_CONFIG, config);
const simpanKerja = () => { kerja = kerja.slice(0, MAX_HASIL); tulisJSON(FILE_KERJA, kerja); };

// ---------- otak AI ----------
async function tanyaAI(sistem, pesan) {
  if (config.provider === 'demo') {
    await new Promise(r => setTimeout(r, 600));
    if (pesan.includes('JSON array')) {
      const n = (pesan.match(/### Nomor/g) || []).length;
      return JSON.stringify(Array.from({ length: n }, (_, i) => ({ nomor: i + 1, status: i % 2 ? 'revisi' : 'siap', catatan: i % 2 ? 'Contoh catatan: hook kurang kuat.' : 'Contoh catatan: sudah rapi.' })));
    }
    return `## Hasil contoh (mode demo)\n\nIni jawaban contoh untuk tugas:\n"${(pesan.split('\n')[1] || '').slice(0, 120)}"\n\n- Poin pertama\n- Poin kedua\n- **Poin penting** ketiga\n\nIsi API key di Pengaturan supaya tim bekerja sungguhan.`;
  }
  if (!config.apiKey) throw new Error('API key belum diisi. Buka Pengaturan.');

  if (config.provider === 'claude') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: config.model || 'claude-haiku-5-5', max_tokens: 4000, system: sistem, messages: [{ role: 'user', content: pesan }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || `Claude API error ${r.status}`);
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  }

  // default: Gemini (Google AI Studio)
  // Kalau server Google sedang penuh, coba ulang 2x, lalu pakai model cadangan.
  const daftarModel = [config.model || 'gemini-flash-latest', config.modelCadangan || 'gemini-3.5-flash-lite'];
  let errTerakhir;
  for (const m of [...new Set(daftarModel)]) {
    for (const jeda of [0, 4000, 10000]) {
      if (jeda) await new Promise(r => setTimeout(r, jeda));
      try { return await panggilGemini(m, sistem, pesan); }
      catch (e) {
        errTerakhir = e;
        if (!e.sementara) throw e;
        console.log(`[AI] ${m} sedang penuh, mencoba lagi...`);
      }
    }
  }
  throw new Error('Server Gemini sedang sangat sibuk. Coba lagi beberapa menit lagi. (' + errTerakhir.message + ')');
}

async function panggilGemini(modelNama, sistem, pesan) {
  const model = encodeURIComponent(modelNama);
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': config.apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistem }] },
      contents: [{ role: 'user', parts: [{ text: pesan }] }],
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error?.message || `Gemini API error ${r.status}`);
    e.sementara = [429, 500, 502, 503, 504].includes(r.status) || /demand|overload|unavailable/i.test(e.message);
    throw e;
  }
  const parts = j.candidates?.[0]?.content?.parts || [];
  const teks = parts.filter(p => !p.thought && p.text).map(p => p.text).join('').trim();
  if (!teks) throw new Error('AI tidak mengembalikan jawaban. Coba lagi.');
  return teks;
}

// Catatan tim: hasil terbaru karyawan lain, supaya mereka bisa saling menyambung.
function catatanTim(kecualiId) {
  const terbaru = kerja.filter(k => k.agen !== kecualiId).slice(0, 4);
  if (!terbaru.length) return '';
  return '\n\n---\nCatatan tim (hasil kerja terbaru rekanmu, pakai kalau relevan):\n' +
    terbaru.map(k => `[${namaAgen(k.agen)} - ${k.tugas.slice(0, 80)}]\n${k.hasil.slice(0, 900)}`).join('\n\n');
}
const namaAgen = id => TIM.find(a => a.id === id)?.nama || id;

const sedangKerja = new Set();

async function jalankanTugas(agenId, tugas, sumber = 'manual') {
  const agen = TIM.find(a => a.id === agenId);
  if (!agen) throw new Error('Karyawan tidak ditemukan');
  if (agen.id === 'raka') return periksaSemua(sumber);
  sedangKerja.add(agenId);
  try {
    const hasil = await tanyaAI(instruksiLengkap(agen, config.profil), `Tugas dari Alya:\n${tugas}${catatanTim(agenId)}`);
    const item = { id: crypto.randomUUID(), agen: agenId, tugas, hasil, status: 'draf', catatan: '', sumber, waktu: Date.now() };
    kerja.unshift(item);
    simpanKerja();
    return item;
  } finally { sedangKerja.delete(agenId); }
}

// Raka memeriksa semua hasil berstatus draf
async function periksaSemua(sumber = 'manual') {
  const draf = kerja.filter(k => k.status === 'draf' && k.agen !== 'raka').slice(0, 10);
  const bos = TIM.find(a => a.id === 'raka');
  if (!draf.length) return { pesan: 'Tidak ada hasil baru yang perlu diperiksa.' };
  sedangKerja.add('raka');
  try {
    const daftar = draf.map((k, i) => `### Nomor ${i + 1} | ${namaAgen(k.agen)}\nTugas: ${k.tugas}\nHasil:\n${k.hasil.slice(0, 1800)}`).join('\n\n');
    const jawab = await tanyaAI(instruksiLengkap(bos, config.profil),
      `Periksa ${draf.length} hasil kerja berikut. Balas HANYA dengan JSON array, tanpa teks lain, format:\n` +
      `[{"nomor":1,"status":"siap" atau "revisi","catatan":"1-2 kalimat alasan atau saran perbaikan"}]\n\n${daftar}`);
    const cocok = jawab.match(/\[[\s\S]*\]/);
    let nilai = [];
    try { nilai = JSON.parse(cocok ? cocok[0] : jawab); } catch { throw new Error('Raka gagal membuat penilaian. Coba lagi.'); }
    let siap = 0, revisi = 0;
    for (const n of nilai) {
      const k = draf[Number(n.nomor) - 1];
      if (!k) continue;
      k.status = n.status === 'siap' ? 'siap' : 'revisi';
      k.catatan = String(n.catatan || '').slice(0, 400);
      k.status === 'siap' ? siap++ : revisi++;
    }
    const ringkas = `Raka memeriksa ${draf.length} hasil: ${siap} siap dipakai, ${revisi} perlu revisi.`;
    kerja.unshift({ id: crypto.randomUUID(), agen: 'raka', tugas: 'Cek semua hasil kerja', hasil: ringkas + '\n\n' +
      draf.map(k => `- **${namaAgen(k.agen)}** (${k.status}): ${k.catatan}`).join('\n'), status: 'selesai', catatan: '', sumber, waktu: Date.now() });
    simpanKerja();
    return { pesan: ringkas };
  } finally { sedangKerja.delete('raka'); }
}

// ---------- jadwal otomatis ----------
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const jamSekarang = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
let jadwalBerjalan = false;

async function cekJadwal() {
  if (jadwalBerjalan || (!config.apiKey && config.provider !== 'demo')) return;
  jadwalBerjalan = true;
  try {
    const urut = [...config.jadwal].sort((a, b) => a.jam.localeCompare(b.jam));
    for (const j of urut) {
      if (!j.aktif || config.jadwalTerakhir[j.id] === hariIni() || jamSekarang() < j.jam) continue;
      // Jadwal baru yang jamnya sudah lewat hari ini: mulai besok, jangan langsung jalan.
      if (!(j.id in config.jadwalTerakhir)) { config.jadwalTerakhir[j.id] = hariIni(); simpanConfig(); continue; }
      console.log(`[jadwal ${jamSekarang()}] ${namaAgen(j.agen)} mulai: ${j.tugas}`);
      try { await jalankanTugas(j.agen, j.tugas, 'jadwal'); }
      catch (e) { console.log(`[jadwal] gagal: ${e.message}`); }
      config.jadwalTerakhir[j.id] = hariIni();
      simpanConfig();
    }
  } finally { jadwalBerjalan = false; }
}
setInterval(cekJadwal, 60 * 1000);
setTimeout(cekJadwal, 5000);

// ---------- web server ----------
const TIPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

function kirim(res, kode, isi) {
  res.writeHead(kode, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(isi));
}
function bacaBody(req) {
  return new Promise((ok, gagal) => {
    let b = '';
    req.on('data', c => { b += c; if (b.length > 1e6) req.destroy(); });
    req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch { gagal(new Error('Data tidak valid')); } });
  });
}
function configAman() {
  const { apiKey, ...lain } = config;
  return { ...lain, adaKey: !!apiKey, keyAkhir: apiKey ? apiKey.slice(-4) : '' };
}

// ---------- password ----------
function sudahLogin(req) {
  if (!PASSWORD) return true;
  const c = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('sesi='));
  const t = c ? c.slice(5) : '';
  return t.length === TOKEN.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(TOKEN));
}
const BEBAS = new Set(['/login.html', '/api/login', '/sehat']);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (p === '/sehat') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (p === '/api/login' && req.method === 'POST') {
      const { password } = await bacaBody(req);
      if (!PASSWORD || String(password) !== PASSWORD) { await new Promise(r => setTimeout(r, 1200)); return kirim(res, 401, { error: 'Password salah.' }); }
      const aman = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      res.writeHead(200, { 'content-type': 'application/json', 'set-cookie': `sesi=${TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${aman}` });
      return res.end('{"ok":true}');
    }
    if (!BEBAS.has(p) && !sudahLogin(req)) {
      if (p.startsWith('/api/')) return kirim(res, 401, { error: 'Silakan login dulu.' });
      res.writeHead(302, { location: '/login.html' }); return res.end();
    }
    if (p === '/api/status' && req.method === 'GET') {
      return kirim(res, 200, { tim: TIM.map(({ instruksi, ...a }) => a), kerja, config: configAman(), sibuk: [...sedangKerja], hariIni: hariIni() });
    }
    if (p === '/api/tugas' && req.method === 'POST') {
      const { agen, tugas } = await bacaBody(req);
      if (!tugas || !String(tugas).trim()) return kirim(res, 400, { error: 'Tugas masih kosong.' });
      const hasil = await jalankanTugas(String(agen), String(tugas).slice(0, 8000));
      return kirim(res, 200, hasil);
    }
    const m = p.match(/^\/api\/kerja\/([\w-]+)$/);
    if (m && req.method === 'PATCH') {
      const k = kerja.find(x => x.id === m[1]);
      if (!k) return kirim(res, 404, { error: 'Tidak ditemukan' });
      const body = await bacaBody(req);
      if (['draf', 'siap', 'revisi', 'selesai'].includes(body.status)) k.status = body.status;
      simpanKerja();
      return kirim(res, 200, k);
    }
    if (m && req.method === 'DELETE') {
      kerja = kerja.filter(x => x.id !== m[1]);
      simpanKerja();
      return kirim(res, 200, { ok: true });
    }
    if (p === '/api/pengaturan' && req.method === 'POST') {
      const b = await bacaBody(req);
      if (['gemini', 'claude', 'demo'].includes(b.provider)) config.provider = b.provider;
      if (typeof b.apiKey === 'string' && b.apiKey.trim()) config.apiKey = b.apiKey.trim();
      if (typeof b.model === 'string' && b.model.trim()) config.model = b.model.trim();
      if (typeof b.profil === 'string') config.profil = b.profil.slice(0, 4000);
      if (Array.isArray(b.jadwal)) {
        config.jadwal = b.jadwal.filter(j => TIM.some(a => a.id === j.agen) && /^\d{2}:\d{2}$/.test(j.jam) && j.tugas)
          .map(j => ({ id: String(j.id || crypto.randomUUID()), agen: j.agen, jam: j.jam, aktif: !!j.aktif, tugas: String(j.tugas).slice(0, 1000) }));
      }
      simpanConfig();
      return kirim(res, 200, configAman());
    }
    if (p.startsWith('/api/')) return kirim(res, 404, { error: 'Tidak ditemukan' });

    // file statis
    const file = path.join(ROOT, 'public', p === '/' ? 'index.html' : path.normalize(p).replace(/^([/\\])+/, ''));
    if (!file.startsWith(path.join(ROOT, 'public'))) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, isi) => {
      if (err) { res.writeHead(404); return res.end('Tidak ditemukan'); }
      res.writeHead(200, { 'content-type': TIPE[path.extname(file)] || 'application/octet-stream' });
      res.end(isi);
    });
  } catch (e) {
    console.log('Error:', e.message);
    kirim(res, 500, { error: e.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log('\n  ✅ Kantor AI Alya sudah jalan!');
  console.log(`  👉 Buka di browser: http://localhost:${PORT}`);
  console.log(`  Zona waktu: ${process.env.TZ} · Password: ${PASSWORD ? 'aktif' : 'tidak dipakai'}`);
  console.log('  Biarkan jendela ini terbuka supaya jadwal otomatis tetap berjalan.');
  console.log('  Untuk berhenti: tekan Ctrl + C\n');
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.log(`\n  Port ${PORT} sudah dipakai. Mungkin Kantor AI sudah jalan di jendela lain.\n`);
  else console.log(e);
  process.exit(1);
});
