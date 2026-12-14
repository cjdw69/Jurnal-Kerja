const cdnUrl = ['https:', '', 'esm.sh', '@supabase', 'supabase-js@2'].join('/');
const sbUrl = ['https:', '', 'ciyyfihhmfooifahzmql.supabase.co'].join('/');
const sbKey = 'sb_publishable_nfB4A6XRJ8tY4CyNPFhPYA_m2Ok0VTi';

const { createClient } = await import(cdnUrl);
const db = createClient(sbUrl, sbKey);
let semuaData = new Array();
let currentUserEmail = '';
let editId = null;
let editOldFoto = null;
let selectedFile = null;

const liburNasional = new Array(
  '2026-01-01','2026-01-16','2026-02-16','2026-02-17','2026-03-18','2026-03-19','2026-03-20','2026-03-21','2026-03-23','2026-03-24',
  '2026-04-03','2026-04-05','2026-05-01','2026-05-14','2026-05-15','2026-05-27','2026-05-28','2026-05-31','2026-06-01','2026-06-16',
  '2026-08-17','2026-08-25','2026-12-24','2026-12-25',
  '2027-01-01','2027-01-05','2027-02-05','2027-02-06','2027-03-08','2027-03-09','2027-03-10','2027-03-11','2027-03-12','2027-03-15',
  '2027-03-25','2027-03-26','2027-03-28','2027-05-01','2027-05-06','2027-05-17','2027-05-18','2027-05-19','2027-05-20','2027-06-01',
  '2027-06-06','2027-08-15','2027-08-17','2027-12-24','2027-12-25','2027-12-26'
);

function hitungTanggalTtd(ymStr) {
  let tahun, bulan;
  if (ymStr && ymStr.includes('-')) {
    const parts = ymStr.split('-');
    tahun = parseInt(parts.at(0), 10);
    bulan = parseInt(parts.at(1), 10);
  } else {
    const now = new Date();
    tahun = now.getFullYear();
    bulan = now.getMonth() + 1;
  }
  const tgl = new Date(tahun, bulan, 0);
  while (true) {
    const y = tgl.getFullYear();
    const m = String(tgl.getMonth() + 1).padStart(2, '0');
    const d = String(tgl.getDate()).padStart(2, '0');
    const ymd = y + '-' + m + '-' + d;
    if (tgl.getDay() === 0 || liburNasional.includes(ymd)) {
      tgl.setDate(tgl.getDate() - 1);
    } else {
      break;
    }
  }
  return tgl.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function kompresGambar(file) {
  return new Promise(function(resolve) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const maxDim = 1000;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(function(blob) { resolve(blob || file); }, 'image/jpeg', 0.75);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
async function cekSesi() {
  const res = await db.auth.getSession();
  const session = res.data.session;
  if (session && session.user) {
    currentUserEmail = session.user.email;
    document.getElementById('activeUserEmail').textContent = currentUserEmail;
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('appView').style.display = 'block';
    muatJurnal();
  } else {
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('appView').style.display = 'none';
  }
}

document.getElementById('btnLogin').onclick = async function() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPass').value;
  const msg = document.getElementById('loginMsg');
  const btn = document.getElementById('btnLogin');
  if (!email || !password) { msg.textContent = 'Email dan password wajib diisi.'; return; }
  btn.disabled = true; btn.textContent = 'Memeriksa...'; msg.textContent = '';
  const res = await db.auth.signInWithPassword({ email: email, password: password });
  btn.disabled = false; btn.textContent = 'Masuk';
  if (res.error) { msg.textContent = 'Login gagal: ' + res.error.message; } else { cekSesi(); }
};

document.getElementById('btnLogout').onclick = async function() {
  await db.auth.signOut();
  cekSesi();
};

document.getElementById('btnBukaPass').onclick = function() {
  document.getElementById('boxGantiPass').style.display = 'block';
  document.getElementById('newPasswordInput').value = '';
};

document.getElementById('btnBatalPass').onclick = function() {
  document.getElementById('boxGantiPass').style.display = 'none';
};

document.getElementById('btnSimpanPass').onclick = async function() {
  const newPass = document.getElementById('newPasswordInput').value;
  if (!newPass || newPass.length < 6) { alert('Password baru minimal 6 karakter!'); return; }
  const btn = document.getElementById('btnSimpanPass');
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  const res = await db.auth.updateUser({ password: newPass });
  btn.disabled = false; btn.textContent = 'Simpan Password Baru';
  if (res.error) { alert('Gagal ganti password: ' + res.error.message); }
  else {
    alert('Password berhasil diperbarui!');
    document.getElementById('boxGantiPass').style.display = 'none';
  }
};

const profilFields = new Array('unitKerja', 'namaPegawai', 'nipPegawai', 'jabatan', 'namaKepsek', 'nipKepsek');
profilFields.forEach(function(id) {
  const el = document.getElementById(id);
  el.value = localStorage.getItem('jurnal_' + id) || '';
  el.addEventListener('input', function() {
    localStorage.setItem('jurnal_' + id, el.value);
  });
});

document.getElementById('btnKamera').onclick = function() { document.getElementById('fotoKamera').click(); };
document.getElementById('btnGaleri').onclick = function() { document.getElementById('fotoGaleri').click(); };
function handlePilihFoto(e) {
  const f = e.target.files.item(0);
  if (f) {
    selectedFile = f;
    document.getElementById('infoFotoTerpilih').textContent = '✅ Foto siap upload: ' + f.name;
  }
}
document.getElementById('fotoKamera').onchange = handlePilihFoto;
document.getElementById('fotoGaleri').onchange = handlePilihFoto;

document.getElementById('lokasi').value = localStorage.getItem('jurnal_lastLokasi') || document.getElementById('unitKerja').value || '';
document.getElementById('tanggal').valueAsDate = new Date();
document.getElementById('btnSimpan').onclick = simpanJurnal;
document.getElementById('btnBatalEdit').onclick = batalEdit;
document.getElementById('filterBulan').onchange = tampilkanJurnal;
document.getElementById('btnCsv').onclick = exportCsv;
document.getElementById('btnCetak').onclick = function() {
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
  const res = await db.from('jurnal').select('*').order('tanggal', { ascending: true }).order('created_at', { ascending: true });
  if (res.error) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:red;text-align:center;">Gagal memuat: ' + res.error.message + '</td></tr>';
    return;
  }
  semuaData = res.data || new Array();
  tampilkanJurnal();
}
function parseItem(item) {
  let teks = item.kegiatan || '';
  let emailOwner = '';
  let lokasi = '-';
  let status = 'Selesai';
  const mailMatch = teks.match(/^\[\[MAIL:(.*?)\]\]/);
  if (mailMatch) { emailOwner = mailMatch.at(1); teks = teks.slice(mailMatch.at(0).length); }
  const userMatch = teks.match(/^\[\[USR:(.*?)\]\]/);
  if (userMatch) { teks = teks.slice(userMatch.at(0).length); }
  const pinMatch = teks.match(/^\[\[PIN:(.*?)\]\]/);
  if (pinMatch) { teks = teks.slice(pinMatch.at(0).length); }
  const lokMatch = teks.match(/^\[\[LOK:(.*?)\]\]/);
  if (lokMatch) { lokasi = lokMatch.at(1) || '-'; teks = teks.slice(lokMatch.at(0).length); }
  if (teks.startsWith('[Proses] ')) { status = 'Proses'; teks = teks.slice(9); }
  return { id: item.id, tanggal: item.tanggal, foto_url: item.foto_url, emailOwner: emailOwner, lokasi: lokasi, status: status, teks: teks };
}

function getFilteredData() {
  const bulan = document.getElementById('filterBulan').value;
  return semuaData.map(parseItem).filter(function(d) {
    const cocokBulan = bulan ? d.tanggal.startsWith(bulan) : true;
    const cocokAkun = d.emailOwner ? (d.emailOwner.toLowerCase() === currentUserEmail.toLowerCase()) : true;
    return cocokBulan && cocokAkun;
  });
}

function tampilkanJurnal() {
  const tbody = document.getElementById('tbodyJurnal');
  const bulan = document.getElementById('filterBulan').value;
  tbody.innerHTML = '';

  const filtered = getFilteredData();
  const acuanBulan = bulan || (filtered.length > 0 ? filtered.at(-1).tanggal.slice(0, 7) : '');
  const tglOtomatis = hitungTanggalTtd(acuanBulan);
  document.getElementById('outTglTtd').textContent = tglOtomatis;
  document.getElementById('previewTtd').textContent = 'TTD: Blitar, ' + tglOtomatis;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="loading">Belum ada catatan jurnal untuk akun/periode ini.</td></tr>';
    return;
  }

  const grupTanggal = new Array();
  const mapTanggal = {};
  filtered.forEach(function(item) {
    if (!mapTanggal[item.tanggal]) {
      mapTanggal[item.tanggal] = { tanggal: item.tanggal, items: new Array() };
      grupTanggal.push(mapTanggal[item.tanggal]);
    }
    mapTanggal[item.tanggal].items.push(item);
  });

  grupTanggal.forEach(function(grup, idx) {
    const tr = document.createElement('tr');
    const multi = grup.items.length > 1;

    const tdNo = document.createElement('td'); tdNo.textContent = idx + 1;
    const tdTgl = document.createElement('td');
    tdTgl.textContent = new Date(grup.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });

    const tdDesc = document.createElement('td');
    const tdLok = document.createElement('td');
    const tdStatus = document.createElement('td');
    const tdFoto = document.createElement('td');
    const fotoWrap = document.createElement('div'); fotoWrap.className = 'foto-wrap';

    const lokasiUnik = Array.from(new Set(grup.items.map(function(i) { return i.lokasi; })));
    const statusUnik = Array.from(new Set(grup.items.map(function(i) { return i.status; })));

    grup.items.forEach(function(it, i) {
      const prefix = multi ? (i + 1) + '. ' : '';
      const divD = document.createElement('div'); divD.className = 'item-baris';
      const spD = document.createElement('span'); spD.textContent = prefix + it.teks;

      const aksi = document.createElement('span'); aksi.className = 'aksi-group';
      const btnEd = document.createElement('button'); btnEd.className = 'btn-edit'; btnEd.textContent = 'Edit';
      btnEd.onclick = function() { mulaiEdit(it); };
      const btnDel = document.createElement('button'); btnDel.className = 'btn-hapus'; btnDel.textContent = 'Hapus';
      btnDel.onclick = function() { hapusJurnal(it.id); };
      aksi.append(btnEd, btnDel);

      divD.append(spD, aksi);
      tdDesc.appendChild(divD);

      if (lokasiUnik.length > 1) {
        const divL = document.createElement('div'); divL.className = 'item-baris';
        divL.textContent = prefix + it.lokasi; tdLok.appendChild(divL);
      }
      if (statusUnik.length > 1) {
        const divS = document.createElement('div'); divS.className = 'item-baris';
        divS.textContent = prefix + it.status; tdStatus.appendChild(divS);
      }
      if (it.foto_url) {
        const a = document.createElement('a'); a.href = it.foto_url; a.target = '_blank';
        const img = document.createElement('img'); img.src = it.foto_url; img.className = 'foto-thumb';
        a.appendChild(img); fotoWrap.appendChild(a);
      }
    });

    if (lokasiUnik.length === 1) tdLok.textContent = lokasiUnik.at(0);
    if (statusUnik.length === 1) tdStatus.textContent = statusUnik.at(0);
    if (fotoWrap.children.length > 0) tdFoto.appendChild(fotoWrap); else tdFoto.textContent = '-';

    tr.append(tdNo, tdTgl, tdDesc, tdLok, tdStatus, tdFoto);
    tbody.appendChild(tr);
  });
}

function mulaiEdit(item) {
  editId = item.id;
  editOldFoto = item.foto_url;
  selectedFile = null;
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
  editId = null;
  editOldFoto = null;
  selectedFile = null;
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
  if (bagian.length < 2) return Promise.resolve();
  return db.storage.from('bukti-jurnal').remove(new Array(decodeURIComponent(bagian.at(1))));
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
  const tagMail = '[[MAIL:' + currentUserEmail + ']]';
  const tagLok = '[[LOK:' + lokasi + ']]';
  const kegiatan = tagMail + tagLok + (status === 'Proses' ? '[Proses] ' + raw : raw);

  btn.disabled = true; btn.innerText = 'Memproses...';

  try {
    let fotoUrl = editId ? (hapusFotoLama ? null : editOldFoto) : null;
    const file = selectedFile;

    if (editId && hapusFotoLama && editOldFoto) {
      await hapusFileStorage(editOldFoto);
    }

    if (file) {
      btn.innerText = 'Mengompres & Upload Foto...';
      const compressed = await kompresGambar(file);
      const name = Date.now() + '_' + Math.random().toString(36).substring(2, 7) + '.jpg';
      const upRes = await db.storage.from('bukti-jurnal').upload(name, compressed, { contentType: 'image/jpeg' });
      if (upRes.error) throw upRes.error;
      if (editId && editOldFoto && !hapusFotoLama) {
        await hapusFileStorage(editOldFoto);
      }
      fotoUrl = db.storage.from('bukti-jurnal').getPublicUrl(name).data.publicUrl;
    }

    if (editId) {
      const updRes = await db.from('jurnal').update({ tanggal: tanggal, kegiatan: kegiatan, foto_url: fotoUrl }).eq('id', editId);
      if (updRes.error) throw updRes.error;
      alert('Perubahan jurnal berhasil disimpan!');
      batalEdit();
    } else {
      const insRes = await db.from('jurnal').insert(new Array({ tanggal: tanggal, kegiatan: kegiatan, foto_url: fotoUrl }));
      if (insRes.error) throw insRes.error;
      document.getElementById('kegiatan').value = '';
      selectedFile = null;
      document.getElementById('fotoKamera').value = '';
      document.getElementById('fotoGaleri').value = '';
      document.getElementById('infoFotoTerpilih').textContent = '';
      alert('Jurnal berhasil disimpan!');
    }
    muatJurnal();
  } catch (err) { alert('Error: ' + err.message); } finally {
    btn.disabled = false;
    btn.innerText = editId ? 'Update Perubahan' : 'Simpan Jurnal';
  }
}

async function hapusJurnal(id) {
  if (!confirm('Hapus catatan beserta foto buktinya?')) return;
  const item = semuaData.find(function(d) { return d.id === id; });
  if (item && item.foto_url) {
    await hapusFileStorage(item.foto_url);
  }
  const res = await db.from('jurnal').delete().eq('id', id);
  if (res.error) alert('Gagal: ' + res.error.message); else muatJurnal();
}

function exportCsv() {
  const rows = getFilteredData();
  if (rows.length === 0) { alert('Tidak ada data untuk diunduh.'); return; }
  const q = String.fromCharCode(34);
  const nl = String.fromCharCode(10);
  const lines = new Array('No,Tanggal,Deskripsi Kegiatan,Lokasi,Status,Link Foto');
  rows.forEach(function(r, i) {
    const desc = q + r.teks.split(q).join(q + q).split(nl).join(' ') + q;
    const lok = q + r.lokasi.split(q).join(q + q) + q;
    lines.push((i + 1) + ',' + r.tanggal + ',' + desc + ',' + lok + ',' + r.status + ',' + (r.foto_url || '-'));
  });
  const blob = new Blob(new Array(lines.join(nl)), { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Jurnal_Kegiatan_' + (document.getElementById('filterBulan').value || 'Semua') + '.csv';
  a.click();
}

cekSesi();
