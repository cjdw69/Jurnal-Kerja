const cdnUrl = ['https:', '', 'esm.sh', '@supabase', 'supabase-js@2'].join('/');
const sbUrl = ['https:', '', 'ciyyfihhmfooifahzmql.supabase.co'].join('/');
const sbKey = 'sb_publishable_nfB4A6XRJ8tY4CyNPFhPYA_m2Ok0VTi';

const { createClient } = await import(cdnUrl);
const db = createClient(sbUrl, sbKey);
let semuaData = [];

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
    const parts = ymStr.split('-');
    tahun = parseInt(parts[0], 10);
    bulan = parseInt(parts[1], 10);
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

const profilFields = ['unitKerja', 'namaPegawai', 'nipPegawai', 'jabatan', 'namaKepsek', 'nipKepsek'];
profilFields.forEach(function(id) {
  const el = document.getElementById(id);
  el.value = localStorage.getItem('jurnal_' + id) || '';
  el.addEventListener('input', function() {
    localStorage.setItem('jurnal_' + id, el.value);
    if (id === 'namaPegawai') tampilkanJurnal();
  });
});

document.getElementById('tanggal').valueAsDate = new Date();
document.getElementById('btnSimpan').onclick = simpanJurnal;
document.getElementById('filterBulan').onchange = tampilkanJurnal;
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
    tbody.innerHTML = '<tr><td colspan="5" style="color:red;text-align:center;">Gagal memuat: ' + res.error.message + '</td></tr>';
    return;
  }
  semuaData = res.data || [];
  tampilkanJurnal();
}

function parseItem(item) {
  let teks = item.kegiatan || '';
  let user = '';
  let status = 'Selesai';
  const userMatch = teks.match(/^\[\[USR:(.*?)\]\]/);
  if (userMatch) { user = userMatch[1]; teks = teks.slice(userMatch[0].length); }
  if (teks.startsWith('[Proses] ')) { status = 'Proses'; teks = teks.slice(9); }
  return { id: item.id, tanggal: item.tanggal, foto_url: item.foto_url, user: user, status: status, teks: teks };
}

function tampilkanJurnal() {
  const tbody = document.getElementById('tbodyJurnal');
  const bulan = document.getElementById('filterBulan').value;
  const aktifUser = document.getElementById('namaPegawai').value.trim().toLowerCase();
  tbody.innerHTML = '';

  const list = semuaData.map(parseItem).filter(function(d) {
    const cocokBulan = bulan ? d.tanggal.startsWith(bulan) : true;
    const cocokUser = aktifUser ? (d.user.toLowerCase() === aktifUser || d.user === '') : true;
    return cocokBulan && cocokUser;
  });

  const acuanBulan = bulan || (list.length > 0 ? list[list.length - 1].tanggal.slice(0, 7) : '');
  const tglOtomatis = hitungTanggalTtd(acuanBulan);
  document.getElementById('outTglTtd').textContent = tglOtomatis;
  document.getElementById('previewTtd').textContent = 'TTD: Blitar, ' + tglOtomatis;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="loading">Belum ada catatan jurnal untuk pegawai/periode ini.</td></tr>';
    return;
  }

  list.forEach(function(item, idx) {
    const tr = document.createElement('tr');
    const td1 = document.createElement('td'); td1.textContent = idx + 1;
    const td2 = document.createElement('td'); td2.textContent = new Date(item.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    const td3 = document.createElement('td'); td3.className = 'deskripsi-cell';
    const span = document.createElement('span'); span.textContent = item.teks;
    const btn = document.createElement('button'); btn.className = 'btn-hapus'; btn.textContent = 'Hapus';
    btn.onclick = function() { hapusJurnal(item.id); };
    td3.append(span, document.createElement('br'), btn);
    const td4 = document.createElement('td'); td4.textContent = item.status;
    const td5 = document.createElement('td');
    if (item.foto_url) {
      const a = document.createElement('a'); a.href = item.foto_url; a.target = '_blank';
      const img = document.createElement('img'); img.src = item.foto_url; img.className = 'foto-thumb';
      a.appendChild(img); td5.appendChild(a);
    } else { td5.textContent = '-'; }
    tr.append(td1, td2, td3, td4, td5);
    tbody.appendChild(tr);
  });
}

async function simpanJurnal() {
  const namaPegawai = document.getElementById('namaPegawai').value.trim();
  const tanggal = document.getElementById('tanggal').value;
  const status = document.getElementById('status').value;
  const raw = document.getElementById('kegiatan').value.trim();
  const fileInput = document.getElementById('foto');
  const btn = document.getElementById('btnSimpan');

  if (!namaPegawai) { alert('Isi Nama Pegawai terlebih dahulu pada menu Identitas Pegawai!'); return; }
  if (!tanggal || !raw) { alert('Tanggal dan Deskripsi wajib diisi!'); return; }

  const prefixUser = '[[USR:' + namaPegawai + ']]';
  const kegiatan = prefixUser + (status === 'Proses' ? '[Proses] ' + raw : raw);
  btn.disabled = true; btn.innerText = 'Menyimpan...';

  try {
    let fotoUrl = null;
    const file = fileInput.files.item(0);
    if (file) {
      const ext = file.name.split('.').pop();
      const name = Date.now() + '_' + Math.random().toString(36).substring(2, 7) + '.' + ext;
      const upRes = await db.storage.from('bukti-jurnal').upload(name, file);
      if (upRes.error) throw upRes.error;
      fotoUrl = db.storage.from('bukti-jurnal').getPublicUrl(name).data.publicUrl;
    }
    const insRes = await db.from('jurnal').insert([{ tanggal: tanggal, kegiatan: kegiatan, foto_url: fotoUrl }]);
    if (insRes.error) throw insRes.error;
    document.getElementById('kegiatan').value = '';
    fileInput.value = '';
    alert('Jurnal berhasil disimpan!');
    muatJurnal();
  } catch (err) { alert('Error: ' + err.message); } finally { btn.disabled = false; btn.innerText = 'Simpan Jurnal'; }
}

async function hapusJurnal(id) {
  if (!confirm('Hapus catatan ini?')) return;
  const res = await db.from('jurnal').delete().eq('id', id);
  if (res.error) alert('Gagal: ' + res.error.message); else muatJurnal();
}

muatJurnal();

