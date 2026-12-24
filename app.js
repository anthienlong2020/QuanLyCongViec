/* QuanLyCongViec – quản lý công việc & dòng tiền, bản offline (PWA)
   Cấu trúc: Store (IndexedDB) -> FolderSync (ghi ra thư mục máy) -> giao diện.
   Sau này muốn lưu online: chỉ cần thêm 1 lớp đồng bộ giống FolderSync. */
'use strict';
const APP_VER = '1.3.3';

/* ========== Tiện ích ========== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd();
const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return ymd(d); };
// Cộng tháng, giữ ngày; tháng thiếu ngày thì lấy ngày cuối tháng (31/01 + 1 tháng = 28/02)
const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number); const last = new Date(y, m + n, 0).getDate(); return ymd(new Date(y, m - 1 + n, Math.min(d, last))); };
const fmtDate = s => s ? s.split('-').reverse().join('/') : '';
const fmtDT = ts => { if (!ts) return ''; const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtFull = ts => { if (!ts) return ''; const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const tsDay = ts => ts ? ymd(new Date(ts)) : '';
const money = n => Math.round(n || 0).toLocaleString('vi-VN') + ' đ';
const numStr = n => n ? Math.round(n).toLocaleString('vi-VN') : '';
const parseMoney = s => parseInt(String(s || '').replace(/\D/g, '')) || 0;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const WD = ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const initials = n => (String(n || '?').trim().split(/\s+/).pop() || '?')[0].toUpperCase();
function toast(m, ms = 2200) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', ms); }
function moneyInput(el) { const v = parseMoney(el.value); el.value = v ? v.toLocaleString('vi-VN') : ''; }

/* ========== Biểu tượng ========== */
const P = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  bag:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>',
  ucheck:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 11l2 2 4-4"/>',
  dots:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
  pin:'<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  doc:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
  in:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  back:'<path d="M15 18l-6-6 6-6"/>',
  edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  cam:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  down:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  up:'<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  right:'<path d="M9 18l6-6-6-6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  print:'<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  repeat:'<path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/>',
};
const I = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24">${P[n] || ''}</svg>`;

/* ========== Trạng thái ========== */
const ST = {
  cho_lam:        { t: 'Chờ làm',        c: '#2563eb' },
  dang_lam:       { t: 'Đang thực hiện',       c: '#ea580c' },
  cho_khach_duyet:{ t: 'Đã thực hiện',c: '#ca8a04' },
  cho_lam_lai:    { t: 'Chờ làm lại',    c: '#dc2626' },
  hoan_thanh:     { t: 'Hoàn thành',     c: '#16a34a' },
  huy:            { t: 'Đã hủy',         c: '#6b7280' },
};
const OPEN = ['cho_lam', 'dang_lam', 'cho_khach_duyet', 'cho_lam_lai'];
const badge = s => { const x = ST[s] || ST.cho_lam; return `<span class="badge" style="color:${x.c};border-color:${x.c}55;background:${x.c}10">${x.t}</span>`; };
const JOB_TITLES = ['Sửa nghẹt đường ống','Thông cầu','Hút hầm cầu','Nội soi đường ống','Thông tắc bồn rửa','Sửa ống nước rò rỉ','Sửa máy bơm','Lắp đặt thiết bị vệ sinh','Chống thấm'];

/* ========== Lớp lưu trữ (IndexedDB trên máy) ========== */
const DEMO = localStorage.getItem('qlcv_demo') === '1';
const Store = (() => {
  let db;
  const STORES = ['jobs', 'customers', 'staff', 'photos', 'meta'];
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open(DEMO ? 'qlcv_xemthu' : 'qlcv', 1);
    r.onupgradeneeded = () => { const d = r.result; STORES.forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); }); };
    r.onsuccess = () => { db = r.result; res(); };
    r.onerror = () => rej(r.error);
  });
  const tx = (s, mode, fn) => new Promise((res, rej) => {
    const t = db.transaction(s, mode); const req = fn(t.objectStore(s));
    t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error);
  });
  return {
    open,
    all: s => tx(s, 'readonly', o => o.getAll()),
    get: (s, id) => tx(s, 'readonly', o => o.get(id)),
    put: (s, v) => tx(s, 'readwrite', o => o.put(v)),
    keys: s => tx(s, 'readonly', o => o.getAllKeys()),
    del: (s, id) => tx(s, 'readwrite', o => o.delete(id)),
  };
})();

const S = { jobs: [], customers: [], staff: [], settings: {} };
const DEF_SETTINGS = { id: 'settings', owner: 'Chủ cửa hàng', company: 'Tên công ty / cửa hàng', phone: '', address: '', warrantyMonths: 3,
  warrantyTerms: 'Áp dụng cho vị trí đã xử lý\nHỗ trợ kiểm tra trong thời gian bảo hành\nChi phí ngoài phạm vi bảo hành được ghi riêng nếu phát sinh', hideMoney: false };

async function loadAll() {
  S.jobs = await Store.all('jobs'); S.customers = await Store.all('customers'); S.staff = await Store.all('staff');
  S.settings = Object.assign({}, DEF_SETTINGS, (await Store.get('meta', 'settings')) || {});
}
function upsert(arr, o) { const i = arr.findIndex(x => x.id === o.id); if (i >= 0) arr[i] = o; else arr.push(o); }
async function save(store, o, quiet) {
  o.updatedAt = Date.now(); if (!o.createdAt) o.createdAt = o.updatedAt;
  await Store.put(store, o);
  if (store === 'jobs') upsert(S.jobs, o); else if (store === 'customers') upsert(S.customers, o); else if (store === 'staff') upsert(S.staff, o);
  else if (o.id === 'settings') S.settings = o;
  if (!quiet) FolderSync.schedule();
}
const saveSettings = () => save('meta', S.settings);

/* ========== Ghi ra thư mục trên máy (File System Access API) ========== */
const FolderSync = {
  supported: 'showDirectoryPicker' in window,
  handle: null, timer: null, last: null, written: new Set(), status: '',
  async init() { const m = await Store.get('meta', 'dir'); if (m && m.handle) this.handle = m.handle; this.last = (m && m.last) || null; },
  async pick() {
    try {
      const h = await window.showDirectoryPicker({ id: 'qlcv', mode: 'readwrite' });
      this.handle = h; await Store.put('meta', { id: 'dir', handle: h, last: null });
      const n = await this.loadFromFolder(); await this.syncNow();
      toast(n ? `Đã nạp ${n} mục từ thư mục và lưu xong` : 'Đã chọn thư mục. Dữ liệu sẽ tự lưu vào đây.');
      render();
    } catch (e) { if (e.name !== 'AbortError') toast('Không chọn được thư mục: ' + e.message); }
  },
  async perm(ask) {
    if (!this.handle) return false; const o = { mode: 'readwrite' };
    try { if (await this.handle.queryPermission(o) === 'granted') return true; if (ask && await this.handle.requestPermission(o) === 'granted') return true; } catch (e) {}
    return false;
  },
  schedule() { if (!this.handle) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.syncNow(false), 1200); },
  async writeFile(dir, name, data) { const fh = await dir.getFileHandle(name, { create: true }); const w = await fh.createWritable(); await w.write(data); await w.close(); },
  async syncNow(ask) {
    if (!(await this.perm(ask))) { this.status = 'cần cấp lại quyền'; return false; }
    try {
      const data = await exportData(false);
      const json = JSON.stringify(data, null, 1);
      await this.writeFile(this.handle, 'du_lieu.json', json);
      const bk = await this.handle.getDirectoryHandle('saoluu_hangngay', { create: true });
      await this.writeFile(bk, `du_lieu_${today()}.json`, json); // mỗi ngày 1 bản, không xóa bản cũ
      const pd = await this.handle.getDirectoryHandle('hinh_anh', { create: true });
      for (const id of await Store.keys('photos')) {
        if (this.written.has(id)) continue;
        try { await pd.getFileHandle(id + '.jpg'); this.written.add(id); continue; } catch (e) {}
        const p = await Store.get('photos', id); if (!p) continue;
        await this.writeFile(pd, id + '.jpg', await (await fetch(p.data)).blob()); this.written.add(id);
      }
      this.last = Date.now(); this.status = 'ok';
      await Store.put('meta', { id: 'dir', handle: this.handle, last: this.last });
      return true;
    } catch (e) { this.status = 'lỗi: ' + e.message; console.error(e); return false; }
  },
  async loadFromFolder() {
    let n = 0;
    try {
      const fh = await this.handle.getFileHandle('du_lieu.json');
      const data = JSON.parse(await (await fh.getFile()).text());
      n = await mergeData(data);
      let pd = null; try { pd = await this.handle.getDirectoryHandle('hinh_anh'); } catch (e) {}
      if (pd) {
        const have = new Set(await Store.keys('photos'));
        for (const j of S.jobs) for (const kind of ['before', 'after']) for (const id of (j.photos?.[kind] || [])) {
          if (have.has(id)) continue;
          try { const f = await (await pd.getFileHandle(id + '.jpg')).getFile(); await Store.put('photos', { id, jobId: j.id, kind, data: await blobToDataURL(f) }); n++; } catch (e) {}
        }
      }
    } catch (e) { /* thư mục mới, chưa có dữ liệu */ }
    return n;
  },
};

/* ========== Sao lưu / Nhập (dùng được mọi máy, kể cả iPhone) ========== */
async function exportData(withPhotos) {
  const d = { app: 'QuanLyCongViec', version: 1, exportedAt: new Date().toISOString(), jobs: S.jobs, customers: S.customers, staff: S.staff, settings: S.settings };
  if (withPhotos) d.photos = await Store.all('photos');
  return d;
}
async function mergeData(d) {
  if (!d || !Array.isArray(d.jobs)) throw new Error('File không đúng định dạng sao lưu của app');
  let n = 0;
  for (const [k, arr] of [['jobs', d.jobs], ['customers', d.customers || []], ['staff', d.staff || []]]) {
    const cur = S[k];
    for (const o of arr) { const x = cur.find(y => y.id === o.id); if (!x || (o.updatedAt || 0) > (x.updatedAt || 0)) { await Store.put(k, o); upsert(cur, o); n++; } }
  }
  if (d.photos) { const have = new Set(await Store.keys('photos')); for (const p of d.photos) if (!have.has(p.id)) { await Store.put('photos', p); n++; } }
  if (d.settings && (d.settings.updatedAt || 0) > (S.settings.updatedAt || 0)) { S.settings = Object.assign({}, DEF_SETTINGS, d.settings); await Store.put('meta', S.settings); }
  return n;
}
async function backupFile() {
  toast('Đang tạo file sao lưu…');
  const d = await exportData(true);
  const now = new Date();
  const name = `QuanLyCongViec_saoluu_${today()}_${pad(now.getHours())}${pad(now.getMinutes())}.json`;
  const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: name }); S.settings.lastBackup = Date.now(); saveSettings(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  S.settings.lastBackup = Date.now(); saveSettings(); toast('Đã lưu file ' + name + ' (thư mục Tải về)', 3500);
}
function importFile() {
  const inp = $('#jsonPick'); inp.value = '';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try { const n = await mergeData(JSON.parse(await f.text())); FolderSync.schedule(); toast(`Đã nhập ${n} mục (dữ liệu cũ được giữ nguyên)`, 3500); render(); }
    catch (e) { toast('Không nhập được: ' + e.message, 4000); }
  };
  inp.click();
}
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });

/* ========== Ảnh ========== */
function resizeImage(file, max = 1400, q = 0.78) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width: w, height: h } = img; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => rej(new Error('Ảnh không đọc được')); img.src = url;
  });
}
function addPhotos(jobId, kind) {
  const inp = $('#filePick'); inp.value = '';
  inp.onchange = async () => {
    const j = jobById(jobId); if (!j) return;
    j.photos = j.photos || { before: [], after: [] };
    toast('Đang lưu ảnh…');
    for (const f of inp.files) {
      try { const id = 'p' + uid(); await Store.put('photos', { id, jobId, kind, data: await resizeImage(f), at: Date.now() }); j.photos[kind].push(id); } catch (e) { toast(e.message); }
    }
    logJob(j, `Thêm ${inp.files.length} ảnh ${kind === 'before' ? 'trước khi làm' : 'sau khi hoàn thành'}`);
    await save('jobs', j); toast('Đã lưu ảnh'); render();
  };
  inp.click();
}
function hydratePhotos() {
  document.querySelectorAll('img[data-pid]').forEach(async im => { const p = await Store.get('photos', im.dataset.pid); if (p) im.src = p.data; });
}
async function viewPhoto(id, cap) { const p = await Store.get('photos', id); if (!p) return; $('#vimg').src = p.data; $('#vcap').textContent = cap || ''; $('#viewer').style.display = 'flex'; }

/* ========== Nghiệp vụ ========== */
const jobById = id => S.jobs.find(j => j.id === id);
const custById = id => S.customers.find(c => c.id === id);
const paid = j => (j.payments || []).reduce((a, p) => a + (p.amount || 0), 0);
const spent = j => (j.expenses || []).reduce((a, p) => a + (p.amount || 0), 0);
const remain = j => j.status === 'huy' ? 0 : Math.max(0, (j.price || 0) - paid(j));
const activeJobs = () => S.jobs.filter(j => j.status !== 'huy');
const byTime = (a, b) => ((a.date || '') + (a.time || '')).localeCompare((b.date || '') + (b.time || ''));
const isWaitPay = j => j.status === 'hoan_thanh' && remain(j) > 0;
const carryJobs = () => activeJobs().filter(j => j.date < today() && OPEN.includes(j.status));

/* Việc định kỳ: job.repeatMonths = số tháng lặp lại. Làm xong thì hạn lần sau = ngày xong + số tháng,
   app nhắc từ ngày 1 của tháng đến hạn. Các trường phụ: repeatDue (hạn đã dời), repeatNext (việc lần sau),
   repeatFrom (tạo từ lời nhắc), repeatSeen (tháng đã bấm "Đã xem"). */
const repeatDue = j => j.status === 'hoan_thanh' ? (j.repeatDue || addMonths(tsDay(j.checkOut) || j.date, j.repeatMonths)) : j.date;
function repeatItems() {
  const t = today(), ym = t.slice(0, 7), out = [];
  for (const j of activeJobs()) {
    if (!(j.repeatMonths > 0)) continue;
    const done = j.status === 'hoan_thanh';
    if (done) { const n = j.repeatNext && jobById(j.repeatNext); if (n && n.status !== 'huy') continue; }
    const due = repeatDue(j);
    const remind = due.slice(0, 7) <= ym && (done || (due > t && !j.repeatFrom && j.repeatSeen !== ym));
    out.push({ j, due, done, remind });
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
const repeatReminders = () => repeatItems().filter(x => x.remind);
function logJob(j, text) { j.log = j.log || []; j.log.push({ at: Date.now(), text }); }
function nextCode() {
  const p = 'CV' + today().slice(2).replace(/-/g, '');
  const n = S.jobs.filter(j => (j.code || '').startsWith(p)).length + 1;
  return p + '-' + pad(n);
}
function monthPays(ym) { const out = []; for (const j of S.jobs) for (const p of (j.payments || [])) if ((p.date || '').startsWith(ym)) out.push({ ...p, job: j }); return out.sort((a, b) => (b.date + (b.at || '')).localeCompare(a.date + (a.at || ''))); }
function monthExp(ym) { const out = []; for (const j of S.jobs) for (const p of (j.expenses || [])) if ((p.date || '').startsWith(ym)) out.push({ ...p, job: j }); return out.sort((a, b) => (b.date || '').localeCompare(a.date || '')); }
const sum = a => a.reduce((s, x) => s + (x.amount || 0), 0);
const hideM = v => S.settings.hideMoney ? '••••••' : money(v);

/* ========== Điều hướng ========== */
let route = [];
function go(h) { if (location.hash === h) render(); else location.hash = h; }
function back() { if (history.length > 1) history.back(); else go('#/'); }
window.addEventListener('hashchange', () => { closeSheet(); render(); window.scrollTo(0, 0); });

const TABS = [['#/', 'home', 'Trang chủ'], ['#/jobs', 'bag', 'Công việc'], ['#/more', 'users', 'Quản lý']];
function renderTabs(cur) {
  $('#tabbar').innerHTML = TABS.map(([h, ic, t]) => `<button class="${cur === h ? 'on' : ''}" onclick="go('${h}')">${I(ic)}<span>${t}</span></button>`).join('');
}
function setFab(fn) { const f = $('#fab'); if (fn) { f.innerHTML = I('plus'); f.onclick = fn; f.style.display = 'flex'; } else f.style.display = 'none'; }

function render() {
  route = (location.hash.replace(/^#\/?/, '') || '').split('/').map(decodeURIComponent);
  const [r, a] = route;
  document.body.classList.toggle('noTab', ['bienban', 'job', 'jobedit', 'cust', 'custedit', 'staffedit', 'cash', 'settings', 'storage', 'help', 'staffv', 'repeat'].includes(r));
  setFab(null);
  let html = '';
  try {
    switch (r) {
      case '': html = vHome(); renderTabs('#/'); break;
      case 'jobs': html = vJobs(a || 'all'); renderTabs('#/jobs'); setFab(() => go('#/jobedit/new')); break;
      case 'job': html = vJob(a); break;
      case 'jobedit': html = vJobEdit(a, route[2]); break;
      case 'customers': html = vCustomers(); renderTabs('#/more'); setFab(() => go('#/custedit/new')); break;
      case 'cust': html = vCust(a); break;
      case 'custedit': html = vCustEdit(a); break;
      case 'staff': html = vStaff(); renderTabs('#/more'); setFab(() => go('#/staffedit/new')); break;
      case 'staffv': html = vStaffView(a); break;
      case 'staffedit': html = vStaffEdit(a); break;
      case 'more': html = vMore(); renderTabs('#/more'); break;
      case 'repeat': html = vRepeat(); break;
      case 'cash': html = vCash(a); break;
      case 'settings': html = vSettings(); break;
      case 'storage': html = vStorage(); break;
      case 'help': html = vHelp(); break;
      case 'bienban': html = vBienBan(a); break;
      default: html = vHome(); renderTabs('#/');
    }
  } catch (e) { console.error(e); html = `<div class="empty">Có lỗi: ${esc(e.message)}</div>`; }
  $('#app').innerHTML = (DEMO ? '<div class="demo">Đang ở CHẾ ĐỘ XEM THỬ (dữ liệu mẫu). Vào Quản lý → Tắt xem thử để dùng thật.</div>' : '') + html;
  hydratePhotos();
}
const topbar = (title, right = '') => `<div class="topbar"><button class="ib" onclick="back()">${I('back')}</button><h1>${esc(title)}</h1>${right}</div>`;

/* ========== Nút "Cài app" ==========
   Chỉ hiện khi chưa cài. Android/Windows (Chrome, Edge): bấm là hiện hộp cài của trình duyệt.
   iPhone không cho web tự mở hộp cài nên hiện hướng dẫn từng bước. */
const UA = navigator.userAgent;
const IS_IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1); // iPad đời mới tự nhận là Mac
const IS_ANDROID = /Android/i.test(UA);
const IN_CHAT_APP = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(UA); // trình duyệt bên trong Zalo, Facebook… không cài được
let installEvt = null;
const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const canInstall = () => !DEMO && !isStandalone() && localStorage.getItem('qlcv_installed') !== '1';
const installRefresh = () => { if (['', 'more'].includes(route[0] || '')) render(); };
function markInstalled() { localStorage.setItem('qlcv_installed', '1'); installEvt = null; installRefresh(); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; localStorage.removeItem('qlcv_installed'); installRefresh(); }); // trình duyệt chỉ báo khi app chưa cài (hoặc đã gỡ)
window.addEventListener('appinstalled', () => { markInstalled(); closeSheet(); toast('Đã cài app. Mở bằng biểu tượng trên màn hình nhé!', 4000); });
if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(a => { if (a.length) markInstalled(); }).catch(() => {});
const installCard = () => canInstall() ? `<div class="card row" style="gap:12px"><div class="grow"><b>Cài app lên ${IS_IOS || IS_ANDROID ? 'điện thoại' : 'máy tính'}</b><div class="mu sm">Miễn phí, mở nhanh từ màn hình chính, dùng được khi mất mạng.</div></div><button class="btn" style="flex:none" onclick="installApp()">${I('down', 's')} Cài app</button></div>` : '';
async function installApp() {
  if (installEvt) {
    const e = installEvt; installEvt = null; // mỗi lần trình duyệt báo chỉ mở hộp cài được 1 lần
    await e.prompt(); const c = await e.userChoice;
    if (c.outcome !== 'accepted') installRefresh();
    return;
  }
  const steps = IN_CHAT_APP ? [`Bấm dấu ba chấm ở góc màn hình.`, `Chọn <b>${IS_IOS ? 'Mở bằng Safari' : 'Mở bằng Chrome'}</b> (hoặc "Mở bằng trình duyệt").`, 'Ở trang vừa mở, bấm lại nút <b>Cài app</b>.']
    : IS_IOS ? ['Mở trang này bằng <b>Safari</b>.', `Bấm nút <b>Chia sẻ</b> ${I('up', 's')} (ô vuông có mũi tên lên).`, 'Kéo xuống, chọn <b>Thêm vào MH chính</b>.', 'Bấm <b>Thêm</b>.']
    : IS_ANDROID ? ['Mở trang này bằng <b>Chrome</b>.', 'Bấm dấu <b>⋮</b> ở góc trên bên phải.', 'Chọn <b>Cài đặt ứng dụng</b> (hoặc "Thêm vào màn hình chính").', 'Bấm <b>Cài đặt</b>.']
    : ['Mở trang này bằng <b>Chrome</b> hoặc <b>Edge</b>.', 'Bấm biểu tượng cài đặt ở bên phải thanh địa chỉ.', 'Bấm <b>Cài đặt</b>.'];
  openSheet(`<h3>Cài app lên ${IS_IOS ? 'iPhone / iPad' : IS_ANDROID ? 'điện thoại Android' : 'máy tính'}</h3>
  ${steps.map((t, i) => `<div class="row" style="align-items:flex-start;margin:12px 0"><span class="badge" style="color:var(--or);border-color:var(--bd)">${i + 1}</span><div class="grow">${t}</div></div>`).join('')}
  <div class="mu sm">Xong thì mở app bằng biểu tượng QuanLyCongViec trên màn hình chính.${IS_IOS ? ' Trên iPhone, app đã cài có bộ nhớ riêng: nên cài trước rồi mới nhập dữ liệu.' : ''}</div>
  <button class="btn w" style="margin-top:14px" onclick="closeSheet()">Đã hiểu</button>`);
}

/* ========== Trang chủ ========== */
function jobCard(j) {
  const c = custById(j.customerId) || {};
  const times = j.checkIn
    ? `<span class="times"><span class="ok">${I('in', 's')}</span>${fmtDT(j.checkIn)}${j.checkOut ? ` → <span class="or">${I('out', 's')}</span>${fmtDT(j.checkOut)}` : ''}</span>`
    : `<span class="times">${I('clock', 's')} ${fmtDate(j.date).slice(0, 5)}${j.time ? ' ' + j.time : ''}</span>`;
  const r = remain(j);
  return `<div class="jcard" onclick="go('#/job/${j.id}')">
    <div class="row sb">${badge(j.status)}${times}</div>
    <div class="jtitle">${esc(j.title)}</div>
    ${j.address ? `<div class="li">${I('pin', 's')}<span>${esc(j.address)}</span></div>` : ''}
    <div class="li">${I('user', 's')}<span>${esc(c.name || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</span></div>
    ${j.device ? `<div class="li">${I('doc', 's')}<span>${esc(j.device)}</span></div>` : ''}
    ${j.repeatMonths ? `<div class="li">${I('repeat', 's')}<span>Định kỳ ${j.repeatMonths} tháng / lần</span></div>` : ''}
    <div class="jfoot"><span>${esc(j.staff || 'Chưa giao nhân viên')}</span>${j.price ? (r > 0 ? `<span class="tag">Còn thu ${hideM(r)}</span>` : `<span class="tag g">Đã thu đủ</span>`) : ''}</div>
  </div>`;
}
function vHome() {
  const t = today(), d = new Date(), h = d.getHours();
  const greet = h < 11 ? 'Chào buổi sáng,' : h < 13 ? 'Chào buổi trưa,' : h < 18 ? 'Chào buổi chiều,' : 'Chào buổi tối,';
  const act = activeJobs();
  const todays = act.filter(j => j.date === t).sort(byTime);
  const carry = carryJobs().sort(byTime);
  const due = repeatReminders();
  const ym = t.slice(0, 7);
  const daThu = sum(monthPays(ym)); const phaiThu = act.reduce((s, j) => s + remain(j), 0);
  const st = [
    ['Việc hôm nay', todays.length, 'cal', '#f97316', '#fff1e6', 'today'],
    ['Đang thực hiện', act.filter(j => j.status === 'dang_lam').length, 'wrench', '#3b82f6', '#eaf2ff', 'dang_lam'],
    ['Đã thực hiện', act.filter(j => j.status === 'cho_khach_duyet').length, 'clock', '#eab308', '#fef9e6', 'cho_khach_duyet'],
    ['Chờ làm', act.filter(j => j.status === 'cho_lam').length, 'card', '#a855f7', '#f5edff', 'cho_lam'],
    ['Hoàn thành hôm nay', act.filter(j => j.status === 'hoan_thanh' && tsDay(j.checkOut) === t).length, 'ok', '#22c55e', '#eafaf0', 'xong_hn'],
  ];
  return `
  <div class="hdr">
    <div class="ava" onclick="nameForm()">${initials(S.settings.owner)}</div>
    <div class="grow" onclick="nameForm()" style="cursor:pointer"><div class="hello">${greet}</div><div class="hname">${esc(S.settings.owner)} <span class="mu" style="font-size:14px;font-weight:400">${I('edit', 's')}</span></div><div class="mu sm">${WD[d.getDay()]}, ${fmtDate(t)}</div></div>
    <button class="bell" onclick="openBell()">${I('bell')}${carry.length + due.length ? `<span class="dot">${carry.length + due.length}</span>` : ''}</button>
  </div>
  ${installCard()}
  <div class="stats">${st.map((s, i) => `<button class="stat ${i === 4 ? 'full' : ''}" onclick="go('#/jobs/${s[5]}')"><div class="ic" style="background:${s[4]};color:${s[3]}">${I(s[2])}</div><div><div class="lb">${s[0]}</div><div class="nm">${s[1]}</div></div></button>`).join('')}</div>
  <div class="card">
    <div class="row sb"><div class="row"><b style="font-size:18px">Dòng tiền tháng ${d.getMonth() + 1}</b><button class="ib" onclick="toggleMoney()">${I(S.settings.hideMoney ? 'eyeoff' : 'eye')}</button></div><button class="lnk" onclick="go('#/cash')">Chi tiết</button></div>
    <div class="money3"><div><div class="lb">Đã thu</div><div class="v ok">${hideM(daThu)}</div></div><div><div class="lb">Phải thu</div><div class="v or">${hideM(phaiThu)}</div></div><div><div class="lb">Tổng</div><div class="v">${hideM(daThu + phaiThu)}</div></div></div>
  </div>
  ${due.length ? `<div class="sec"><h2 class="or">Nhắc việc định kỳ (${due.length})</h2><button class="lnk" onclick="go('#/repeat')">Xem tất cả</button></div>${due.slice(0, 5).map(repeatCard).join('')}` : ''}
  <div class="sec"><h2>Lịch làm hôm nay</h2><button class="lnk" onclick="go('#/jobs/all')">Xem tất cả</button></div>
  ${todays.length ? todays.map(jobCard).join('') : `<div class="card empty">Hôm nay chưa có lịch.<br><br><button class="btn" onclick="go('#/jobedit/new')">${I('plus')} Thêm việc</button>${!S.jobs.length && !DEMO ? `<br><br><button class="lnk" onclick="setDemo(true)">Hoặc xem thử với dữ liệu mẫu</button>` : ''}</div>`}
  ${carry.length ? `<div class="sec"><h2 class="rd">Việc tồn từ hôm trước (${carry.length})</h2></div>${carry.map(jobCard).join('')}` : ''}`;
}
function openBell() {
  const nc = carryJobs().length, nr = repeatReminders().length;
  if (!nr) return go('#/jobs/ton');
  if (!nc) return go('#/repeat');
  openSheet(`<h3>Nhắc việc</h3>
  <div class="item" onclick="go('#/repeat')"><div class="av2">${I('repeat')}</div><div class="grow"><b>Việc định kỳ đến hạn</b><div class="mu sm">${nr} việc</div></div>${I('right', 's')}</div>
  <div class="item" onclick="go('#/jobs/ton')"><div class="av2">${I('clock')}</div><div class="grow"><b>Việc tồn từ hôm trước</b><div class="mu sm">${nc} việc</div></div>${I('right', 's')}</div>`);
}
function nameForm() {
  openSheet(`<h3>Tên của bạn</h3><div class="mu sm">Tên này hiện ở lời chào trang chủ.</div>
  <input class="in" id="fName" style="margin-top:10px" value="${S.settings.owner === DEF_SETTINGS.owner ? '' : esc(S.settings.owner)}" placeholder="Nhập tên của bạn">
  <button class="btn w" style="margin-top:14px" onclick="saveName()">Lưu</button>`);
}
async function saveName() { const v = $('#fName').value.trim(); if (!v) return toast('Nhập tên'); S.settings.owner = v; await saveSettings(); closeSheet(); render(); }
function toggleMoney() { S.settings.hideMoney = !S.settings.hideMoney; saveSettings(); render(); }

/* ========== Việc định kỳ ========== */
function repeatCard({ j, due, done, remind }) {
  const c = custById(j.customerId) || {}, late = due < today();
  const last = done ? tsDay(j.checkOut) || j.date : '';
  return `<div class="card" style="margin:10px 0">
    <div onclick="go('#/job/${j.id}')" style="cursor:pointer">
    <div class="row sb"><span class="badge" style="color:var(--or);border-color:var(--bd)">${j.repeatMonths} tháng / lần</span><b class="sm ${remind && late ? 'rd' : ''}">${done ? 'Đến hạn' : 'Đã hẹn'} ${fmtDate(due)}</b></div>
    <div class="jtitle">${esc(j.title)}</div>
    <div class="li">${I('user', 's')}<span>${esc(c.name || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</span></div>
    ${j.address ? `<div class="li">${I('pin', 's')}<span>${esc(j.address)}</span></div>` : ''}
    ${last ? `<div class="li">${I('ok', 's')}<span>Lần trước: ${fmtDate(last)}</span></div>` : ''}</div>
    <div class="acts">
      ${done ? `<button class="btn full" onclick="go('#/jobedit/new/lap-${j.id}')">${I('plus', 's')} Tạo việc lần này</button>` : remind ? `<button class="btn full" onclick="repeatSeen('${j.id}')">${I('ok', 's')} Đã xem, không nhắc nữa</button>` : ''}
      ${c.phone ? `<a class="btn g" style="text-decoration:none" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${I('phone', 's')} Gọi khách</a>` : ''}
      <button class="btn o ${c.phone ? '' : 'full'}" onclick="repeatForm('${j.id}')">${I('cal', 's')} Lịch nhắc</button>
    </div></div>`;
}
// Bảng nhắc tự hiện mỗi khi mở app: việc định kỳ đến hạn, việc hẹn từ nay đến hết tháng này (tháng dương lịch), việc tồn
function remindGroups() {
  const t = today(), ym = t.slice(0, 7), rep = repeatReminders(), inRep = new Set(rep.map(x => x.j.id));
  const row = (j, date, label) => ({ j, date, label });
  return [
    ['Việc định kỳ đến hạn', rep.map(x => row(x.j, x.due, x.done ? 'Đến hạn' : 'Đã hẹn'))],
    [`Việc hẹn trong tháng ${+ym.slice(5)}`, activeJobs().filter(j => OPEN.includes(j.status) && j.date >= t && j.date.startsWith(ym) && !inRep.has(j.id)).sort(byTime).map(j => row(j, j.date, j.date === t ? 'Hôm nay' : 'Hẹn'))],
    ['Việc tồn từ hôm trước', carryJobs().sort(byTime).map(j => row(j, j.date, 'Hẹn'))],
  ].filter(g => g[1].length);
}
function remindPopup() {
  const gs = remindGroups(); if (!gs.length || $('#sheet').style.display === 'block') return;
  const total = gs.reduce((n, g) => n + g[1].length, 0);
  openSheet(`<h3>${I('bell')} Nhắc việc (${total})</h3><div class="mu sm">Bấm vào từng nhóm để mở hoặc thu gọn danh sách.</div>
  ${gs.map(([name, rows], i) => `<details class="rg" name="nhac" ${i ? '' : 'open'}><summary><b>${name} (${rows.length})</b>${I('right', 's')}</summary><div class="rgl">${rows.map(({ j, date, label }) => { const c = custById(j.customerId) || {};
    return `<div class="item" onclick="closeSheet();go('#/job/${j.id}')"><div class="grow"><b>${esc(j.title)}</b><div class="mu sm">${esc(c.name || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</div><div class="sm ${date < today() ? 'rd' : 'or'}">${label} ${fmtDate(date)}${j.status !== 'hoan_thanh' && j.time ? ' ' + esc(j.time) : ''}</div></div>${I('right', 's')}</div>`; }).join('')}</div></details>`).join('')}
  <button class="btn w" style="margin-top:14px" onclick="closeSheet()">Đóng</button>`);
}
// Điện thoại thường giữ app chạy nền: quay lại sau 30 phút hoặc sang ngày mới thì coi như mở app lần nữa
let hiddenAt = 0, hiddenDay = '';
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); hiddenDay = today(); return; }
  if (!hiddenAt || (Date.now() - hiddenAt < 30 * 60000 && hiddenDay === today())) return;
  hiddenAt = 0;
  if (['jobedit', 'custedit', 'staffedit', 'settings', 'bienban'].includes(route[0]) || $('#sheet').style.display === 'block') return; // đang nhập dở thì không chen ngang
  render(); remindPopup();
});
function vRepeat() {
  const all = repeatItems(), due = all.filter(x => x.remind), next = all.filter(x => !x.remind);
  return topbar('Việc định kỳ') + `
  <div class="mu sm" style="margin-top:12px">App nhắc từ ngày 1 của tháng đến hạn. Muốn đặt định kỳ: mở việc → Sửa → chọn "Lặp lại định kỳ".</div>
  <div class="sec"><h2 class="or">Đến hạn (${due.length})</h2></div>${due.map(repeatCard).join('') || '<div class="card empty">Tháng này chưa có việc nào đến hạn.</div>'}
  <div class="sec"><h2>Sắp tới (${next.length})</h2></div>${next.map(repeatCard).join('') || '<div class="card empty">Chưa có.</div>'}`;
}
async function repeatSeen(id) { const j = jobById(id); j.repeatSeen = today().slice(0, 7); await save('jobs', j); render(); }
function repeatForm(id) {
  const j = jobById(id), done = j.status === 'hoan_thanh', due = repeatDue(j);
  const ym = addMonths(today().slice(0, 7) + '-01', 1).slice(0, 7);
  openSheet(`<h3>Lịch nhắc định kỳ</h3><div class="mu sm">${esc(j.title)} · ${j.repeatMonths} tháng / lần · ${done ? 'đến hạn' : 'hẹn'} ${fmtDate(due)}</div>
  <label class="f">Báo cả khi không mở app</label><div class="mu sm">Thêm vào lịch điện thoại, máy sẽ tự báo 8 giờ sáng ngày 1 của tháng đến hạn.</div>
  <div class="two" style="margin-top:8px"><button class="btn" onclick="repeatGoogle('${id}')">Google Lịch</button><button class="btn o" onclick="repeatIcs('${id}')">Lịch iPhone / máy khác</button></div>
  ${done ? `<label class="f">Dời sang tháng khác</label><div class="two"><input class="in" type="month" id="fRM" min="${today().slice(0, 7)}" value="${due.slice(0, 7) > ym ? due.slice(0, 7) : ym}"><button class="btn o" onclick="repeatMove('${id}')">Dời lịch nhắc</button></div>` : ''}
  <button class="btn r w" style="margin-top:16px" onclick="repeatStop('${id}')">Dừng lặp lại</button>
  <div class="mu sm" style="margin-top:6px">Đã thêm vào lịch điện thoại thì khi dời hoặc dừng, anh chị tự sửa bên lịch đó.</div>`);
}
async function repeatMove(id) {
  const j = jobById(id), ym = $('#fRM').value; if (!/^\d{4}-\d{2}$/.test(ym)) return toast('Chọn tháng cần nhắc');
  j.repeatDue = ym + '-01'; logJob(j, `Dời lịch nhắc định kỳ sang tháng ${ym.split('-').reverse().join('/')}`);
  await save('jobs', j); closeSheet(); render(); toast('Đã dời lịch nhắc');
}
async function repeatStop(id) { const j = jobById(id); j.repeatMonths = 0; delete j.repeatDue; logJob(j, 'Dừng lặp lại định kỳ'); await save('jobs', j); closeSheet(); render(); toast('Đã dừng. Muốn lặp lại: Sửa việc → Lặp lại định kỳ', 3500); }
// Lần nhắc đầu trên lịch điện thoại: ngày 1 của tháng đến hạn; đã qua thì lấy kỳ sau
function repeatEvent(j) {
  const c = custById(j.customerId) || {}; let d = repeatDue(j).slice(0, 7) + '-01';
  while (d <= today()) d = addMonths(d, j.repeatMonths);
  return { day: d.replace(/-/g, ''), rule: `RRULE:FREQ=MONTHLY;INTERVAL=${j.repeatMonths}`, title: `Đến hạn: ${j.title}${c.name ? ' - ' + c.name : ''}`,
    info: [c.phone ? 'ĐT: ' + c.phone : '', j.address ? 'Địa chỉ: ' + j.address : '', 'Nhắc từ app QuanLyCongViec'].filter(Boolean).join('\n') };
}
function repeatGoogle(id) {
  const e = repeatEvent(jobById(id));
  window.open('https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: e.title, details: e.info, dates: `${e.day}T080000/${e.day}T083000`, recur: e.rule }), '_blank', 'noopener');
}
function icsText(id) {
  const e = repeatEvent(jobById(id)), x = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  // Chuẩn .ics: mỗi dòng tối đa 75 byte, dòng nối bắt đầu bằng dấu cách
  const fold = l => { let out = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QuanLyCongViec//VI', 'BEGIN:VEVENT', `UID:${id}@quanlycongviec`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${e.day}T080000`, `DTEND:${e.day}T083000`, e.rule, 'SUMMARY:' + x(e.title), 'DESCRIPTION:' + x(e.info), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(e.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
async function repeatIcs(id) {
  const name = 'NhacDinhKy.ics', blob = new Blob([icsText(id)], { type: 'text/calendar' });
  const file = new File([blob], name, { type: 'text/calendar' });
  if (/iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast('Đã tải file lịch. Mở file đó để thêm vào lịch.', 3500);
}

/* ========== Danh sách công việc ========== */
let jobQ = '';
const FILTERS = [['all', 'Tất cả'], ['today', 'Hôm nay'], ['ton', 'Việc tồn'], ['cho_lam', 'Chờ làm'], ['dang_lam', 'Đang thực hiện'], ['cho_khach_duyet', 'Đã thực hiện'], ['cho_lam_lai', 'Chờ làm lại'], ['cho_tt', 'Chờ thanh toán'], ['hoan_thanh', 'Hoàn thành'], ['xong_hn', 'Xong hôm nay'], ['huy', 'Đã hủy']];
function filterJobs(f) {
  const t = today(); let js = f === 'huy' ? S.jobs.filter(j => j.status === 'huy') : activeJobs();
  if (f === 'today') js = js.filter(j => j.date === t);
  else if (f === 'ton') js = carryJobs();
  else if (f === 'cho_tt') js = js.filter(isWaitPay);
  else if (f === 'xong_hn') js = js.filter(j => j.status === 'hoan_thanh' && tsDay(j.checkOut) === t);
  else if (ST[f] && f !== 'huy') js = js.filter(j => j.status === f);
  if (jobQ) { const q = jobQ.toLowerCase(); js = js.filter(j => [j.title, j.address, j.device, j.staff, j.code, custById(j.customerId)?.name, custById(j.customerId)?.phone].join(' ').toLowerCase().includes(q)); }
  return js;
}
function vJobs(f) {
  const js = filterJobs(f).sort((a, b) => byTime(b, a));
  const groups = {}; js.forEach(j => (groups[j.date] = groups[j.date] || []).push(j));
  return `<div class="topbar" style="padding-left:14px"><h1>Công việc</h1></div>
  <div class="search">${I('search', 's')}<input placeholder="Tìm tên việc, khách, SĐT, địa chỉ…" value="${esc(jobQ)}" oninput="jobQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const i=document.querySelector('.search input');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)"></div>
  <div class="chips">${FILTERS.map(([k, t]) => `<button class="chip ${k === f ? 'on' : ''}" onclick="go('#/jobs/${k}')">${t}</button>`).join('')}</div>
  ${js.length ? Object.keys(groups).sort().reverse().map(d => `<div class="dgroup">${d === today() ? 'Hôm nay · ' : ''}${WD[new Date(d + 'T00:00').getDay()]}, ${fmtDate(d)}</div>${groups[d].sort(byTime).map(jobCard).join('')}`).join('') : '<div class="empty">Không có việc nào.</div>'}`;
}

/* ========== Chi tiết công việc ========== */
function vJob(id) {
  const j = jobById(id); if (!j) return topbar('Không tìm thấy') + '<div class="empty">Việc này không còn.</div>';
  const c = custById(j.customerId) || {};
  j.photos = j.photos || { before: [], after: [] };
  const ph = kind => `<div class="pgrid">${j.photos[kind].map((p, i) => `<div class="ph" onclick="viewPhoto('${p}','${kind === 'before' ? 'Trước khi làm' : 'Sau khi hoàn thành'} ${i + 1}')"><img data-pid="${p}" alt=""></div>`).join('')}<button class="add" onclick="addPhotos('${j.id}','${kind}')">${I('cam')}Thêm ảnh</button></div>`;
  const r = remain(j);
  let acts = '';
  const s = j.status;
  if (s === 'cho_lam' || s === 'cho_lam_lai') acts += `<button class="btn full" onclick="jobAct('${id}','start')">${I('in')} Bắt đầu làm (ghi giờ vào)</button>`;
  if (s === 'dang_lam') acts += `<button class="btn g full" onclick="jobAct('${id}','done')">${I('ok')} Hoàn thành (ghi giờ ra)</button><button class="btn y" onclick="jobAct('${id}','approve')">Đã thực hiện</button><button class="btn r" onclick="jobAct('${id}','later')">${I('repeat', 's')} Chưa xong</button>`;
  if (s === 'cho_khach_duyet') acts += `<button class="btn" onclick="jobAct('${id}','resume')">Khách đã duyệt, làm tiếp</button><button class="btn r" onclick="jobAct('${id}','later')">Hẹn ngày khác</button>`;
  if (s === 'hoan_thanh') acts += `<button class="btn full" onclick="go('#/bienban/${id}')">${I('doc')} Phiếu dịch vụ</button><button class="btn o full" onclick="jobAct('${id}','reopen')">Mở lại việc (phát sinh thêm)</button>`;
  if (s === 'huy') acts += `<button class="btn o full" onclick="jobAct('${id}','restore')">Khôi phục việc</button>`;
  return topbar(j.title, `<button class="ib" onclick="go('#/jobedit/${id}')">${I('edit')}</button>`) + `
  <div class="card">
    <div class="row sb">${badge(s)}<span class="mu sm">${esc(j.code || '')}</span></div>
    <div class="kv" style="margin-top:8px"><div class="k">Ngày hẹn</div><div class="v">${WD[new Date(j.date + 'T00:00').getDay()]}, ${fmtDate(j.date)} ${esc(j.time || '')}</div></div>
    ${j.checkIn ? `<div class="kv"><div class="k">Giờ vào → ra</div><div class="v">${fmtDT(j.checkIn)}${j.checkOut ? ' → ' + fmtDT(j.checkOut) : ' → (đang thực hiện)'}</div></div>` : ''}
    <div class="kv"><div class="k">Khách hàng</div><div class="v"><a href="#/cust/${c.id}">${esc(c.name || '')}</a></div></div>
    ${c.phone ? `<div class="kv"><div class="k">Điện thoại</div><div class="v row sb"><span>${esc(c.phone)}</span><a class="btn g" style="padding:6px 12px" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${I('phone', 's')} Gọi</a></div></div>` : ''}
    ${j.address ? `<div class="kv"><div class="k">Địa chỉ</div><div class="v">${esc(j.address)}<br><a class="or sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.address)}">Mở bản đồ chỉ đường</a></div></div>` : ''}
    <div class="kv"><div class="k">Nhân viên</div><div class="v">${esc(j.staff || '—')}</div></div>
    ${j.repeatMonths ? `<div class="kv"><div class="k">Định kỳ</div><div class="v row sb"><span>${j.repeatMonths} tháng / lần${s === 'hoan_thanh' ? (jobById(j.repeatNext) && jobById(j.repeatNext).status !== 'huy' ? `<br><a class="or sm" href="#/job/${j.repeatNext}">Đã tạo việc lần sau</a>` : `<br><span class="mu sm">Đến hạn ${fmtDate(repeatDue(j))}, nhắc từ 01/${fmtDate(repeatDue(j)).slice(3)}</span>`) : ''}</span><button class="lnk" onclick="repeatForm('${id}')">Lịch nhắc</button></div></div>` : ''}
    <div class="acts">${acts}</div>
  </div>
  <div class="card">
    <div class="note"><b>Tình trạng thiết bị / Công việc thực hiện</b>${esc(j.device || '—').replace(/\n/g, '<br>')}</div>
    <div class="note"><b>Kết quả thực hiện</b>${esc(j.result || '(chưa ghi)').replace(/\n/g, '<br>')}</div>
    ${j.note ? `<div class="note" style="border-color:#9ca3af;background:#f9fafb"><b style="color:#4b5563">Ghi chú</b>${esc(j.note).replace(/\n/g, '<br>')}</div>` : ''}
  </div>
  <div class="card"><b>Ảnh trước khi làm (${j.photos.before.length})</b>${ph('before')}
    <div style="height:14px"></div><b>Ảnh sau khi hoàn thành (${j.photos.after.length})</b>${ph('after')}</div>
  <div class="card">
    <div class="row sb"><b>Tiền của việc này</b><button class="lnk" onclick="editPrice('${id}')">Sửa giá</button></div>
    <div class="money3"><div><div class="lb">Giá</div><div class="v">${money(j.price)}</div></div><div><div class="lb">Đã thu</div><div class="v ok">${money(paid(j))}</div></div><div><div class="lb">Còn phải thu</div><div class="v ${r ? 'rd' : ''}">${money(r)}</div></div></div>
    ${(j.payments || []).map(p => `<div class="mline"><span>${fmtDate(p.date)} · ${esc(p.method || '')}${p.note ? ' · ' + esc(p.note) : ''}</span><b class="ok">+${money(p.amount)}</b></div>`).join('')}
    ${(j.expenses || []).map(p => `<div class="mline"><span>${fmtDate(p.date)} · Chi: ${esc(p.note || '')}</span><b class="rd">−${money(p.amount)}</b></div>`).join('')}
    <div class="acts"><button class="btn g" onclick="payForm('${id}')">${I('plus', 's')} Ghi thu tiền</button><button class="btn o" onclick="expForm('${id}')">${I('plus', 's')} Ghi chi phí</button></div>
  </div>
  <div class="card"><div class="row sb"><b>Nhật ký công việc</b><button class="lnk" onclick="logForm('${id}')">+ Ghi nhật ký</button></div>
    <div class="tl">${(j.log || []).slice().reverse().map(e => `<div class="e"><div class="mu sm">${fmtFull(e.at)}</div>${esc(e.text)}</div>`).join('') || '<div class="mu">Chưa có.</div>'}</div></div>
  <div style="text-align:center;margin:10px 0 30px">${s !== 'huy' && s !== 'hoan_thanh' ? `<button class="lnk" style="color:#6b7280" onclick="jobAct('${id}','cancel')">Hủy việc này (vẫn lưu lại, khôi phục được)</button><br>` : ''}<button class="lnk" style="color:var(--rd)" onclick="delJobForm('${id}')">${I('edit', 's')} Xóa việc này vĩnh viễn</button></div>`;
}
function delJobForm(id) {
  const j = jobById(id); if (!j) return;
  const np = (j.photos?.before?.length || 0) + (j.photos?.after?.length || 0);
  openSheet(`<h3 class="rd">Xóa việc này?</h3><div><b>${esc(j.title)}</b><br><span class="mu sm">${esc(custById(j.customerId)?.name || '')} · ${fmtDate(j.date)}</span></div>
  <div class="note" style="border-color:var(--rd);background:#fef2f2;margin-top:10px"><b style="color:var(--rd)">Xóa là mất hẳn, không khôi phục được</b>Mất luôn ${np} ảnh, ${(j.payments || []).length} khoản thu (${money(paid(j))}), ${(j.expenses || []).length} khoản chi và nhật ký của việc này. Số liệu dòng tiền sẽ giảm theo.${FolderSync.handle ? '<br>File ảnh đã ghi trong thư mục máy và các bản saoluu_hangngay không bị app xóa.' : ''}</div>
  <div class="two" style="margin-top:14px"><button class="btn o" onclick="closeSheet()">Không xóa</button><button class="btn r" onclick="delJob('${id}')">Xóa vĩnh viễn</button></div>`);
}
async function delJob(id) {
  const j = jobById(id); if (!j) return;
  for (const k of ['before', 'after']) for (const pid of (j.photos?.[k] || [])) await Store.del('photos', pid);
  await Store.del('jobs', id); S.jobs = S.jobs.filter(x => x.id !== id);
  FolderSync.schedule(); closeSheet(); toast('Đã xóa việc'); location.replace('#/jobs/all');
}
async function jobAct(id, act) {
  const j = jobById(id); if (!j) return;
  const now = Date.now();
  if (act === 'start') { j.checkIn = now; j.checkOut = null; j.status = 'dang_lam'; logJob(j, 'Bắt đầu làm'); }
  else if (act === 'done') {
    return openSheet(`<h3>Hoàn thành việc</h3><label class="f">Kết quả thực hiện</label><textarea class="in" id="fRes" placeholder="Kết quả sau khi làm xong">${esc(j.result || '')}</textarea>
      <div class="mu sm" style="margin-top:8px">Giờ ra sẽ ghi là ${fmtDT(now)}. Nhớ thêm ảnh "sau khi hoàn thành".</div>
      <button class="btn g w" style="margin-top:14px" onclick="doneJob('${id}')">Xác nhận hoàn thành</button>`);
  }
  else if (act === 'approve') { j.status = 'cho_khach_duyet'; logJob(j, 'Chuyển sang Đã thực hiện'); }
  else if (act === 'resume') { j.status = 'dang_lam'; if (!j.checkIn) j.checkIn = now; logJob(j, 'Khách đã duyệt, làm tiếp'); }
  else if (act === 'later') {
    return openSheet(`<h3>Chưa xong – hẹn làm lại</h3><label class="f">Lý do chưa xong / việc đã làm được</label><textarea class="in" id="fWhy" placeholder="Lý do chưa xong và việc đã làm được"></textarea>
      <div class="two"><div><label class="f">Hẹn ngày</label><input class="in" type="date" id="fD" value="${addDays(today(), 1)}"></div><div><label class="f">Giờ</label><input class="in" type="time" id="fT" value="${esc(j.time || '08:00')}"></div></div>
      <button class="btn w" style="margin-top:14px" onclick="laterJob('${id}')">Chuyển sang Chờ làm lại</button>`);
  }
  else if (act === 'reopen') { j.status = 'dang_lam'; j.checkIn = now; j.checkOut = null; logJob(j, 'Mở lại việc'); }
  else if (act === 'cancel') { if (!confirm('Hủy việc này? Việc vẫn được lưu trong mục "Đã hủy" và khôi phục được.')) return; j.status = 'huy'; logJob(j, 'Hủy việc'); }
  else if (act === 'restore') { j.status = 'cho_lam'; logJob(j, 'Khôi phục việc'); }
  await save('jobs', j); render();
}
async function doneJob(id) { const j = jobById(id); delete j.repeatDue; j.result = $('#fRes').value.trim(); j.checkOut = Date.now(); j.status = 'hoan_thanh'; logJob(j, 'Hoàn thành' + (j.result ? ': ' + j.result : '')); await save('jobs', j); closeSheet(); render(); toast('Đã hoàn thành. Xem Phiếu dịch vụ ở nút cam.'); }
async function laterJob(id) {
  const j = jobById(id); const why = $('#fWhy').value.trim(); const d = $('#fD').value || addDays(today(), 1);
  if (j.checkIn && !j.checkOut) j.checkOut = Date.now();
  j.visits = j.visits || []; if (j.checkIn) j.visits.push({ in: j.checkIn, out: j.checkOut });
  j.status = 'cho_lam_lai'; j.date = d; j.time = $('#fT').value; j.checkIn = null; j.checkOut = null;
  logJob(j, `Chưa xong${why ? ': ' + why : ''}. Hẹn làm lại ${fmtDate(d)} ${j.time || ''}`);
  await save('jobs', j); closeSheet(); render(); toast('Đã chuyển sang Chờ làm lại ngày ' + fmtDate(d));
}
function payForm(id) {
  const j = jobById(id);
  openSheet(`<h3>Ghi thu tiền</h3><div class="mu sm">${esc(j.title)} · còn phải thu ${money(remain(j))}</div>
  <label class="f">Số tiền</label><input class="in" id="fAmt" inputmode="numeric" value="${numStr(remain(j))}" oninput="moneyInput(this)">
  <div class="two"><div><label class="f">Ngày thu</label><input class="in" type="date" id="fD" value="${today()}"></div>
  <div><label class="f">Hình thức</label><select class="in" id="fM"><option>Tiền mặt</option><option>Chuyển khoản</option></select></div></div>
  <label class="f">Ghi chú</label><input class="in" id="fN" placeholder="Ghi chú thêm về khoản thu này">
  <button class="btn g w" style="margin-top:14px" onclick="savePay('${id}')">Lưu khoản thu</button>`);
}
async function savePay(id) {
  const j = jobById(id); const amount = parseMoney($('#fAmt').value); if (!amount) return toast('Nhập số tiền');
  j.payments = j.payments || []; j.payments.push({ id: uid(), amount, date: $('#fD').value || today(), method: $('#fM').value, note: $('#fN').value.trim(), at: Date.now() });
  logJob(j, `Thu ${money(amount)} (${$('#fM').value})`); await save('jobs', j); closeSheet(); render(); toast('Đã ghi thu ' + money(amount));
}
function expForm(id) {
  openSheet(`<h3>Ghi chi phí cho việc này</h3>
  <label class="f">Số tiền</label><input class="in" id="fAmt" inputmode="numeric" placeholder="Số tiền đã chi" oninput="moneyInput(this)">
  <label class="f">Nội dung chi</label><input class="in" id="fN" placeholder="Khoản đã chi (vật tư, xăng xe, thợ phụ…)">
  <label class="f">Ngày</label><input class="in" type="date" id="fD" value="${today()}">
  <button class="btn w" style="margin-top:14px" onclick="saveExp('${id}')">Lưu khoản chi</button>`);
}
async function saveExp(id) {
  const j = jobById(id); const amount = parseMoney($('#fAmt').value); if (!amount) return toast('Nhập số tiền');
  j.expenses = j.expenses || []; j.expenses.push({ id: uid(), amount, date: $('#fD').value || today(), note: $('#fN').value.trim(), at: Date.now() });
  logJob(j, `Chi ${money(amount)}: ${$('#fN').value.trim()}`); await save('jobs', j); closeSheet(); render();
}
function editPrice(id) {
  const j = jobById(id);
  openSheet(`<h3>Giá / tổng tiền của việc</h3><label class="f">Số tiền (đồng)</label><input class="in" id="fAmt" inputmode="numeric" value="${numStr(j.price)}" oninput="moneyInput(this)">
  <button class="btn w" style="margin-top:14px" onclick="savePrice('${id}')">Lưu</button>`);
}
async function savePrice(id) { const j = jobById(id); const v = parseMoney($('#fAmt').value); logJob(j, `Đổi giá: ${money(j.price)} → ${money(v)}`); j.price = v; await save('jobs', j); closeSheet(); render(); }
function logForm(id) { openSheet(`<h3>Ghi nhật ký</h3><textarea class="in" id="fL" placeholder="Ghi việc đã làm hôm nay và việc phát sinh"></textarea><button class="btn w" style="margin-top:14px" onclick="saveLog('${id}')">Lưu</button>`); }
async function saveLog(id) { const j = jobById(id); const t = $('#fL').value.trim(); if (!t) return; logJob(j, t); await save('jobs', j); closeSheet(); render(); }

/* ========== Thêm / sửa công việc ========== */
function vJobEdit(id, custId) {
  const isNew = id === 'new';
  const old = isNew && (custId || '').startsWith('lap-') ? jobById(custId.slice(4)) : null; // tạo từ lời nhắc định kỳ: điền sẵn theo lần trước
  const j = old ? { title: old.title, customerId: old.customerId, address: old.address, staff: old.staff, device: old.device, note: old.note, price: old.price, warrantyMonths: old.warrantyMonths, repeatMonths: old.repeatMonths,
    status: 'cho_lam', time: '', date: repeatDue(old) > today() ? repeatDue(old) : today() }
    : isNew ? { date: today(), time: '', status: 'cho_lam', warrantyMonths: S.settings.warrantyMonths, customerId: custId || '' } : jobById(id);
  if (!j) return topbar('Không tìm thấy');
  const c = custById(j.customerId) || {};
  return topbar(isNew ? 'Thêm công việc' : 'Sửa công việc') + `
  <div class="card">
  <label class="f">Tên công việc *</label><input class="in" id="eTitle" list="dlTitle" value="${esc(j.title || '')}" placeholder="Tên ngắn gọn của việc cần làm">
  <datalist id="dlTitle">${[...new Set([...S.jobs.map(x => x.title), ...JOB_TITLES])].map(t => `<option value="${esc(t)}">`).join('')}</datalist>
  <label class="f">Tên khách hàng *</label><input class="in" id="eCust" list="dlCust" value="${esc(c.name || '')}" placeholder="Nhập thông tin KH (gõ tên để chọn khách cũ)" onchange="pickCust(this.value)">
  <datalist id="dlCust">${S.customers.map(x => `<option value="${esc(x.name)}">${esc(x.phone || '')}</option>`).join('')}</datalist>
  <label class="f">Số điện thoại khách</label><input class="in" id="ePhone" type="tel" placeholder="Số điện thoại của khách" value="${esc(c.phone || '')}">
  <label class="f">Địa chỉ làm việc</label><input class="in" id="eAddr" placeholder="Địa chỉ nơi làm việc" value="${esc(j.address || c.address || '')}">
  <div class="two"><div><label class="f">Ngày thực hiện</label><input class="in" type="date" id="eDate" value="${esc(j.date)}"></div><div><label class="f">Giờ hẹn</label><input class="in" type="time" id="eTime" value="${esc(j.time || '')}"></div></div>
  <label class="f">Lặp lại định kỳ</label><select class="in" id="eRep"><option value="0">Không lặp lại</option>${[...new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24, j.repeatMonths || 1])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === j.repeatMonths ? 'selected' : ''}>${n} tháng / lần</option>`).join('')}</select>
  <div class="mu sm" style="margin-top:4px">Ví dụ vệ sinh máy lạnh 3 tháng / lần: làm xong, app tự nhắc từ đầu tháng đến hạn lần sau.</div>
  <label class="f">Nhân viên phụ trách</label><input class="in" id="eStaff" list="dlStaff" placeholder="Tên người phụ trách việc này" value="${esc(j.staff || '')}">
  <datalist id="dlStaff">${S.staff.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
  <label class="f">Tình trạng thiết bị / Công việc thực hiện</label><textarea class="in" id="eDev" placeholder="Công việc đang thực hiện gồm …">${esc(j.device || '')}</textarea>
  <label class="f">Kết quả thực hiện</label><textarea class="in" id="eRes" placeholder="Kết quả sau khi làm xong">${esc(j.result || '')}</textarea>
  <label class="f">Ghi chú</label><textarea class="in" id="eNote" placeholder="Ghi chú thêm nếu có">${esc(j.note || '')}</textarea>
  <div class="two"><div><label class="f">Giá / tổng tiền</label><input class="in" id="ePrice" placeholder="Số tiền thỏa thuận với khách" inputmode="numeric" value="${numStr(j.price)}" oninput="moneyInput(this)"></div>
  <div><label class="f">Bảo hành (tháng)</label><input class="in" id="eWar" type="number" min="0" value="${esc(j.warrantyMonths ?? 3)}"></div></div>
  ${isNew ? '' : `<label class="f">Trạng thái</label><select class="in" id="eSt">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${k === j.status ? 'selected' : ''}>${v.t}</option>`).join('')}</select>`}
  <button class="btn w" style="margin-top:16px" onclick="saveJob('${isNew ? 'new' : j.id}')">Lưu công việc</button>
  </div>`;
}
function pickCust(name) { const c = S.customers.find(x => x.name.toLowerCase() === name.trim().toLowerCase()); if (c) { $('#ePhone').value = c.phone || ''; if (!$('#eAddr').value) $('#eAddr').value = c.address || ''; } }
async function saveJob(id) {
  const title = $('#eTitle').value.trim(), cname = $('#eCust').value.trim();
  if (!title || !cname) return toast('Cần nhập tên công việc và tên khách');
  const phone = $('#ePhone').value.trim(), addr = $('#eAddr').value.trim();
  let c = S.customers.find(x => x.name.toLowerCase() === cname.toLowerCase() && (!phone || !x.phone || x.phone === phone));
  if (!c) { c = { id: 'c' + uid(), name: cname, phone, address: addr }; await save('customers', c, true); }
  else if ((phone && c.phone !== phone) || (!c.address && addr)) { if (phone) c.phone = phone; if (!c.address) c.address = addr; await save('customers', c, true); }
  const isNew = id === 'new';
  const j = isNew ? { id: 'j' + uid(), code: nextCode(), status: 'cho_lam', photos: { before: [], after: [] }, payments: [], expenses: [], log: [] } : jobById(id);
  Object.assign(j, { title, customerId: c.id, address: addr, date: $('#eDate').value || today(), time: $('#eTime').value, staff: $('#eStaff').value.trim(),
    device: $('#eDev').value.trim(), result: $('#eRes').value.trim(), note: $('#eNote').value.trim(), price: parseMoney($('#ePrice').value), warrantyMonths: +$('#eWar').value || 0 });
  const rep = +$('#eRep').value || 0; if (rep !== (j.repeatMonths || 0)) { j.repeatMonths = rep; delete j.repeatDue; }
  const old = isNew && (route[2] || '').startsWith('lap-') ? jobById(route[2].slice(4)) : null;
  if (old) { j.repeatFrom = old.id; old.repeatNext = j.id; }
  const st = $('#eSt'); if (st && st.value !== j.status) { logJob(j, `Đổi trạng thái: ${ST[j.status].t} → ${ST[st.value].t}`); j.status = st.value; }
  if (isNew) logJob(j, 'Tạo việc, hẹn ' + fmtDate(j.date) + ' ' + (j.time || ''));
  const sname = j.staff; if (sname && !S.staff.find(x => x.name.toLowerCase() === sname.toLowerCase())) await save('staff', { id: 's' + uid(), name: sname, phone: '' }, true);
  await save('jobs', j); if (old) await save('jobs', old, true);
  toast('Đã lưu'); location.replace('#/job/' + j.id);
}

/* ========== Khách hàng ========== */
let custQ = '';
function vCustomers() {
  let cs = S.customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  if (custQ) { const q = custQ.toLowerCase(); cs = cs.filter(c => [c.name, c.phone, c.address].join(' ').toLowerCase().includes(q)); }
  return `${topbar('Khách hàng (' + S.customers.length + ')')}
  <div class="search">${I('search', 's')}<input placeholder="Tìm tên, SĐT, địa chỉ…" value="${esc(custQ)}" oninput="custQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const i=document.querySelector('.search input');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)"></div>
  ${cs.map(c => { const js = activeJobs().filter(j => j.customerId === c.id); const no = js.reduce((s, j) => s + remain(j), 0);
    return `<div class="item" onclick="go('#/cust/${c.id}')"><div class="av2">${initials(c.name)}</div><div class="grow"><b>${esc(c.name)}</b><div class="mu sm">${esc(c.phone || '')}${c.address ? ' · ' + esc(c.address) : ''}</div><div class="sm">${js.length} việc${no ? ` · <span class="rd">nợ ${hideM(no)}</span>` : ''}</div></div>${I('right', 's')}</div>`; }).join('') || '<div class="empty">Chưa có khách hàng. Khách sẽ tự thêm khi tạo công việc.</div>'}`;
}
function vCust(id) {
  const c = custById(id); if (!c) return topbar('Không tìm thấy');
  const js = S.jobs.filter(j => j.customerId === id).sort((a, b) => byTime(b, a));
  const tong = js.filter(j => j.status !== 'huy').reduce((s, j) => s + paid(j), 0), no = js.reduce((s, j) => s + remain(j), 0);
  return topbar(c.name, `<button class="ib" onclick="go('#/custedit/${id}')">${I('edit')}</button>`) + `
  <div class="card"><div class="kv"><div class="k">Điện thoại</div><div class="v row sb"><span>${esc(c.phone || '—')}</span>${c.phone ? `<a class="btn g" style="padding:6px 12px" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${I('phone', 's')} Gọi</a>` : ''}</div></div>
  <div class="kv"><div class="k">Địa chỉ</div><div class="v">${esc(c.address || '—')}</div></div>
  ${c.note ? `<div class="kv"><div class="k">Ghi chú</div><div class="v">${esc(c.note)}</div></div>` : ''}
  <div class="money3"><div><div class="lb">Số việc</div><div class="v">${js.length}</div></div><div><div class="lb">Đã trả</div><div class="v ok">${hideM(tong)}</div></div><div><div class="lb">Còn nợ</div><div class="v rd">${hideM(no)}</div></div></div>
  <button class="btn w" style="margin-top:12px" onclick="go('#/jobedit/new/${id}')">${I('plus')} Tạo việc cho khách này</button></div>
  <div class="sec"><h2>Lịch sử công việc</h2></div>${js.map(jobCard).join('') || '<div class="empty">Chưa có việc.</div>'}`;
}
function vCustEdit(id) {
  const c = id === 'new' ? {} : custById(id) || {};
  return topbar(id === 'new' ? 'Thêm khách hàng' : 'Sửa khách hàng') + `<div class="card">
  <label class="f">Tên khách *</label><input class="in" id="cN" placeholder="Tên khách hàng" value="${esc(c.name || '')}">
  <label class="f">Số điện thoại</label><input class="in" id="cP" type="tel" placeholder="Số điện thoại khách" value="${esc(c.phone || '')}">
  <label class="f">Địa chỉ</label><input class="in" id="cA" placeholder="Địa chỉ khách" value="${esc(c.address || '')}">
  <label class="f">Ghi chú</label><textarea class="in" id="cNo" placeholder="Ghi chú về khách (nếu có)">${esc(c.note || '')}</textarea>
  <button class="btn w" style="margin-top:16px" onclick="saveCust('${id}')">Lưu</button></div>`;
}
async function saveCust(id) {
  const name = $('#cN').value.trim(); if (!name) return toast('Nhập tên khách');
  const c = id === 'new' ? { id: 'c' + uid() } : custById(id);
  Object.assign(c, { name, phone: $('#cP').value.trim(), address: $('#cA').value.trim(), note: $('#cNo').value.trim() });
  await save('customers', c); location.replace('#/cust/' + c.id);
}

/* ========== Nhân viên ========== */
function vStaff() {
  const t = today(), ym = t.slice(0, 7);
  return `${topbar('Nhân viên (' + S.staff.length + ')')}
  ${S.staff.filter(s => !s.off).concat(S.staff.filter(s => s.off)).map(s => { const js = activeJobs().filter(j => (j.staff || '').toLowerCase() === s.name.toLowerCase());
    return `<div class="item" onclick="go('#/staffv/${s.id}')" style="${s.off ? 'opacity:.55' : ''}"><div class="av2">${initials(s.name)}</div><div class="grow"><b>${esc(s.name)}</b>${s.off ? ' <span class="mu sm">(đã nghỉ)</span>' : ''}<div class="mu sm">${esc(s.phone || '')}${s.role ? ' · ' + esc(s.role) : ''}</div>
    <div class="sm">Hôm nay: ${js.filter(j => j.date === t).length} việc · Tháng này xong: ${js.filter(j => j.status === 'hoan_thanh' && tsDay(j.checkOut).startsWith(ym)).length}</div></div>${I('right', 's')}</div>`; }).join('') || '<div class="empty">Chưa có nhân viên. Bấm nút + để thêm.</div>'}`;
}
function vStaffView(id) {
  const s = S.staff.find(x => x.id === id); if (!s) return topbar('Không tìm thấy');
  const js = S.jobs.filter(j => (j.staff || '').toLowerCase() === s.name.toLowerCase()).sort((a, b) => byTime(b, a));
  return topbar(s.name, `<button class="ib" onclick="go('#/staffedit/${id}')">${I('edit')}</button>`) + `<div class="card">
  <div class="kv"><div class="k">Điện thoại</div><div class="v row sb"><span>${esc(s.phone || '—')}</span>${s.phone ? `<a class="btn g" style="padding:6px 12px" href="tel:${esc(s.phone)}">${I('phone', 's')} Gọi</a>` : ''}</div></div>
  <div class="kv"><div class="k">Vai trò</div><div class="v">${esc(s.role || '—')}</div></div></div>
  <div class="sec"><h2>Công việc đã giao (${js.length})</h2></div>${js.map(jobCard).join('') || '<div class="empty">Chưa có.</div>'}`;
}
function vStaffEdit(id) {
  const s = id === 'new' ? {} : S.staff.find(x => x.id === id) || {};
  return topbar(id === 'new' ? 'Thêm nhân viên' : 'Sửa nhân viên') + `<div class="card">
  <label class="f">Họ tên *</label><input class="in" id="sN" placeholder="Họ tên nhân viên" value="${esc(s.name || '')}">
  <label class="f">Số điện thoại</label><input class="in" id="sP" type="tel" placeholder="Số điện thoại nhân viên" value="${esc(s.phone || '')}">
  <label class="f">Vai trò</label><input class="in" id="sR" value="${esc(s.role || '')}" placeholder="Thợ chính hoặc thợ phụ">
  ${id === 'new' ? '' : `<label class="f"><input type="checkbox" id="sO" ${s.off ? 'checked' : ''}> Đã nghỉ làm (vẫn giữ lịch sử)</label>`}
  <button class="btn w" style="margin-top:16px" onclick="saveStaff('${id}')">Lưu</button></div>`;
}
async function saveStaff(id) {
  const name = $('#sN').value.trim(); if (!name) return toast('Nhập họ tên');
  const s = id === 'new' ? { id: 's' + uid() } : S.staff.find(x => x.id === id);
  const old = s.name;
  Object.assign(s, { name, phone: $('#sP').value.trim(), role: $('#sR').value.trim(), off: $('#sO') ? $('#sO').checked : false });
  if (old && old !== name) for (const j of S.jobs.filter(j => j.staff === old)) { j.staff = name; await save('jobs', j, true); }
  await save('staff', s); location.replace('#/staffv/' + s.id);
}

/* ========== Thêm / Dòng tiền / Cài đặt ========== */
function vMore() {
  const fs = FolderSync;
  const store = fs.handle ? `Đang lưu vào thư mục "${esc(fs.handle.name)}"${fs.last ? ' · lần cuối ' + fmtDT(fs.last) : ''}` : 'Lưu trong bộ nhớ app trên máy';
  const items = [['#/customers', 'users', 'Khách hàng', `${S.customers.length} khách`], ['#/staff', 'ucheck', 'Nhân viên', `${S.staff.length} nhân viên`], ['#/repeat', 'repeat', 'Việc định kỳ', `${repeatReminders().length} việc đến hạn · ${repeatItems().length} việc đang theo dõi`], ['#/cash', 'coin', 'Dòng tiền thu chi', 'Đã thu hôm nay, trong tháng, còn phải thu'], ['#/storage', 'folder', 'Lưu trữ & sao lưu', store],
    ['#/settings', 'gear', 'Thông tin cửa hàng', 'Tên, SĐT, bảo hành in trên phiếu dịch vụ'], ['#/help', 'doc', 'Hướng dẫn sử dụng', 'Cài lên điện thoại, cách lưu dữ liệu']];
  return `<div class="topbar" style="padding-left:14px"><h1>Quản lý</h1></div>
  ${installCard()}
  ${items.map(([h, ic, t, d]) => `<div class="item" onclick="go('${h}')"><div class="av2">${I(ic)}</div><div class="grow"><b>${t}</b><div class="mu sm">${d}</div></div>${I('right', 's')}</div>`).join('')}
  <div class="item" onclick="setDemo(${!DEMO})"><div class="av2">${I('eye')}</div><div class="grow"><b>${DEMO ? 'Tắt xem thử, về dữ liệu thật' : 'Xem thử với dữ liệu mẫu'}</b><div class="mu sm">Dữ liệu mẫu để riêng, không lẫn vào dữ liệu thật</div></div></div>
  <div class="mu sm" style="text-align:center;margin-top:20px">QuanLyCongViec · phiên bản ${APP_VER}</div>`;
}
function vCash(ymArg) {
  const t = today(); const ym = ymArg || t.slice(0, 7);
  const pays = monthPays(ym), exps = monthExp(ym);
  const thuHn = sum(monthPays(t.slice(0, 7)).filter(p => p.date === t));
  const thuT = sum(pays), chiT = sum(exps);
  const owe = activeJobs().filter(j => remain(j) > 0).sort(byTime);
  const phaiThu = owe.reduce((s, j) => s + remain(j), 0);
  const byDay = {}; pays.forEach(p => byDay[p.date] = (byDay[p.date] || 0) + p.amount);
  const [y, m] = ym.split('-');
  return topbar('Dòng tiền thu chi') + `
  <div class="row" style="margin-top:12px"><span class="b">Tháng</span><input class="in" type="month" value="${ym}" style="width:auto" onchange="go('#/cash/'+this.value)"></div>
  <div class="stats">
    <div class="stat"><div><div class="lb">Đã thu hôm nay</div><div class="nm ok">${money(thuHn)}</div></div></div>
    <div class="stat"><div><div class="lb">Đã thu tháng ${+m}</div><div class="nm ok">${money(thuT)}</div></div></div>
    <div class="stat"><div><div class="lb">Chi tháng ${+m}</div><div class="nm rd">${money(chiT)}</div></div></div>
    <div class="stat"><div><div class="lb">Còn lại (thu − chi)</div><div class="nm">${money(thuT - chiT)}</div></div></div>
    <div class="stat full"><div><div class="lb">Còn phải thu (việc chưa xong / khách chưa trả)</div><div class="nm or">${money(phaiThu)}</div></div></div>
  </div>
  <div class="sec"><h2>Còn phải thu (${owe.length})</h2></div>
  <div class="card">${owe.map(j => `<div class="mline" onclick="go('#/job/${j.id}')" style="cursor:pointer"><span>${esc(j.title)}<br><span class="mu sm">${esc(custById(j.customerId)?.name || '')} · ${fmtDate(j.date)} · ${ST[j.status].t}</span></span><b class="or">${money(remain(j))}</b></div>`).join('') || '<div class="mu">Không còn khoản nào.</div>'}</div>
  <div class="sec"><h2>Thu theo ngày – tháng ${+m}/${y}</h2></div>
  <div class="card">${Object.keys(byDay).sort().reverse().map(d => `<div class="mline"><span>${WD[new Date(d + 'T00:00').getDay()]}, ${fmtDate(d)}</span><b class="ok">${money(byDay[d])}</b></div>`).join('') || '<div class="mu">Chưa có khoản thu.</div>'}</div>
  <div class="sec"><h2>Chi tiết các khoản thu</h2></div>
  <div class="card">${pays.map(p => `<div class="mline" onclick="go('#/job/${p.job.id}')" style="cursor:pointer"><span>${fmtDate(p.date)} · ${esc(p.job.title)}<br><span class="mu sm">${esc(custById(p.job.customerId)?.name || '')} · ${esc(p.method || '')}</span></span><b class="ok">+${money(p.amount)}</b></div>`).join('') || '<div class="mu">Chưa có.</div>'}</div>
  <div class="sec"><h2>Các khoản chi</h2></div>
  <div class="card" style="margin-bottom:30px">${exps.map(p => `<div class="mline" onclick="go('#/job/${p.job.id}')" style="cursor:pointer"><span>${fmtDate(p.date)} · ${esc(p.note || '')}<br><span class="mu sm">${esc(p.job.title)}</span></span><b class="rd">−${money(p.amount)}</b></div>`).join('') || '<div class="mu">Chưa có.</div>'}</div>`;
}
function vSettings() {
  const s = S.settings;
  return topbar('Thông tin cửa hàng') + `<div class="card">
  <label class="f">Tên của bạn (hiện ở lời chào)</label><input class="in" id="gO" placeholder="Tên của bạn" value="${esc(s.owner)}">
  <label class="f">Tên công ty / cửa hàng (in trên phiếu dịch vụ, sửa được ngay trên phiếu)</label><input class="in" id="gC" placeholder="Tên công ty hoặc cửa hàng" value="${esc(s.company)}">
  <label class="f">Số điện thoại hỗ trợ</label><input class="in" id="gP" type="tel" placeholder="Số điện thoại để khách liên hệ" value="${esc(s.phone)}">
  <label class="f">Địa chỉ</label><input class="in" id="gA" placeholder="Địa chỉ công ty hoặc cửa hàng" value="${esc(s.address)}">
  <label class="f">Bảo hành mặc định (tháng)</label><input class="in" id="gW" type="number" value="${esc(s.warrantyMonths)}">
  <label class="f">Điều kiện bảo hành (mỗi dòng 1 ý)</label><textarea class="in" id="gT" rows="4">${esc(s.warrantyTerms)}</textarea>
  <button class="btn w" style="margin-top:16px" onclick="saveSet()">Lưu</button></div>`;
}
async function saveSet() {
  Object.assign(S.settings, { owner: $('#gO').value.trim() || 'Chủ cửa hàng', company: $('#gC').value.trim(), phone: $('#gP').value.trim(), address: $('#gA').value.trim(), warrantyMonths: +$('#gW').value || 0, warrantyTerms: $('#gT').value });
  await saveSettings(); toast('Đã lưu'); back();
}
function vStorage() {
  const fs = FolderSync;
  const folderBox = fs.supported ? `
    <div class="card"><b>1. Lưu thẳng vào thư mục trên máy</b>
    <div class="mu sm" style="margin:6px 0 10px">Máy tính (Chrome/Edge) chọn 1 thư mục, ví dụ "Documents/QuanLyCongViec". App tự ghi <b>du_lieu.json</b>, ảnh vào <b>hinh_anh/</b>, mỗi ngày 1 bản vào <b>saoluu_hangngay/</b>. App không bao giờ xóa file trong thư mục.</div>
    ${fs.handle ? `<div class="note"><b>Đang dùng thư mục</b>${esc(fs.handle.name)}${fs.last ? ' · lưu lần cuối ' + fmtFull(fs.last) : ''}${fs.status && fs.status !== 'ok' ? `<br><span class="rd">${esc(fs.status)}</span>` : ''}</div>
      <div class="acts"><button class="btn" onclick="syncBtn()">Lưu ngay</button><button class="btn o" onclick="FolderSync.pick()">Đổi thư mục</button></div>`
      : `<button class="btn w" onclick="FolderSync.pick()">${I('folder')} Chọn thư mục lưu dữ liệu</button>`}</div>`
    : `<div class="card"><b>1. Dữ liệu đang lưu ngay trong điện thoại</b><div class="mu sm" style="margin-top:6px">Trình duyệt trên điện thoại này không cho app tự ghi vào thư mục, nên dữ liệu nằm trong bộ nhớ riêng của app (vẫn offline, không cần mạng). Để có file trong thư mục máy, dùng nút <b>Sao lưu ra file</b> bên dưới, nên làm cuối mỗi ngày.</div></div>`;
  return topbar('Lưu trữ & sao lưu') + folderBox + `
  <div class="card"><b>2. Sao lưu ra 1 file (kèm ảnh)</b>
  <div class="mu sm" style="margin:6px 0 10px">Tạo file .json chứa toàn bộ việc, khách, nhân viên, tiền và ảnh. Trên điện thoại sẽ hiện bảng chia sẻ: chọn "Lưu vào Tệp" / Google Drive / Zalo. ${S.settings.lastBackup ? 'Lần sao lưu gần nhất: ' + fmtFull(S.settings.lastBackup) : 'Chưa sao lưu lần nào.'}</div>
  <button class="btn w" onclick="backupFile()">${I('down')} Sao lưu ra file</button></div>
  <div class="card"><b>3. Nhập dữ liệu từ file sao lưu</b>
  <div class="mu sm" style="margin:6px 0 10px">Dùng khi đổi máy. Nhập sẽ <b>gộp thêm</b>, không xóa dữ liệu đang có; mục nào trùng thì giữ bản mới hơn.</div>
  <button class="btn o w" onclick="importFile()">${I('up')} Chọn file để nhập</button></div>
  <div class="card mu sm">Thống kê: ${S.jobs.length} việc · ${S.customers.length} khách · ${S.staff.length} nhân viên.<br>Lưu online (đồng bộ nhiều máy) sẽ làm ở bước sau.</div>`;
}
async function syncBtn() { const ok = await FolderSync.syncNow(true); toast(ok ? 'Đã lưu vào thư mục' : 'Chưa lưu được: ' + FolderSync.status); render(); }
function vHelp() {
  return topbar('Hướng dẫn') + `<div class="card">
  <b>Cài app lên điện thoại</b>
  <p>Cách nhanh nhất: bấm nút <b>Cài app</b> ở Trang chủ (chỉ hiện khi chưa cài). Hoặc làm tay:</p>
  <p><b>Android (Chrome):</b> mở link app → bấm ⋮ góc trên → "Thêm vào màn hình chính" / "Cài đặt ứng dụng".<br>
  <b>iPhone (Safari):</b> mở link → nút Chia sẻ (ô vuông có mũi tên) → "Thêm vào MH chính".</p>
  <p>Sau lần mở đầu, app chạy được cả khi không có mạng.</p>
  <b>Quy trình 1 việc</b>
  <p>1. Bấm + ở tab Công việc để tạo việc (khách mới tự lưu vào danh bạ).<br>2. Tới nơi: "Bắt đầu làm" để ghi giờ vào, chụp ảnh trước khi làm.<br>3. Xong: "Hoàn thành" ghi giờ ra, chụp ảnh sau, ghi thu tiền.<br>4. Chưa xong: "Chưa xong" → chọn ngày hẹn, việc sang trạng thái Chờ làm lại và hiện ở lịch ngày đó.<br>5. Bấm "Phiếu dịch vụ" để gửi khách (In / Lưu PDF hoặc Chia sẻ).</p>
  <b>Việc định kỳ</b>
  <p>Khi tạo hoặc sửa việc, chọn "Lặp lại định kỳ" (ví dụ 3 tháng / lần). Làm xong, app tính hạn lần sau và nhắc từ ngày 1 của tháng đến hạn. Mỗi khi mở app, bảng nhắc liệt kê việc định kỳ đến hạn, việc hẹn trong tháng và việc tồn. Muốn điện thoại báo cả khi không mở app: bấm "Lịch nhắc" → thêm vào lịch điện thoại.</p>
  <b>Dữ liệu</b><p>Tất cả lưu trên máy, không cần mạng. Nhớ sao lưu ra file thường xuyên (Quản lý → Lưu trữ & sao lưu).</p></div>`;
}
function setDemo(on) {
  if (on) localStorage.setItem('qlcv_demo', '1'); else localStorage.removeItem('qlcv_demo');
  location.hash = '#/'; location.reload();
}

/* ========== Phiếu dịch vụ ========== */
function vBienBan(id) {
  const j = jobById(id); if (!j) return topbar('Không tìm thấy');
  const c = custById(j.customerId) || {}, s = S.settings;
  j.photos = j.photos || { before: [], after: [] };
  const start = j.checkOut || Date.now(); const end = new Date(start); end.setMonth(end.getMonth() + (j.warrantyMonths || 0));
  const valid = end.getTime() > Date.now();
  let n = 0;
  const figs = (arr, cap) => arr.map(p => `<figure onclick="viewPhoto('${p}')"><img data-pid="${p}" alt=""><figcaption>${++n}. ${cap}</figcaption></figure>`).join('');
  const total = j.photos.before.length + j.photos.after.length;
  return `<div class="topbar noprint"><button class="ib" onclick="back()">${I('back')}</button><h1>Phiếu dịch vụ</h1>
    <button class="ib" onclick="shareBB('${id}')">${I('share')}</button><button class="ib" onclick="window.print()">${I('print')}</button></div>
  <div class="mu sm noprint" style="margin-top:8px">Bấm biểu tượng máy in → chọn "Lưu dưới dạng PDF" để gửi khách qua Zalo.</div>
  <div class="bb">
    <div class="bbhead"><div class="co" onclick="companyForm()" style="cursor:pointer">${esc(s.company)} <span class="noprint mu" style="font-weight:400">${I('edit', 's')}</span></div><div class="mu sm">${esc(s.address)}${s.phone ? ' · ĐT: ' + esc(s.phone) : ''}</div></div>
    <div class="bbtitle">PHIẾU DỊCH VỤ</div><div class="bbsub">Mã phiếu: ${esc(j.code || j.id)} · Ngày ${fmtDate(tsDay(j.checkOut) || j.date)}</div>
    <h2>THÔNG TIN CÔNG VIỆC</h2>
    <div class="kv"><div class="k">Công việc</div><div class="v b">${esc(j.title)}</div></div>
    <div class="kv"><div class="k">Khách hàng</div><div class="v">${esc(c.name || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</div></div>
    <div class="kv"><div class="k">Địa chỉ</div><div class="v">${esc(j.address || '')}</div></div>
    <div class="kv"><div class="k">Thời gian</div><div class="v">${j.checkIn ? fmtFull(j.checkIn) : fmtDate(j.date)}${j.checkOut ? ' → ' + fmtFull(j.checkOut) : ''}</div></div>
    <div class="kv"><div class="k">Kỹ thuật viên</div><div class="v">${esc(j.staff || '')}</div></div>
    <div class="note"><b>Công việc thực hiện</b>${esc(j.device || '—').replace(/\n/g, '<br>')}</div>
    <div class="note"><b>Kết quả thực hiện</b>${esc(j.result || '—').replace(/\n/g, '<br>')}</div>
    <h2>HÌNH ẢNH CÔNG VIỆC (${total})</h2>
    ${j.photos.before.length ? `<div class="bbsub2">Hiện trạng trước khi làm</div><div class="bbph">${figs(j.photos.before, 'Hiện trạng trước khi làm')}</div>` : ''}
    ${j.photos.after.length ? `<div class="bbsub2">Sau khi hoàn thành</div><div class="bbph">${figs(j.photos.after, 'Sau khi hoàn thành')}</div>` : ''}
    ${total ? '' : '<div class="mu sm">Chưa có ảnh.</div>'}
    ${j.price ? `<h2>CHI PHÍ</h2><div class="kv"><div class="k">Tổng tiền</div><div class="v b">${money(j.price)}</div></div><div class="kv"><div class="k">Đã thanh toán</div><div class="v">${money(paid(j))}</div></div><div class="kv"><div class="k">Còn lại</div><div class="v">${money(remain(j))}</div></div>` : ''}
    ${j.warrantyMonths ? `<h2>THÔNG TIN BẢO HÀNH</h2>
    <div class="bh"><div class="l">BẢO HÀNH<br>${j.warrantyMonths} THÁNG</div><div class="m"><div class="mu">Thời gian bảo hành</div><b>${fmtFull(start)} → ${fmtFull(end.getTime())}</b><div class="${valid ? 'or' : 'rd'} b">${valid ? 'Còn hiệu lực' : 'Hết hiệu lực'}</div>
    <div style="margin-top:6px">${esc(s.warrantyTerms).split('\n').filter(Boolean).map(x => '✓ ' + x).join('<br>')}</div></div></div>` : ''}
    <div class="sign"><b>Đại diện khách hàng</b><b>Người thực hiện</b>
      <div class="sg">${j.signs?.customer ? `<img src="${j.signs.customer}" alt="">` : ''}</div><div class="sg">${j.signs?.staff ? `<img src="${j.signs.staff}" alt="">` : ''}</div>
      <span>${esc(c.name || '')}</span><span>${esc(j.staff || '')}</span>
      <button class="btn o noprint" style="margin-top:6px" onclick="signForm('${id}','customer')">${I('edit', 's')} ${j.signs?.customer ? 'Ký lại' : 'Khách ký'}</button><button class="btn o noprint" style="margin-top:6px" onclick="signForm('${id}','staff')">${I('edit', 's')} ${j.signs?.staff ? 'Ký lại' : 'Thợ ký'}</button></div>
    <h2>LIÊN HỆ HỖ TRỢ VÀ BẢO HÀNH</h2>
    <div class="note"><b style="font-size:15px">${esc(s.company)}</b>Khi cần hỗ trợ hoặc bảo hành, vui lòng liên hệ và cung cấp mã phiếu ${esc(j.code || '')}.${s.phone ? ' ĐT: <b style="display:inline;color:inherit">' + esc(s.phone) + '</b>' : ''}</div>
  </div>`;
}
function companyForm() {
  openSheet(`<h3>Tên công ty / cửa hàng</h3><div class="mu sm">Tên này in trên đầu mọi phiếu dịch vụ.</div>
  <input class="in" id="fCo" style="margin-top:10px" value="${esc(S.settings.company === DEF_SETTINGS.company ? '' : S.settings.company)}" placeholder="Nhập tên công ty hoặc cửa hàng">
  <button class="btn w" style="margin-top:14px" onclick="saveCompany()">Lưu</button>`);
}
async function saveCompany() { const v = $('#fCo').value.trim(); if (!v) return toast('Nhập tên'); S.settings.company = v; await saveSettings(); closeSheet(); render(); }
let padDrawn = false;
function signForm(id, who) {
  const j = jobById(id); const name = who === 'customer' ? (custById(j.customerId)?.name || 'Khách hàng') : (j.staff || 'Người thực hiện');
  openSheet(`<h3>${who === 'customer' ? 'Khách hàng ký' : 'Người thực hiện ký'}</h3><div class="mu sm">${esc(name)} · dùng ngón tay vẽ chữ ký vào khung</div>
  <canvas id="pad" style="margin-top:10px"></canvas>
  <div class="two" style="margin-top:12px"><button class="btn o" onclick="padClear()">Xóa nét vẽ</button><button class="btn" onclick="padSave('${id}','${who}')">Lưu chữ ký</button></div>`);
  const c = $('#pad'), r = c.getBoundingClientRect(), k = 2; c.width = r.width * k; c.height = r.height * k;
  const x = c.getContext('2d'); x.scale(k, k); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0b2a5b'; padDrawn = false;
  let down = false, lx = 0, ly = 0;
  const pt = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = e => { down = true; [lx, ly] = pt(e); c.setPointerCapture(e.pointerId); x.beginPath(); x.arc(lx, ly, 1.2, 0, 6.3); x.fillStyle = '#0b2a5b'; x.fill(); padDrawn = true; };
  c.onpointermove = e => { if (!down) return; const [px, py] = pt(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(px, py); x.stroke(); lx = px; ly = py; };
  c.onpointerup = c.onpointercancel = () => { down = false; };
}
function padClear() { const c = $('#pad'); c.getContext('2d').clearRect(0, 0, c.width, c.height); padDrawn = false; }
async function padSave(id, who) {
  if (!padDrawn) return toast('Chưa có chữ ký');
  const j = jobById(id); j.signs = j.signs || {}; j.signs[who] = $('#pad').toDataURL('image/png');
  logJob(j, `${who === 'customer' ? 'Khách hàng' : 'Người thực hiện'} ký phiếu dịch vụ`);
  await save('jobs', j); closeSheet(); render(); toast('Đã lưu chữ ký');
}
async function shareBB(id) {
  const j = jobById(id), c = custById(j.customerId) || {}, s = S.settings;
  const txt = `PHIẾU DỊCH VỤ ${j.code}\n${s.company}\nCông việc: ${j.title}\nKhách: ${c.name || ''} ${c.phone || ''}\nĐịa chỉ: ${j.address || ''}\nThời gian: ${fmtFull(j.checkIn)} → ${fmtFull(j.checkOut)}\nCông việc thực hiện: ${j.device || ''}\nKết quả: ${j.result || ''}\nBảo hành: ${j.warrantyMonths || 0} tháng\nLiên hệ: ${s.phone || ''}`;
  if (navigator.share) { try { await navigator.share({ title: 'Phiếu dịch vụ ' + j.code, text: txt }); } catch (e) {} }
  else { try { await navigator.clipboard.writeText(txt); toast('Đã chép nội dung, dán vào Zalo để gửi'); } catch (e) { toast('Dùng nút In → Lưu PDF để gửi'); } }
}

/* ========== Bảng trượt (sheet) ========== */
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheet').style.display = 'block'; $('#sheetBg').style.display = 'block'; const f = $('#sheet .in'); if (f && !/Android|iPhone/i.test(navigator.userAgent)) f.focus(); }
function closeSheet() { $('#sheet').style.display = 'none'; $('#sheetBg').style.display = 'none'; }

/* ========== Dữ liệu mẫu (chỉ ở chế độ xem thử) ========== */
async function seedDemo() {
  if (!DEMO || S.jobs.length) return;
  const t = today(), y = addDays(t, -1);
  Object.assign(S.settings, { owner: 'Long Nguyễn', company: 'Công ty TNHH Long Nguyễn Professional', phone: '0396 793 866', address: 'Cần Thơ' }); await Store.put('meta', S.settings);
  const st = [{ id: 's1', name: 'Nguyễn Hữu Trí', phone: '0901 111 222', role: 'Thợ chính' }, { id: 's2', name: 'Trần Văn Tâm', phone: '0902 333 444', role: 'Thợ phụ' }];
  const cs = [{ id: 'c1', name: 'Anh Thái Tốt', phone: '0912 345 678', address: 'Lý Thái Tổ, Hưng Phú, Cần Thơ' }, { id: 'c2', name: 'Chị Lan', phone: '0987 654 321', address: '30/4, Ninh Kiều, Cần Thơ' }, { id: 'c3', name: 'Quán cơm Hai Lúa', phone: '0939 000 111', address: 'Trần Hưng Đạo, Ninh Kiều, Cần Thơ' }];
  const at = (d, hm) => new Date(d + 'T' + hm).getTime();
  const js = [
    { id: 'j1', code: 'CV-MAU-01', title: 'Sửa nghẹt đường ống', customerId: 'c1', address: cs[0].address, date: t, time: '15:30', staff: 'Nguyễn Hữu Trí', device: 'Thông từ phễu dưới cầu thang, qua 2 T, phía trước nhà bị nghẹt. Nội soi tìm hầm cầu.', result: 'Hút thấy ống thông hầm. Bệt cầu thoát tốt.', status: 'hoan_thanh', checkIn: at(t, '15:52'), checkOut: at(t, '16:40'), price: 1500000, warrantyMonths: 3, payments: [{ id: 'p1', amount: 1500000, date: t, method: 'Chuyển khoản' }], expenses: [{ id: 'e1', amount: 120000, date: t, note: 'Mua co nối PVC' }], log: [{ at: at(t, '15:52'), text: 'Bắt đầu làm' }, { at: at(t, '16:40'), text: 'Hoàn thành' }] },
    { id: 'j2', code: 'CV-MAU-02', title: 'Thông tắc bồn rửa', customerId: 'c2', address: cs[1].address, date: t, time: '09:00', staff: 'Trần Văn Tâm', device: 'Bồn rửa chén thoát chậm, có mùi.', status: 'dang_lam', checkIn: at(t, '09:10'), price: 500000, warrantyMonths: 1, payments: [], expenses: [], log: [{ at: at(t, '09:10'), text: 'Bắt đầu làm' }] },
    { id: 'j3', code: 'CV-MAU-03', title: 'Nội soi đường ống', customerId: 'c3', address: cs[2].address, date: t, time: '17:00', staff: 'Nguyễn Hữu Trí', device: 'Nước tràn ngược ở hố ga bếp.', status: 'cho_lam', price: 2000000, warrantyMonths: 3, payments: [], expenses: [], log: [] },
    { id: 'j4', code: 'CV-MAU-04', title: 'Sửa ống nước rò rỉ', customerId: 'c2', address: cs[1].address, date: y, time: '14:00', staff: 'Trần Văn Tâm', device: 'Rò rỉ ống âm tường nhà tắm.', result: 'Đã đục tìm chỗ rò, chờ khô keo.', status: 'cho_lam_lai', price: 1200000, warrantyMonths: 6, payments: [{ id: 'p2', amount: 600000, date: y, method: 'Tiền mặt', note: 'Trả trước 50%' }], expenses: [], log: [{ at: at(y, '16:00'), text: 'Chưa xong: chờ khô keo. Hẹn làm lại ' + fmtDate(t) }] },
  ];
  const q = addMonths(t, -3); // việc định kỳ mẫu, đến hạn đúng tháng này
  js.push({ id: 'j5', code: 'CV-MAU-05', title: 'Vệ sinh máy lạnh', customerId: 'c3', address: cs[2].address, date: q, time: '08:00', staff: 'Trần Văn Tâm', device: 'Vệ sinh 3 máy lạnh treo tường.', result: 'Máy chạy lạnh tốt.', status: 'hoan_thanh', checkIn: at(q, '08:05'), checkOut: at(q, '10:00'), price: 600000, warrantyMonths: 0, repeatMonths: 3, payments: [{ id: 'p3', amount: 600000, date: q, method: 'Tiền mặt' }], expenses: [], log: [{ at: at(q, '10:00'), text: 'Hoàn thành' }] });
  js[3].date = t; // việc chưa xong hôm qua, hẹn lại hôm nay
  for (const x of st) await save('staff', x, true); for (const x of cs) await save('customers', x, true); for (const x of js) { x.photos = { before: [], after: [] }; await save('jobs', x, true); }
}

/* ========== Khởi động ========== */
(async function start() {
  try {
    await Store.open(); await loadAll(); await FolderSync.init(); await seedDemo();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    render();
    if (!DEMO && S.settings.owner === DEF_SETTINGS.owner && !S.jobs.length) nameForm();
    else remindPopup();
    if (FolderSync.handle) FolderSync.syncNow(false);
  } catch (e) { $('#app').innerHTML = `<div class="empty">Không mở được bộ nhớ của app: ${esc(e.message)}<br>Hãy mở bằng Chrome hoặc Safari (không dùng chế độ ẩn danh).</div>`; }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
