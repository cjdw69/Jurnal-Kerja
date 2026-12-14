const cdnUrl = ['https:', '', 'esm.sh', '@supabase', 'supabase-js@2'].join('/');
const sbUrl = ['https:', '', 'ciyyfihhmfooifahzmql.supabase.co'].join('/');
const sbKey = 'sb_publishable_nfB4A6XRJ8tY4CyNPFhPYA_m2Ok0VTi';

const { createClient } = await import(cdnUrl);
const db = createClient(sbUrl, sbKey);
let semuaData = [];
let currentUserEmail = '';
let editId = null;
let editOldFoto = null;
let selectedFile = null;

const liburNasional = [
  '2026-01-01','2026-01-16','2026-02-16','2026-02-17','2026-03-18','2026-03-19','2026-03-20','2026-03-21','2026-03-23','2026-03-24',
  '2026-04-03','2026-04-05','2026-05-01','2026-05-14','2026-05-15','2026-05-27','2026-05-28','2026-05-31','2026-06-01','2026-06-16',
  '2026-08-17','2026-08-25','2026-12-24','2026-12-25',
  '2027-01-01','2027-01-05','2027-02-05','2027-02-06','2027-03-08','2027-03-09','2027-03-10','2027-03-11','2027-03-12','2027-03-15',
  '2027-03-25','2027-03-26','2027-03-28','2027-05-01','2027-05-06','2027-05-17','2027-05-18','2027-05-19','2027-05-20','2027-06-01',
  '2027-06-06','2027-08-15','2027-08-17','2027-12-24','2027-12-25','2027-12-26'
];

function hitungTanggalTtd(ymStr) {
  let tahun, bulan;
  if (ymStr && ymStr.includes('-')) {
    const p = ymStr.split('-');
    tahun = parseInt(p[0], 10); bulan = parseInt(p[1], 10);
  } else {
    const now = new Date();
    tahun = now.getFullYear(); bulan = now.getMonth() + 1;
  }
  const tgl = new Date(tahun, bulan, 0);
  while (true) {
    const ymd = tgl.getFullYear() + '-' + String(tgl.getMonth() + 1).padStart(2, '0') + '-' + String(tgl.getDate()).padStart(2, '0');
    if (tgl.getDay() === 0 || liburNasional.includes(ymd)) tgl.setDate(tgl.getDate() - 1);
    else break;
  }
  return tgl.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function kompresGambar(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1000;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => resolve(blob || file), 'image/jpeg', 0.75);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
async function cekSesi() {
  const { data } = await db.auth.getSession();
  if (data.session && data.session.user) {
    currentUserEmail = data.session.user.email;
    document.getElementById('activeUserEmail').textContent = currentUserEmail;
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('appView').style.display = 'block';
    muatJurnal();
  } else {
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('appView').style.display = 'none';
  }
}

document.getElementById('btnLogin').onclick = async () => {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPass').value;
  const msg = document.getElementById('loginMsg');
  const btn = document.getElementById('btnLogin');
  if (!email || !password) { msg.textContent = 'Email dan password wajib diisi.'; return; }
  btn.disabled = true; btn.textContent = 'Memeriksa...'; msg.textContent = '';
  const { error } = await db.auth.signInWithPassword({ email, password });
  btn.disabled = false; btn.textContent = 'Masuk';
  if (error) msg.textContent = 'Login gagal: ' + error.message; else cekSesi();
};

document.getElementById('btnLogout').onclick = async () => { await db.auth.signOut(); cekSesi(); };
document.getElementById('btnBukaPass').onclick = () => {
  document.getElementById('boxGantiPass').style.display = 'block';
  document.getElementById('newPasswordInput').value = '';
};
document.getElementById('btnBatalPass').onclick = () => { document.getElementById('boxGantiPass').style.display = 'none'; };
document.getElementById('btnSimpanPass').onclick = async () => {
  const newPass = document.getElementById('newPasswordInput').value;
  if (!newPass || newPass.length < 6) { alert('Password baru minimal 6 karakter!'); return; }
  const btn = document.getElementById('btnSimpanPass');
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  const { error } = await db.auth.updateUser({ password: newPass });
  btn.disabled = false; btn.textContent = 'Simpan Password Baru';
  if (error) alert('Gagal ganti password: ' + error.message);
  else { alert('Password berhasil diperbarui!'); document.getElementById('boxGantiPass').style.display = 'none'; }
};

['unitKerja', 'namaPegawai', 'nipPegawai', 'jabatan', 'namaKepsek', 'nipKepsek'].forEach(id => {
  const el = document.getElementById(id);
  el.value = localStorage.getItem('jurnal_' + id) || '';
  el.addEventListener('input', () => localStorage.setItem('jurnal_' + id, el.value));
});

document.getElementById('btnKamera').onclick = () => document.getElementById('fotoKamera').click();
document.getElementById('btnGaleri').onclick = () => document.getElementById('fotoGaleri').click();
const handlePilihFoto = e => {
  const f = e.target.files[0];
  if (f) { selectedFile = f; document.getElementById('infoFotoTerpilih').textContent = '✅ Foto siap upload: ' + f.name; }
};
document.getElementById('fotoKamera').onchange = handlePilihFoto;
document.getElementById('fotoGaleri').onchange = handlePilihFoto;

document.getElementById('lokasi').value = localStorage.getItem('jurnal_lastLokasi') || document.getElementById('unitKerja').value || '';
document.getElementById('tanggal').valueAsDate = new Date();
document.getElementById('btnSimpan').onclick = simpanJurnal;
document.getElementById('btnBatalEdit').onclick = batalEdit;
document.getElementById('filterBulan').onchange = tampilkanJurnal;
document.getElementById('btnCsv').onclick = exportCsv;
document.getElementById('btnCetak').onclick = () => {
  document.getElementById('outUnit').textContent = document.getElementById('unitKerja').value || '-';
  document.getElementById('outNama').textContent = document.getElementById('namaPegawai').value || '-';
  document.getElementById('outNip').textContent = document.getElementById('nipPegawai').value || '-';
  document.getElementById('outJabatan').textContent = document.getElementById('jabatan').value || '-';
  document.getElementById('outKepsek').textContent = document.getElementById('namaKepsek').value || '....................';
  document.getElementById('outNipKepsek').textContent = document.getElementById('nipKepsek').value || '....................';
  document.getElementById('outJabatanTtd').textContent = document.getElementById('jabatan').value || 'Pegawai';
  document.getElementById('outNamaTtd').textContent = document.getElementById('namaPegawai').value || '....................';
  document.getElementById('outNipTtd').textContent = document.getElementById('nipPegawai').value || '....................';
  window.print();
};

async function muatJurnal() {
  const tbody = document.getElementById('tbodyJurnal');
  const { data, error } = await db.from('jurnal').select('*').order('tanggal', { ascending: true }).order('created_at', { ascending: true });
  if (error) { tbody.innerHTML = '<tr><td colspan="6" style="color:red;text-align:center;">Gagal memuat: ' + error.message + '</td></tr>'; return; }
  semuaData = data || [];
  tampilkanJurnal();
}
function parseItem(item) {
  let teks = item.kegiatan || '', emailOwner = '', lokasi = '-', status = 'Selesai';
  const m1 = teks.match(/^\[\[MAIL:(.*?)\]\]/); if (m1) { emailOwner = m1[1]; teks = teks.slice(m1[0].length); }
  const m2 = teks.match(/^\[\[USR:(.*?)\]\]/); if (m2) teks = teks.slice(m2[0].length);
  const m3 = teks.match(/^\[\[PIN:(.*?)\]\]/); if (m3) teks = teks.slice(m3[0].length);
  const m4 = teks.match(/^\[\[LOK:(.*?)\]\]/); if (m4) { lokasi = m4[1] || '-'; teks = teks.slice(m4[0].length); }
  if (teks.startsWith('[Proses] ')) { status = 'Proses'; teks = teks.slice(9); }
  return { id: item.id, tanggal: item.tanggal, foto_url: item.foto_url, emailOwner, lokasi, status, teks };
}

function getFilteredData() {
  const bulan = document.getElementById('filterBulan').value;
  return semuaData.map(parseItem).filter(d => (!bulan || d.tanggal.startsWith(bulan)) && (!d.emailOwner || d.emailOwner.toLowerCase() === currentUserEmail.toLowerCase()));
}

function tampilkanJurnal() {
  const tbody = document.getElementById('tbodyJurnal');
  const bulan = document.getElementById('filterBulan').value;
  tbody.innerHTML = '';

  const filtered = getFilteredData();
  const acuanBulan = bulan || (filtered.length > 0 ? filtered[filtered.length - 1].tanggal.slice(0, 7) : '');
  const tglOtomatis = hitungTanggalTtd(acuanBulan);
  document.getElementById('outTglTtd').textContent = tglOtomatis;
  document.getElementById('previewTtd').textContent = 'TTD: Blitar, ' + tglOtomatis;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="loading">Belum ada catatan jurnal untuk akun/periode ini.</td></tr>';
    return;
  }

  const grupTanggal = [], mapTanggal = {};
  filtered.forEach(item => {
    if (!mapTanggal[item.tanggal]) { mapTanggal[item.tanggal] = { tanggal: item.tanggal, items: [] }; grupTanggal.push(mapTanggal[item.tanggal]); }
    mapTanggal[item.tanggal].items.push(item);
  });

  grupTanggal.forEach((grup, idx) => {
    const tr = document.createElement('tr');
    const multi = grup.items.length > 1;
    const tdNo = document.createElement('td'); tdNo.textContent = idx + 1;
    const dt = new Date(grup.tanggal + 'T00:00:00');
    const hari = dt.toLocaleDateString('id-ID', { weekday: 'long' }) + ',';
    const tglStr = dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tdTgl = document.createElement('td');
    tdTgl.append(hari, document.createElement('br'), tglStr);

    const tdDesc = document.createElement('td'), tdLok = document.createElement('td'), tdStatus = document.createElement('td'), tdFoto = document.createElement('td');
    const fotoWrap = document.createElement('div'); fotoWrap.className = 'foto-wrap';
    const lokasiUnik = [...new Set(grup.items.map(i => i.lokasi))];
    const statusUnik = [...new Set(grup.items.map(i => i.status))];
    const listEl = multi ? document.createElement('ol') : null;
    if (listEl) listEl.className = 'list-kegiatan';

    grup.items.forEach((it, i) => {
      const prefix = multi ? (i + 1) + '. ' : '';
      const itemBox = multi ? document.createElement('li') : document.createElement('div');
      if (!multi) itemBox.className = 'item-baris';

      const spD = document.createElement('span'); spD.textContent = it.teks;
      const aksi = document.createElement('span'); aksi.className = 'aksi-group';
      const btnEd = document.createElement('button'); btnEd.className = 'btn-edit'; btnEd.textContent = 'Edit'; btnEd.onclick = () => mulaiEdit(it);
      const btnDel = document.createElement('button'); btnDel.className = 'btn-hapus'; btnDel.textContent = 'Hapus'; btnDel.onclick = () => hapusJurnal(it.id);
      aksi.append(btnEd, btnDel);
      itemBox.append(spD, aksi);
      if (listEl) listEl.appendChild(itemBox); else tdDesc.appendChild(itemBox);

      if (lokasiUnik.length > 1) { const d = document.createElement('div'); d.className = 'item-baris'; d.textContent = prefix + it.lokasi; tdLok.appendChild(d); }
      if (statusUnik.length > 1) { const d = document.createElement('div'); d.className = 'item-baris'; d.textContent = prefix + it.status; tdStatus.appendChild(d); }
      if (it.foto_url) {
        const a = document.createElement('a'); a.href = it.foto_url; a.target = '_blank';
        const img = document.createElement('img'); img.src = it.foto_url; img.className = 'foto-thumb';
        a.appendChild(img); fotoWrap.appendChild(a);
      }
    });

    if (listEl) tdDesc.appendChild(listEl);
    if (lokasiUnik.length === 1) tdLok.textContent = lokasiUnik[0];
    if (statusUnik.length === 1) tdStatus.textContent = statusUnik[0];
    if (fotoWrap.children.length > 0) tdFoto.appendChild(fotoWrap); else tdFoto.textContent = '-';
    tr.append(tdNo, tdTgl, tdDesc, tdLok, tdStatus, tdFoto);
    tbody.appendChild(tr);
  });
}

function mulaiEdit(item) {
  editId = item.id; editOldFoto = item.foto_url; selectedFile = null;
  document.getElementById('infoFotoTerpilih').textContent = '';
  document.getElementById('judulForm').textContent = 'Edit Jurnal Kegiatan';
  document.getElementById('tanggal').value = item.tanggal;
  document.getElementById('lokasi').value = item.lokasi === '-' ? '' : item.lokasi;
  document.getElementById('status').value = item.status;
  document.getElementById('kegiatan').value = item.teks;
  document.getElementById('btnSimpan').textContent = 'Update Perubahan';
  document.getElementById('btnBatalEdit').style.display = 'block';
  document.getElementById('labelFoto').textContent = 'Ganti Foto Bukti (Kosongkan jika tidak diganti)';
  document.getElementById('boxHapusFoto').style.display = item.foto_url ? 'block' : 'none';
  document.getElementById('chkHapusFoto').checked = false;
  document.getElementById('formCard').scrollIntoView({ behavior: 'smooth' });
}

function batalEdit() {
  editId = null; editOldFoto = null; selectedFile = null;
  document.getElementById('judulForm').textContent = 'Input Jurnal Kegiatan';
  document.getElementById('kegiatan').value = '';
  document.getElementById('fotoKamera').value = '';
  document.getElementById('fotoGaleri').value = '';
  document.getElementById('infoFotoTerpilih').textContent = '';
  document.getElementById('btnSimpan').textContent = 'Simpan Jurnal';
  document.getElementById('btnBatalEdit').style.display = 'none';
  document.getElementById('labelFoto').textContent = 'Foto Bukti Kegiatan (Otomatis Dikompres)';
  document.getElementById('boxHapusFoto').style.display = 'none';
  document.getElementById('chkHapusFoto').checked = false;
}

function hapusFileStorage(url) {
  if (!url) return Promise.resolve();
  const bagian = url.split('/bukti-jurnal/');
  return bagian.length < 2 ? Promise.resolve() : db.storage.from('bukti-jurnal').remove([decodeURIComponent(bagian[1])]);
}

async function simpanJurnal() {
  const tanggal = document.getElementById('tanggal').value;
  const lokasi = document.getElementById('lokasi').value.trim() || '-';
  const status = document.getElementById('status').value;
  const raw = document.getElementById('kegiatan').value.trim();
  const hapusFotoLama = document.getElementById('chkHapusFoto').checked;
  const btn = document.getElementById('btnSimpan');
  if (!tanggal || !raw) { alert('Tanggal dan Deskripsi wajib diisi!'); return; }

  localStorage.setItem('jurnal_lastLokasi', lokasi);
  const kegiatan = '[[MAIL:' + currentUserEmail + ']][[LOK:' + lokasi + ']]' + (status === 'Proses' ? '[Proses] ' + raw : raw);
  btn.disabled = true; btn.innerText = 'Memproses...';

  try {
    let fotoUrl = editId ? (hapusFotoLama ? null : editOldFoto) : null;
    if (editId && hapusFotoLama && editOldFoto) await hapusFileStorage(editOldFoto);
    if (selectedFile) {
      btn.innerText = 'Mengompres & Upload Foto...';
      const compressed = await kompresGambar(selectedFile);
      const name = Date.now() + '_' + Math.random().toString(36).substring(2, 7) + '.jpg';
      const { error: upErr } = await db.storage.from('bukti-jurnal').upload(name, compressed, { contentType: 'image/jpeg' });
      if (upErr) throw upErr;
      if (editId && editOldFoto && !hapusFotoLama) await hapusFileStorage(editOldFoto);
      fotoUrl = db.storage.from('bukti-jurnal').getPublicUrl(name).data.publicUrl;
    }

    if (editId) {
      const { error } = await db.from('jurnal').update({ tanggal, kegiatan, foto_url: fotoUrl }).eq('id', editId);
      if (error) throw error;
      alert('Perubahan jurnal berhasil disimpan!'); batalEdit();
    } else {
      const { error } = await db.from('jurnal').insert([{ tanggal, kegiatan, foto_url: fotoUrl }]);
      if (error) throw error;
      document.getElementById('kegiatan').value = '';
      selectedFile = null;
      document.getElementById('fotoKamera').value = '';
      document.getElementById('fotoGaleri').value = '';
      document.getElementById('infoFotoTerpilih').textContent = '';
      alert('Jurnal berhasil disimpan!');
    }
    muatJurnal();
  } catch (err) { alert('Error: ' + err.message); } finally { btn.disabled = false; btn.innerText = editId ? 'Update Perubahan' : 'Simpan Jurnal'; }
}

async function hapusJurnal(id) {
  if (!confirm('Hapus catatan beserta foto buktinya?')) return;
  const item = semuaData.find(d => d.id === id);
  if (item && item.foto_url) await hapusFileStorage(item.foto_url);
  const { error } = await db.from('jurnal').delete().eq('id', id);
  if (error) alert('Gagal: ' + error.message); else muatJurnal();
}

function exportCsv() {
  const rows = getFilteredData();
  if (rows.length === 0) { alert('Tidak ada data untuk diunduh.'); return; }
  const q = String.fromCharCode(34), nl = String.fromCharCode(10);
  const lines = ['No,Tanggal,Deskripsi Kegiatan,Lokasi,Status,Link Foto'];
  rows.forEach((r, i) => {
    const desc = q + r.teks.split(q).join(q + q).split(nl).join(' ') + q;
    const lok = q + r.lokasi.split(q).join(q + q) + q;
    lines.push((i + 1) + ',' + r.tanggal + ',' + desc + ',' + lok + ',' + r.status + ',' + (r.foto_url || '-'));
  });
  const blob = new Blob([lines.join(nl)], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Jurnal_Kegiatan_' + (document.getElementById('filterBulan').value || 'Semua') + '.csv';
  a.click();
}

cekSesi();
