{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let S = { tim: [], kerja: [], config: {}, sibuk: [] };
let fAgen = 'semua', fStatus = 'semua', agenAktif = null, jadwalEdit = [];
const STATUS = { draf: 'Belum dicek', siap: 'Siap dipakai', revisi: 'Perlu revisi', selesai: 'Selesai' };

async function api(url, opt = {}) {
  const r = await fetch(url, { headers: { 'content-type': 'application/json' }, ...opt, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (r.status === 401) { location.href = '/login.html'; throw new Error('Silakan login dulu.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan');
  return j;
}
async function muat() {
  try { S = await api('/api/status'); render(); }
  catch { $('#ringkas').textContent = 'Program di laptop tidak terhubung. Pastikan jendela server masih terbuka.'; }
}

// markdown sederhana -> HTML (teks sudah di-escape dulu)
function md(t) {
  const baris = esc(t).split('\n'); let html = '', list = false;
  for (let b of baris) {
    b = b.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>')
      .replace(/(^|[^_\w])_(?!\s)([^_\n]+?)_(?!\w)/g, '$1<i>$2</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    if (/^\s*(---|\*\*\*)\s*$/.test(b)) { if (list) { html += '</ul>'; list = false; } html += '<hr>'; continue; }
    const li = b.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/), h = b.match(/^#{1,4}\s+(.*)/);
    if (li) { if (!list) { html += '<ul>'; list = true; } html += `<li>${li[1]}</li>`; continue; }
    if (list) { html += '</ul>'; list = false; }
    if (h) html += `<h3>${h[1]}</h3>`; else if (b.trim()) html += `<p>${b}</p>`;
  }
  return html + (list ? '</ul>' : '');
}
const waktu = ms => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'baru saja'; if (m < 60) return `${m} menit lalu`;
  const j = Math.round(m / 60); if (j < 24) return `${j} jam lalu`;
  return `${Math.round(j / 24)} hari lalu`;
};
const agen = id => S.tim.find(a => a.id === id) || { nama: id, warna: '#555', peran: '' };

function render() {
  const now = new Date(), jam = now.getHours();
  $('#tgl').textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#sapa').textContent = `Selamat ${jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18 ? 'sore' : 'malam'}, Alya`;
  const minggu = S.kerja.filter(k => Date.now() - k.waktu < 7 * 864e5).length;
  const draf = S.kerja.filter(k => k.status === 'draf').length;
  $('#nMinggu').textContent = minggu; $('#nDraf').textContent = draf;
  $('#nSiap').textContent = S.kerja.filter(k => k.status === 'siap').length;
  const aktifJ = (S.config.jadwal || []).filter(j => j.aktif).length;
  $('#ringkas').textContent = S.sibuk.length
    ? `${S.sibuk.map(id => agen(id).nama).join(', ')} sedang bekerja…`
    : `${aktifJ} jadwal otomatis aktif. ${draf ? draf + ' hasil menunggu dicek Raka.' : 'Semua hasil sudah dicek.'}`;
  $('#setup').classList.toggle('on', !S.config.adaKey && S.config.provider !== 'demo');

  $('#team').innerHTML = S.tim.map(a => {
    const milik = S.kerja.filter(k => k.agen === a.id);
    const akhir = milik[0]?.waktu;
    const st = S.sibuk.includes(a.id) ? 'busy' : akhir && Date.now() - akhir < 3 * 864e5 ? 'on' : '';
    const jd = (S.config.jadwal || []).filter(j => j.agen === a.id && j.aktif).map(j => j.jam).join(', ');
    return `<article class="agent">
      <div class="aTop"><div class="av" style="background:${esc(a.warna)}">${esc(a.nama[0])}<i class="${st}"></i></div>
        <div><h3>${esc(a.nama)}</h3><small>${esc(a.peran)}</small></div></div>
      <p>${esc(a.deskripsi)}</p>
      <div class="stats"><div><b>${milik.length}</b><span>hasil</span></div>
        <div><b>${milik.filter(k => k.status === 'siap' || k.status === 'selesai').length}</b><span>beres</span></div>
        <div><b>${milik.filter(k => Date.now() - k.waktu < 7 * 864e5).length}</b><span>7 hari</span></div></div>
      <div class="meta">${akhir ? 'Terakhir kerja ' + waktu(akhir) : 'Belum pernah bekerja'}${jd ? ' · Jadwal ' + esc(jd) : ''}</div>
      <button class="btn" data-tugas="${esc(a.id)}" ${S.sibuk.includes(a.id) ? 'disabled' : ''}>${a.id === 'raka' ? 'Minta periksa' : 'Beri tugas'}</button>
    </article>`;
  }).join('');

  $('#fAgen').innerHTML = [['semua', 'Semua karyawan'], ...S.tim.map(a => [a.id, a.nama])]
    .map(([v, t]) => `<button class="chip ${fAgen === v ? 'on' : ''}" data-fa="${esc(v)}">${esc(t)}</button>`).join('');
  $('#fStatus').innerHTML = [['semua', 'Semua status'], ...Object.entries(STATUS)]
    .map(([v, t]) => `<button class="chip ${fStatus === v ? 'on' : ''}" data-fs="${v}">${esc(t)}</button>`).join('');

  const terbuka = new Set([...document.querySelectorAll('.item[open]')].map(x => x.dataset.id));
  const tampil = S.kerja.filter(k => (fAgen === 'semua' || k.agen === fAgen) && (fStatus === 'semua' || k.status === fStatus)).slice(0, 80);
  $('#list').innerHTML = tampil.length ? tampil.map(k => {
    const a = agen(k.agen);
    return `<details class="item" data-id="${esc(k.id)}" ${terbuka.has(k.id) ? 'open' : ''}><summary>
      <div class="av" style="background:${esc(a.warna)}">${esc(a.nama[0])}</div>
      <div><h4>${esc(k.tugas)}</h4><small>${esc(a.nama)} · ${waktu(k.waktu)}${k.sumber === 'jadwal' ? ' · otomatis' : ''}</small></div>
      <span class="tag ${esc(k.status)}">${esc(STATUS[k.status] || k.status)}</span></summary>
      <div class="body">
        ${k.catatan ? `<div class="note ${k.status === 'siap' ? 'ok' : ''}"><b>Catatan Raka:</b> ${esc(k.catatan)}</div>` : ''}
        <div class="out">${md(k.hasil)}</div>
        <div class="acts">
          <button class="btn" data-salin="${esc(k.id)}">Salin</button>
          ${k.status !== 'selesai' ? `<button class="btn ghost" data-status="selesai" data-id="${esc(k.id)}">Tandai sudah dipakai</button>` : ''}
          ${k.status === 'revisi' ? `<button class="btn ghost" data-ulang="${esc(k.id)}">Minta perbaiki</button>` : ''}
          <button class="btn ghost" data-hapus="${esc(k.id)}">Hapus</button>
        </div></div></details>`;
  }).join('') : `<div class="empty">Belum ada hasil kerja di sini. Klik "Beri tugas" pada salah satu karyawan, atau tunggu jadwal otomatis.</div>`;
}

// ---------- beri tugas ----------
function bukaTugas(id, isi = '') {
  agenAktif = agen(id);
  $('#dJudul').textContent = `${agenAktif.nama} · ${agenAktif.peran}`;
  $('#preset').innerHTML = (agenAktif.preset || []).map((p, i) => `<button type="button" class="chip" data-preset="${i}">${esc(p)}</button>`).join('');
  $('#isiTugas').value = isi || (id === 'raka' ? agenAktif.preset[0] : '');
  $('#msgTugas').className = 'msg';
  $('#kirimTugas').disabled = false;
  $('#dTugas').showModal();
}
$('#fTugas').addEventListener('submit', async e => {
  e.preventDefault();
  const tugas = $('#isiTugas').value.trim();
  if (!tugas) { pesan('#msgTugas', 'Tulis tugasnya dulu.', 'err'); return; }
  $('#kirimTugas').disabled = true;
  pesan('#msgTugas', `${agenAktif.nama} sedang bekerja… biasanya 10–40 detik.`, 'wait');
  const t = setInterval(muat, 3000); muat();
  try {
    const r = await api('/api/tugas', { method: 'POST', body: { agen: agenAktif.id, tugas } });
    $('#dTugas').close(); fAgen = 'semua'; fStatus = 'semua';
    await muat();
    if (r.pesan) $('#ringkas').textContent = r.pesan;
    else document.querySelector(`.item[data-id="${CSS.escape(r.id)}"]`)?.setAttribute('open', '');
  } catch (err) { pesan('#msgTugas', err.message, 'err'); $('#kirimTugas').disabled = false; }
  finally { clearInterval(t); muat(); }
});
function pesan(sel, teks, jenis) { const m = $(sel); m.textContent = teks; m.className = `msg on ${jenis}`; }

// ---------- pengaturan ----------
const opsiAgen = sel => S.tim.map(a => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.nama)} (${esc(a.peran)})</option>`).join('');
function renderJadwal() {
  $('#jList').innerHTML = jadwalEdit.map((j, i) => `<div class="jrow" data-i="${i}">
    <input type="checkbox" data-k="aktif" ${j.aktif ? 'checked' : ''} aria-label="Aktif">
    <select data-k="agen">${opsiAgen(j.agen)}</select>
    <input type="time" data-k="jam" value="${esc(j.jam)}">
    <input class="jt" data-k="tugas" value="${esc(j.tugas)}" placeholder="Tugas">
    <button type="button" class="x" data-hapusj="${i}" aria-label="Hapus jadwal">✕</button></div>`).join('');
}
function bukaSetel() {
  const c = S.config;
  $('#sProv').value = c.provider || 'gemini'; $('#sKey').value = '';
  $('#sKey').placeholder = c.adaKey ? `Tersimpan (…${c.keyAkhir}). Kosongkan kalau tidak diganti` : 'Tempel API key di sini';
  $('#sModel').value = c.model || ''; $('#sProfil').value = c.profil || '';
  jadwalEdit = (c.jadwal || []).map(j => ({ ...j }));
  renderJadwal(); $('#msgSetel').className = 'msg';
  $('#dSetel').showModal();
}
$('#jList').addEventListener('input', e => {
  const row = e.target.closest('.jrow'); if (!row) return;
  const j = jadwalEdit[row.dataset.i], k = e.target.dataset.k;
  j[k] = k === 'aktif' ? e.target.checked : e.target.value;
});
$('#tambahJ').addEventListener('click', () => { jadwalEdit.push({ agen: 'sari', jam: '07:00', aktif: true, tugas: '' }); renderJadwal(); });
$('#sProv').addEventListener('change', () => {
  const m = { gemini: 'gemini-3.6-flash', claude: 'claude-haiku-5-5', demo: '' }[$('#sProv').value];
  $('#sModel').value = m;
});
$('#fSetel').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/api/pengaturan', { method: 'POST', body: { provider: $('#sProv').value, apiKey: $('#sKey').value, model: $('#sModel').value, profil: $('#sProfil').value, jadwal: jadwalEdit.filter(j => j.tugas.trim()) } });
    $('#dSetel').close(); muat();
  } catch (err) { pesan('#msgSetel', err.message, 'err'); }
});

// ---------- klik ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if ('tutup' in d) t.closest('dialog').close();
  else if (d.tugas) bukaTugas(d.tugas);
  else if (d.preset) $('#isiTugas').value = agenAktif.preset[d.preset];
  else if (d.fa) { fAgen = d.fa; render(); }
  else if (d.fs) { fStatus = d.fs; render(); }
  else if (d.hapusj) { jadwalEdit.splice(Number(d.hapusj), 1); renderJadwal(); }
  else if (d.salin) {
    const k = S.kerja.find(x => x.id === d.salin);
    try { await navigator.clipboard.writeText(k.hasil); t.textContent = 'Tersalin ✓'; } catch { t.textContent = 'Gagal menyalin'; }
    setTimeout(() => (t.textContent = 'Salin'), 1500);
  }
  else if (d.status) { await api(`/api/kerja/${d.id}`, { method: 'PATCH', body: { status: d.status } }); muat(); }
  else if (d.hapus) {
    if (t.dataset.yakin) { await api(`/api/kerja/${d.hapus}`, { method: 'DELETE' }); muat(); }
    else { t.dataset.yakin = '1'; t.textContent = 'Klik lagi untuk hapus'; }
  }
  else if (d.ulang) {
    const k = S.kerja.find(x => x.id === d.ulang);
    bukaTugas(k.agen, `Perbaiki hasil kerjamu sebelumnya.\nTugas awal: ${k.tugas}\nCatatan Raka: ${k.catatan}\n\nHasil sebelumnya:\n${k.hasil}`);
  }
});
$('#bukaSetel').addEventListener('click', bukaSetel);
$('#setupBtn').addEventListener('click', bukaSetel);
$('#cekSemua').addEventListener('click', () => bukaTugas('raka'));

muat();
setInterval(() => { if (!document.querySelector('dialog[open]')) muat(); }, 30000);
}
