// Giao diện nhân viên (Bảng 7, Chapter 4)
const T = () => App.state;
const PR = (sku) => DB.product(sku);
const MODS = {
  dashboard: ['chart', 'Dashboard & báo cáo'], products: ['box', 'Sản phẩm'], inventory: ['warehouse', 'Kho & hạn dùng'], recipes: ['book', 'Công thức & thực đơn'],
  orders: ['receipt', 'Đơn hàng & chia đợt'], payments: ['card', 'Thanh toán & đối soát'], crm: ['users', 'Khách hàng (CRM)'], promos: ['ticket', 'Khuyến mãi & nội dung'],
  push: ['bell', 'Thông báo đẩy'], care: ['chat', 'CSKH & đánh giá'], settings: ['gear', 'Cấu hình hệ thống'], audit: ['list', 'Nhật ký chỉnh sửa'],
};
const ROLES = {
  super: { name: 'Super Admin', user: 'admin', mods: Object.keys(MODS) },
  product: { name: 'Sản phẩm & Nội dung', user: 'linh.nguyen', mods: ['dashboard', 'products', 'inventory', 'recipes', 'promos'] },
  ops: { name: 'Vận hành đơn', user: 'tuan.pham', mods: ['dashboard', 'orders', 'inventory'] },
  marketing: { name: 'Marketing', user: 'mai.tran', mods: ['dashboard', 'promos', 'push', 'crm'] },
  cs: { name: 'Chăm sóc khách hàng', user: 'hoa.le', mods: ['care', 'crm', 'orders'] },
  accountant: { name: 'Kế toán online', user: 'nam.vo', mods: ['dashboard', 'payments', 'orders'] },
};
const STAFF_PASS = 'organica@2026'; // shortcut: kiểm tra trong trình duyệt, ai xem mã nguồn cũng thấy; có máy chủ thì chuyển sang đó
const role = () => ROLES[T().role] || { name: 'Chưa có vai trò', mods: [] };
const can = (m) => role().mods.includes(m);
const log = (action) => { DB.data.audit.unshift({ t: new Date().toISOString(), user: T().user, role: role().name, action }); };
const today = () => localDate();
const LABELS = ['USDA Organic', 'EU Organic', 'Canh tác hữu cơ', 'Thu hái tự nhiên', 'Đặc sản vùng cao'];
const val = (id) => $('#' + id)?.value ?? '';
const kpi = (k, v, d = '', neg) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div>${d ? `<div class="d ${neg ? 'neg' : ''}">${d}</div>` : ''}</div>`;
const statusPill = (s, map = ORDER_STATUS) => `<span class="status ${s}">${map[s] || s}</span>`;
const csv = (rows) => '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
const reserved = (sku) => DB.data.orders.filter((o) => !o.cancelled).reduce((s, o) => s + deliveryLines(o).reduce((t, ls, i) => t + (o.deliveries[i].cancelled || o.deliveries[i].status === 'delivered' ? 0 : ls.find((l) => l.sku === sku)?.qty || 0), 0), 0);
const daysLeft = (d) => Math.round((new Date(d + 'T00:00:00Z') - new Date(today() + 'T00:00:00Z')) / 864e5);
// Hủy một đợt: trả hàng về kho, trừ tiền hàng của đợt khỏi tổng đơn và thu lại điểm đã cộng cho phần đó, giữ nguyên phí giao và giảm giá. Trả về số tiền đã trừ.
// Đợt cuối cùng còn lại thì cả đơn bị hủy: không trừ, để phần tiền còn lại được hoàn trọn như khi hủy đơn.
function dropDelivery(o, no) {
  const i = o.deliveries.findIndex((x) => x.no === +no); const d = o.deliveries[i]; d.cancelled = true; d.cancelledAt = new Date().toISOString(); DB.restock(o);
  if (o.deliveries.every((x) => x.cancelled)) { o.cancelled = true; o.staffCancelled = d.cancelledAt; DB.undoPoints(o); return 0; }
  d.refund = Math.min(o.total, deliveryLines(o)[i].reduce((t, l) => t + l.total, 0));
  d.refundDue = o.pay.status === 'paid' && d.refund > 0; // khách đã trả tiền thì kế toán phải hoàn phần này
  DB.cutTotal(o, d.refund, `Thu lại điểm đợt ${no} của đơn ${o.id}`);
  return d.refund;
}
const pendingCount = () => DB.data.orders.filter((o) => DB.orderStatus(o) === 'pending').length;
// Việc cần chú ý theo quyền của vai trò: [số lượng, icon, nội dung, trang mở ra]
const notices = () => {
  const d = DB.data;
  return [
    [pendingCount(), 'receipt', 'đơn chờ xác nhận', 'orders'],
    [d.products.filter((p) => p.stock < 30).length, 'trend', 'sản phẩm sắp hết hàng', 'inventory'],
    [d.products.filter((p) => p.batches.some((b) => b.qty > 0 && daysLeft(b.exp) <= 1)).length, 'clock', 'sản phẩm có lô sắp hết hạn', 'inventory'],
    [d.tickets.filter((t) => t.status !== 'resolved').length, 'chat', 'phiếu CSKH chưa xử lý', 'care'],
    [d.orders.filter((o) => o.vat && !o.vat.sent).length, 'mail', 'yêu cầu hóa đơn VAT', 'payments'],
  ].filter((x) => x[0] && can(x[3]));
};
const tabsRow = (key, items) => `<div class="chips">${items.map(([k, l]) => `<button class="chip ${T()[key] === k ? 'on' : ''}" onclick="T().${key}='${k}';App.save();App.refresh()">${l}</button>`).join('')}</div>`;
// Số liệu dashboard theo từng ngày: nền mock cố định theo ngày (seed = ngày) cộng đơn thật đã tạo trong ngày đó,
// nên Hôm nay / 7 ngày / 30 ngày và biểu đồ luôn cộng ra cùng một con số.
const seedRnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const DAY_F = [1.2, 0.9, 0.94, 0.97, 1.0, 1.08, 1.18]; // CN..T7: cuối tuần mua nhiều hơn
const dashDay = (ago) => {
  const d = new Date(Date.now() - ago * 864e5); const key = localDate(d); const n = +key.replace(/-/g, '');
  const os = DB.data.orders.filter((o) => localDate(new Date(o.created)) === key);
  const live = os.filter((o) => !o.cancelled);
  const base = 18.45e6 * DAY_F[d.getDay()] * (0.88 + 0.24 * seedRnd(n));
  const baseCnt = Math.round(base / (415000 + 50000 * seedRnd(n + 1)));
  return { d, key, os: live, base, rev: base + live.reduce((s, o) => s + o.total, 0), cnt: baseCnt + live.length, baseCnt,
    menu: baseCnt * (0.44 + 0.12 * seedRnd(n + 2)) + live.filter((o) => o.type === 'menu').length,
    p2c: 33 + 9 * seedRnd(n + 3), back: 57 + 9 * seedRnd(n + 4),
    cancel: baseCnt * (0.012 + 0.02 * seedRnd(n + 5)) + os.filter((o) => o.cancelled).length,
    fresh: baseCnt * (0.003 + 0.01 * seedRnd(n + 6)) + os.filter((o) => o.returnReq).length };
};
// Gộp các ngày thành một kỳ; tỉ lệ % tính theo số đơn để khớp với KPI.
const dashSum = (days) => { const t = days.reduce((a, x) => { ['rev', 'cnt', 'menu', 'cancel', 'fresh'].forEach((k) => (a[k] += x[k])); a.p2c += x.p2c * x.cnt; a.back += x.back * x.cnt; return a; }, { rev: 0, cnt: 0, menu: 0, cancel: 0, fresh: 0, p2c: 0, back: 0 });
  return { rev: t.rev, cnt: t.cnt, aov: t.rev / t.cnt, menu: (t.menu / t.cnt) * 100, p2c: t.p2c / t.cnt, back: t.back / t.cnt, cancel: (t.cancel / (t.cnt + t.cancel)) * 100, fresh: (t.fresh / t.cnt) * 100 };
};

const A = {
  login() {
    if (!val('st-user') || val('st-pass').length < 6) { $('#st-err').textContent = 'Nhập tên đăng nhập và mật khẩu (ít nhất 6 ký tự).'; return; }
    if (val('st-user').trim() !== ROLES[val('st-role')]?.user || val('st-pass') !== STAFF_PASS) { $('#st-err').textContent = 'Tên đăng nhập hoặc mật khẩu không đúng với vai trò này.'; return; }
    A.passed = true; // chỉ giữ trong bộ nhớ: mở thẳng trang OTP thì phải đăng nhập lại
    T().pendingRole = val('st-role'); T().pendingUser = val('st-user'); T().otpVia = document.querySelector('input[name=via]:checked').value;
    App.save(); App.go('otp');
  },
  verify(code) {
    if (!A.passed) { App.go('login'); return; }
    if (code !== '123456') { $('#otp-err').textContent = 'Mã không đúng.'; document.querySelectorAll('.otp input').forEach((x) => (x.value = '')); document.querySelector('.otp input').focus(); return; }
    A.passed = false; Object.assign(T(), { role: T().pendingRole, user: T().pendingUser, in: true });
    log('Đăng nhập (2FA qua ' + (T().otpVia === 'sms' ? 'SMS' : 'email') + ')'); DB.save(); App.save();
    App.toast('Xin chào ' + T().user + ' · ' + role().name); App.go('home');
  },
  pickRole(r) { $('#st-user').value = ROLES[r].user; },
  logout() { log('Đăng xuất'); DB.save(); T().in = false; App.save(); App.go('login'); },
  notices() {
    App.modal(`<h3>Cần chú ý</h3><div class="card menu-list">${notices().map(([n, e, l, r]) => `<div class="li tap" onclick="App.go('${r}')"><span class="ico sm">${icon(e)}</span><span class="grow t">${n} ${l}</span><span class="chev">›</span></div>`).join('') || '<p class="small muted">Không có việc cần chú ý</p>'}</div>`);
  },
  otpInput(el) {
    el.value = el.value.replace(/\D/g, '').slice(-1);
    if (el.value && el.nextElementSibling) el.nextElementSibling.focus();
    const code = [...document.querySelectorAll('.otp input')].map((x) => x.value).join('');
    if (code.length === 6) A.verify(code);
  },

  // Sản phẩm
  async uploadImg(sku, input) {
    const f = input.files[0]; if (!f) return;
    const p = PR(sku); const old = p.img;
    p.img = await resizeImage(f);
    if (!DB.save()) { p.img = old; return; }
    log(`Cập nhật ảnh sản phẩm ${p.name}`); DB.save(); App.toast('Đã cập nhật ảnh'); App.refresh();
  },
  removeImg(sku) { PR(sku).img = ''; log(`Xóa ảnh sản phẩm ${PR(sku).name}`); DB.save(); App.refresh(); },
  saveProduct(sku) {
    const isNew = sku === 'new';
    const p = isNew ? { sku: val('pe-sku').trim().toUpperCase(), batches: [], rating: 5, img: T().newImg || '', tags: [], alt: [] } : PR(sku);
    if (isNew && (!/^[A-Z0-9]{3,8}$/.test(p.sku) || DB.data.products.some((x) => x.sku === p.sku))) { App.toast('Mã SKU 3–8 ký tự chữ/số và chưa tồn tại'); return; }
    if (!val('pe-name').trim() || !(+val('pe-price') > 0) || !(+val('pe-pack') > 0)) { App.toast('Nhập tên, giá và quy cách hợp lệ'); return; }
    const changes = [];
    const set = (k, v, label) => { if (!isNew && p[k] !== v && ['price', 'stock'].includes(k)) changes.push(`${label}: ${k === 'price' ? fmt(p[k]) : p[k]} → ${k === 'price' ? fmt(v) : v}`); p[k] = v; };
    set('name', val('pe-name').trim()); set('cat', val('pe-cat')); set('emoji', val('pe-emoji') || '🥬');
    set('price', +val('pe-price'), 'Giá'); set('pack', +val('pe-pack')); set('unit', val('pe-unit')); set('label', val('pe-label'));
    set('cert', val('pe-cert')); set('origin', val('pe-origin')); set('storage', val('pe-storage'));
    // Cộng phần nhân viên vừa sửa vào tồn kho hiện tại, vì khách có thể đã đặt mua trong lúc trang này đang mở.
    const stockEl = $('#pe-stock'); const newStock = isNew ? +stockEl.value : Math.max(0, p.stock + +stockEl.value - +stockEl.defaultValue);
    if (!isNew && newStock !== p.stock) { const diff = newStock - p.stock; if (diff > 0) p.batches.push({ lot: p.sku + '-' + Date.now().toString().slice(-4), qty: diff, exp: new Date(Date.now() + (+val('pe-exp') || 7) * 864e5).toISOString().slice(0, 10) }); }
    set('stock', newStock, 'Tồn kho'); set('exp', +val('pe-exp')); set('perish', $('#pe-perish').checked);
    p.tags = ['new', 'season'].filter((t) => $('#pe-tag-' + t).checked);
    p.alt = val('pe-alt').split(',').map((x) => x.trim().toUpperCase()).filter((x) => PR(x));
    if (isNew) { if (p.stock) p.batches.push({ lot: p.sku + '-A', qty: p.stock, exp: new Date(Date.now() + p.exp * 864e5).toISOString().slice(0, 10) }); DB.data.products.push(p); DB.data.removed = DB.data.removed.filter((x) => x.sku !== p.sku); log(`Thêm sản phẩm ${p.sku} ${p.name}`); T().newImg = ''; }
    else log(`Sửa sản phẩm ${p.name}${changes.length ? ' (' + changes.join('; ') + ')' : ''}`);
    if (!DB.save()) return;
    App.save(); App.toast('Đã lưu sản phẩm'); App.go('product/' + p.sku);
  },
  async newImg(input) { const f = input.files[0]; if (!f) return; T().newImg = await resizeImage(f); App.save(); App.refresh(); },
  deleteProduct(sku) {
    App.confirm(`Xóa sản phẩm ${PR(sku).name}? Công thức đang dùng sản phẩm này sẽ thiếu nguyên liệu.`, () => {
      DB.data.removed.push(DB.archived(PR(sku))); DB.data.flash.items = DB.data.flash.items.filter((i) => i.sku !== sku);
      DB.data.products = DB.data.products.filter((p) => p.sku !== sku); log(`Xóa sản phẩm ${sku}`); DB.save(); App.go('products');
    }, 'Xóa');
  },
  exportProducts() {
    App.download('organica-san-pham.csv', csv([['SKU', 'Tên', 'Danh mục', 'Giá', 'Quy cách', 'Đơn vị', 'Nhãn', 'Số chứng nhận', 'Xuất xứ', 'Tồn kho'], ...DB.data.products.map((p) => [p.sku, p.name, CAT[p.cat], p.price, p.pack, p.unit, p.label, p.cert, p.origin, p.stock])]), 'text/csv');
    log('Xuất danh sách sản phẩm ra Excel (CSV)'); DB.save();
  },
  importProducts(input) {
    const f = input.files[0]; if (!f) return;
    f.text().then((text) => {
      const rows = text.replace(/^﻿/, '').split(/\r?\n/).slice(1).filter(Boolean).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')));
      let n = 0;
      rows.forEach((r) => { const p = PR(r[0]); if (p && !p.removed && +r[3] > 0) { if (p.price !== +r[3] || p.stock !== +r[9]) n++; p.price = +r[3]; if (r[9] !== undefined && r[9] !== '') p.stock = +r[9]; } });
      log(`Nhập Excel (CSV): cập nhật ${n} sản phẩm`); DB.save(); App.toast(`Đã cập nhật ${n} sản phẩm từ file`); App.refresh();
    });
  },

  // Dữ liệu
  exportData() {
    if (!can('settings')) return;
    const d = structuredClone(DB.data);
    d.customers.forEach((c) => { if (c.pass) c.pass = '-'; }); // file này được đưa lên GitHub: không kèm mật khẩu, khách đặt lại qua Quên mật khẩu
    App.download('data.js', `// Dữ liệu Organica, xuất từ giao diện nhân viên ngày ${new Date().toLocaleString('vi-VN')}.\n// Chép đè file này vào thư mục js/ của app rồi đẩy lên GitHub để mọi người thấy bản đã sửa.\nwindow.SEED = ${JSON.stringify(d, null, 1)};\n`, 'text/javascript');
    log('Xuất toàn bộ dữ liệu (data.js)'); DB.save();
  },
  importData(input) {
    const f = input.files[0]; if (!f || !can('settings')) return;
    f.text().then((text) => {
      try {
        const json = JSON.parse(text.replace(/^[\s\S]*?window\.SEED\s*=\s*/, '').replace(/;\s*$/, ''));
        if (!Array.isArray(json.products) || !Array.isArray(json.orders)) throw new Error('thiếu dữ liệu');
        json.version = SEED.version; DB.data = json;
        log('Nhập dữ liệu từ file ' + f.name);
        if (DB.save()) { App.toast('Đã nạp dữ liệu từ file'); App.refresh(); }
      } catch (e) { App.toast('File không hợp lệ: ' + e.message); }
    });
  },
  resetData() { if (!can('settings')) return; App.confirm('Khôi phục toàn bộ dữ liệu về mặc định? Mọi chỉnh sửa trên trình duyệt này sẽ mất.', () => { DB.reset(); App.toast('Đã khôi phục dữ liệu mặc định'); App.refresh(); }, 'Khôi phục'); },

  // Kho
  toFlash(sku) {
    if (DB.data.flash.items.some((i) => i.sku === sku)) { App.toast('Sản phẩm đã có trong Flash Sale'); return; }
    DB.data.flash.items.push({ sku, pct: 30 }); log(`Đưa ${PR(sku).name} vào Flash Sale hôm nay (−30%)`); DB.save(); App.toast('Đã thêm vào Flash Sale −30%'); App.refresh();
  },
  restock(sku) {
    App.modal(`<h3>Nhập lô mới · ${esc(PR(sku).name)}</h3><div class="field"><label>Số lượng</label><input id="rs-q" class="input" type="number" value="50"></div><div class="field"><label>Hạn dùng</label><input id="rs-e" class="input" type="date" value="${new Date(Date.now() + PR(sku).exp * 864e5).toISOString().slice(0, 10)}"></div><button class="btn" onclick="A.saveRestock('${sku}')">Nhập kho</button>`);
  },
  saveRestock(sku) {
    const q = +val('rs-q'); if (!(q > 0)) return;
    const p = PR(sku); p.batches.push({ lot: sku + '-' + Date.now().toString().slice(-4), qty: q, exp: val('rs-e') }); p.stock += q;
    log(`Nhập kho ${p.name}: +${q} (HSD ${val('rs-e')})`); DB.save(); App.close(); App.refresh();
  },
  saveAlt(sku) { const p = PR(sku); p.alt = val('alt-' + sku).split(',').map((x) => x.trim().toUpperCase()).filter((x) => PR(x)); log(`Cập nhật SKU thay thế cho ${p.name}: ${p.alt.join(', ') || 'không có'}`); DB.save(); App.toast('Đã lưu SKU thay thế'); App.refresh(); },

  // Công thức
  saveRecipe(id) {
    const isNew = id === 'new';
    const r = isNew ? { id: 'R' + String(DB.data.recipes.length + 1).padStart(2, '0'), method: 'nấu', protein: 'chay' } : DB.recipe(id);
    const ing = [...document.querySelectorAll('.ing-row')].map((row) => ({ sku: row.querySelector('select').value, qty: +row.querySelector('input').value })).filter((i) => i.qty > 0);
    if (!val('re-name').trim() || !ing.length) { App.toast('Cần tên món và ít nhất 1 nguyên liệu'); return; }
    Object.assign(r, {
      name: val('re-name').trim(), emoji: val('re-emoji') || '🍲', time: +val('re-time'), kcal: +val('re-kcal'), protein: val('re-protein'), method: val('re-method') || r.method,
      meals: ['B', 'L', 'D'].filter((m) => $('#re-meal-' + m).checked).join('') || 'LD',
      diets: Object.keys(DIET).filter((k) => $('#re-d-' + k).checked), groups: Object.keys(GROUP).filter((k) => $('#re-g-' + k).checked),
      allergens: val('re-all').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean), ing, steps: val('re-steps').split('\n').map((x) => x.trim()).filter(Boolean),
    });
    if (isNew) DB.data.recipes.push(r);
    log(`${isNew ? 'Thêm' : 'Sửa'} công thức ${r.name}`); DB.save(); App.toast('Đã lưu công thức'); App.go('recipes');
  },
  addIngRow() { $('#ing-list').insertAdjacentHTML('beforeend', ingRow({ sku: 'RAU01', qty: 50 })); },

  // Đơn hàng
  setDelivery(id, no, status) {
    const o = DB.order(id); const d = o.deliveries.find((x) => x.no === +no);
    const old = d.status; d.status = status;
    if (status === 'delivered' && o.pay.method === 'cod' && o.deliveries.every((x) => x.cancelled || x.status === 'delivered')) o.pay.status = 'paid';
    o.log.push({ t: new Date().toISOString(), by: T().user, text: `Đợt ${no}: ${ORDER_STATUS[old]} → ${ORDER_STATUS[status]}` });
    log(`Cập nhật đơn ${id} đợt ${no}: ${ORDER_STATUS[old]} → ${ORDER_STATUS[status]}`); DB.save(); App.toast('Đã cập nhật trạng thái'); App.refresh();
  },
  confirmOrder(id) { const o = DB.order(id); o.deliveries.filter((d) => d.status === 'pending' && !d.cancelled).forEach((d, i) => { if (i === 0 || daysLeft(d.date) <= 1) d.status = 'packing'; }); o.log.push({ t: new Date().toISOString(), by: T().user, text: 'Xác nhận đơn' }); log(`Xác nhận đơn ${id}`); DB.save(); App.refresh(); },
  cancelDelivery(id, no) {
    App.confirm(`Hủy đợt giao ${no} của đơn ${id}? Tiền hàng của đợt này sẽ được hoàn.`, () => {
      const o = DB.order(id); const cut = dropDelivery(o, no); const note = cut ? `, trừ ${fmt(cut)}` : '';
      o.log.push({ t: new Date().toISOString(), by: T().user, text: `Hủy đợt ${no}${note}` }); log(`Hủy đợt ${no} của đơn ${id}${note}`); DB.save(); App.refresh();
    }, 'Hủy đợt');
  },
  cancelOrder(id) {
    App.confirm(`Hủy toàn bộ đơn ${id}?`, () => {
      const o = DB.order(id); o.cancelled = true; o.staffCancelled = new Date().toISOString(); o.deliveries.forEach((d) => (d.cancelled = true));
      DB.restock(o);
      DB.undoPoints(o);
      o.log.push({ t: new Date().toISOString(), by: T().user, text: 'Hủy đơn' }); log(`Hủy đơn ${id}, hoàn tồn kho`); DB.save(); App.refresh();
    }, 'Hủy đơn');
  },
  packing(id) {
    const o = DB.order(id);
    App.modal(`<h3>Phiếu soạn hàng · ${id}</h3><div class="packing small">${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.address)}${o.note ? '<br>Ghi chú: ' + esc(o.note) : ''}${o.deliveries.filter((d) => !d.cancelled).map((d) => { const sk = skusOf(o, d); const row = (s) => { const it = o.items.find((i) => i.sku === s); return `<tr><td>☐</td><td>${esc(PR(s)?.name || s)}</td><td class="num">${d.qty?.[s] ?? it?.qty}</td><td>${PR(s)?.pack}${PR(s)?.unit}</td></tr>`; }; return `<h4>Đợt ${d.no} · ${dmy(d.date)} · ${d.slot}</h4><div class="strong">${icon('snow', 'i')} Hàng tươi (thùng lạnh)</div><table class="tbl">${sk.filter((s) => PR(s)?.perish).map(row).join('') || '<tr><td>—</td></tr>'}</table><div class="strong mt">${icon('box', 'i')} Hàng khô</div><table class="tbl">${sk.filter((s) => !PR(s)?.perish).map(row).join('') || '<tr><td>—</td></tr>'}</table>`; }).join('')}</div><button class="btn mt" onclick="App.close();App.toast('Đã gửi lệnh in tới máy in kho')">${icon('print', 'i')} In phiếu</button>`);
  },

  // Thanh toán
  reconcile() {
    let ok = 0; let bad = 0;
    DB.data.orders.filter((o) => o.pay.status === 'paid' && !o.pay.reconciled && o.pay.method !== 'cod').forEach((o) => { if (o.pay.gatewayAmount === o.total) { o.pay.reconciled = true; ok++; } else { o.pay.mismatch = true; bad++; } });
    log(`Đối soát cổng thanh toán: ${ok} khớp, ${bad} lệch`); DB.save(); App.toast(`Đối soát xong: ${ok} khớp, ${bad} lệch`); App.refresh();
  },
  fixMismatch(id) { const o = DB.order(id); o.pay.gatewayAmount = o.total; o.pay.mismatch = false; o.pay.reconciled = true; log(`Xử lý chênh lệch đối soát đơn ${id}`); DB.save(); App.refresh(); },
  refund(id, key) {
    const o = DB.order(id); const r = DB.dueRefunds(o).find((x) => x.key === key); if (!r) return;
    const want = key === 'return' ? o.returnReq.refundTo : 'wallet';
    App.modal(`<h3>Hoàn tiền đơn ${id}</h3><p class="small">Số tiền: <b>${fmt(r.amount)}</b> · Thanh toán qua ${PAY[o.pay.method].name}</p><div class="logo-box mt">${payLogo(o.pay.method)}</div><div class="field"><label>Hoàn về</label><select id="rf-to" class="input">${[['wallet', 'Ví / phương thức ban đầu'], ['bank', 'Tài khoản ngân hàng'], ['points', 'Điểm thưởng'], ['voucher', 'Voucher']].map(([k, l]) => `<option value="${k}" ${k === want ? 'selected' : ''}>${l}</option>`).join('')}</select></div><button class="btn" onclick="A.doRefund('${id}','${key}')">Xác nhận hoàn tiền</button>`);
  },
  doRefund(id, key) {
    const o = DB.order(id); const r = DB.dueRefunds(o).find((x) => x.key === key); const to = val('rf-to'); if (!r) return;
    const c = DB.customer(o.customer); const { amount } = r; const ret = o.returnReq;
    if (to === 'points') DB.addPoints(c, Math.round((amount * (key === 'return' && ret.refundTo === 'points' ? 1.1 : 1)) / DB.data.membership.redeemValue), `Hoàn tiền đơn ${id}`, 0); // khách chọn hoàn bằng điểm được cộng thêm 10%
    if (to === 'voucher' && amount) DB.ownVoucher(o.customer, 'HOAN', { name: `Hoàn tiền đơn ${id}`, value: amount, min: 0, expires: localDate(new Date(Date.now() + 90 * 864e5)) });
    if (key === 'return') {
      const all = DB.returnsAll(o); ret.status = 'refunded'; ret.refunded = amount;
      if (all) { o.pay.status = 'refunded'; DB.undoPoints(o, 'đã trả hàng'); } else DB.cutTotal(o, amount, `Thu lại điểm hàng trả của đơn ${id}`);
    } else if (key === 'order') o.pay.status = 'refunded';
    else o.deliveries.find((d) => 'd' + d.no === key).refundDue = false;
    (o.refunds ||= []).push({ t: new Date().toISOString(), key, amount, to });
    log(`Hoàn tiền đơn ${id} (${fmt(amount)}) về ${{ wallet: 'ví', bank: 'ngân hàng', points: 'điểm', voucher: 'voucher' }[to]}`); DB.save(); App.close(); App.toast('Đã hoàn tiền'); App.refresh();
  },
  sendVat(id) { const o = DB.order(id); o.vat.sent = true; o.vat.no = 'HD' + Date.now().toString().slice(-7); log(`Gửi hóa đơn VAT ${o.vat.no} cho đơn ${id} tới ${o.vat.email}`); DB.save(); App.toast('Đã gửi hóa đơn điện tử'); App.refresh(); },

  // CRM
  adjustPoints(id) {
    const n = +val('pt-n'); if (!n) return;
    const c = DB.customer(id); DB.addPoints(c, n, 'Organica điều chỉnh điểm' + (val('pt-r') ? ' · ' + val('pt-r') : ''));
    log(`Điều chỉnh điểm ${c.name}: ${n > 0 ? '+' : ''}${n} (${val('pt-r') || 'không ghi lý do'})`); DB.save(); App.toast('Đã cập nhật điểm'); App.refresh();
  },
  saveRules() {
    const m = DB.data.membership; m.perAmount = +val('ru-per') || m.perAmount; m.redeemValue = +val('ru-red') || m.redeemValue;
    m.tiers.forEach((t, i) => { if (i) t.min = +val('ru-t' + i) || t.min; });
    log('Cập nhật quy tắc tích điểm và hạng thành viên'); DB.save(); App.toast('Đã lưu quy tắc'); App.refresh();
  },

  // Khuyến mãi
  saveVoucher() {
    const code = val('vc-code').trim().toUpperCase();
    if (!/^[A-Z0-9]{4,12}$/.test(code) || DB.data.vouchers.some((v) => v.code === code)) { App.toast('Mã 4–12 ký tự và chưa tồn tại'); return; }
    const type = val('vc-type');
    DB.data.vouchers.push({ code, name: val('vc-name') || code, type, value: +val('vc-value'), max: +val('vc-max') || +val('vc-value') || 40000, min: +val('vc-min'), rule: val('vc-rule'), active: true, expires: val('vc-exp') });
    log(`Tạo voucher ${code}`); DB.save(); App.close(); App.refresh();
  },
  voucherModal() {
    App.modal(`<h3>Tạo voucher</h3><div class="field"><label>Mã</label><input id="vc-code" class="input" placeholder="VD: TUANMOI"></div><div class="field"><label>Mô tả</label><input id="vc-name" class="input"></div><div class="row gap"><div class="field grow"><label>Loại</label><select id="vc-type" class="input"><option value="percent">Giảm %</option><option value="amount">Giảm tiền</option><option value="ship">Miễn phí giao</option></select></div><div class="field grow"><label>Giá trị</label><input id="vc-value" type="number" class="input" value="10"></div></div><div class="row gap"><div class="field grow"><label>Giảm tối đa</label><input id="vc-max" type="number" class="input" value="50000"></div><div class="field grow"><label>Đơn tối thiểu</label><input id="vc-min" type="number" class="input" value="300000"></div></div><div class="field"><label>Áp dụng</label><select id="vc-rule" class="input"><option value="all">Mọi đơn</option><option value="first">Đơn đầu tiên</option><option value="menu">Combo thực đơn tuần</option><option value="vip">Hạng Gold trở lên</option></select></div><div class="field"><label>Hết hạn</label><input id="vc-exp" type="date" class="input" value="${new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10)}"></div><button class="btn" onclick="A.saveVoucher()">Tạo voucher</button>`);
  },
  toggle(list, idx, key = 'active') { const it = DB.data[list][idx]; it[key] = !it[key]; log(`${it[key] ? 'Bật' : 'Tắt'} ${list === 'vouchers' ? 'voucher ' + it.code : list === 'banners' ? 'banner ' + it.title : it.name || it.title}`); DB.save(); App.refresh(); },
  saveFlash() {
    const f = DB.data.flash; f.start = val('fl-s'); f.end = val('fl-e');
    document.querySelectorAll('.fl-pct').forEach((el, i) => (f.items[i].pct = Math.min(90, Math.max(5, +el.value))));
    log(`Cập nhật Flash Sale ${f.start}–${f.end}`); DB.save(); App.toast('Đã lưu Flash Sale'); App.refresh();
  },
  addFlash() { const s = val('fl-add'); if (s) A.toFlash(s); },
  removeFlash(i) { const it = DB.data.flash.items.splice(i, 1)[0]; log(`Bỏ ${PR(it.sku)?.name} khỏi Flash Sale`); DB.save(); App.refresh(); },
  saveBanner(i) {
    const b = i === 'new' ? { id: 'B' + Date.now(), active: true } : DB.data.banners[i];
    Object.assign(b, { title: val('bn-t'), sub: val('bn-s'), emoji: val('bn-e') || '🌿', color: val('bn-c') });
    if (i === 'new') DB.data.banners.push(b);
    log(`Cập nhật banner trang chủ "${b.title}"`); DB.save(); App.close(); App.refresh();
  },
  bannerModal(i) {
    const b = i === 'new' ? { title: '', sub: '', emoji: '🌿', color: '#2f6b3c' } : DB.data.banners[i];
    App.modal(`<h3>${i === 'new' ? 'Thêm' : 'Sửa'} banner</h3><div class="field"><label>Tiêu đề</label><input id="bn-t" class="input" value="${esc(b.title)}"></div><div class="field"><label>Mô tả</label><input id="bn-s" class="input" value="${esc(b.sub)}"></div><div class="row gap"><input id="bn-e" type="hidden" value="${b.emoji}"><div class="field grow"><label>Màu nền</label><input id="bn-c" type="color" class="input" style="height:44px" value="${b.color}"></div></div><button class="btn" onclick="A.saveBanner('${i}')">Lưu</button>`);
  },
  addPost() { const t = val('po-t').trim(); if (!t) return; DB.data.posts.unshift({ id: 'P' + Date.now(), title: t, status: 'draft', date: today() }); log(`Tạo bài blog nháp "${t}"`); DB.save(); App.refresh(); },
  togglePost(i) { const p = DB.data.posts[i]; p.status = p.status === 'published' ? 'draft' : 'published'; log(`${p.status === 'published' ? 'Đăng' : 'Gỡ'} bài blog "${p.title}"`); DB.save(); App.refresh(); },

  // Thông báo
  reach(aud) {
    const cs = DB.data.customers;
    if (aud === 'all') return cs.length * 1840;
    if (aud.startsWith('tier:')) return cs.filter((c) => DB.tier(c.lifetime).name === aud.slice(5)).length * 1650 + 120;
    if (aud.startsWith('diet:')) return cs.filter((c) => c.family?.diet === aud.slice(5)).length * 1500 + 80;
    return aud === 'menu' ? 3120 : 2280;
  },
  sendCampaign(now) {
    if (!val('pu-t').trim()) { App.toast('Nhập tiêu đề'); return; }
    const aud = $('#pu-a'); const audLabel = aud.options[aud.selectedIndex].text;
    const time = now ? new Date().toISOString().slice(0, 16).replace('T', ' ') : val('pu-time').replace('T', ' ');
    DB.data.campaigns.unshift({ id: 'N' + Date.now(), title: val('pu-t'), body: val('pu-b'), audience: audLabel, time, status: now ? 'sent' : 'scheduled' });
    log(`${now ? 'Gửi' : 'Hẹn giờ'} thông báo "${val('pu-t')}" tới ${audLabel}`); DB.save();
    App.toast(now ? 'Đã gửi thông báo. Mở giao diện khách hàng để xem.' : 'Đã hẹn giờ gửi'); App.refresh();
  },

  // CSKH
  ticketStatus(id, s) { const t = DB.data.tickets.find((x) => x.id === id); t.status = s; log(`Phiếu ${id}: ${{ new: 'mới', processing: 'đang xử lý', resolved: 'đã xử lý' }[s]}`); DB.save(); App.refresh(); },
  ticketPriority(id, p) { DB.data.tickets.find((x) => x.id === id).priority = p; DB.save(); App.refresh(); },
  ticketReply(id) {
    const t = DB.data.tickets.find((x) => x.id === id); const msg = val('tk-reply').trim(); if (!msg) return;
    (t.replies || (t.replies = [])).push({ by: T().user, text: msg, t: new Date().toISOString() }); if (t.status === 'new') t.status = 'processing';
    log(`Trả lời phiếu ${id}`); DB.save(); App.refresh();
  },
  approveReturn(id, ok) {
    const t = DB.data.tickets.find((x) => x.id === id); const o = DB.order(t.orderId);
    if (o?.returnReq) o.returnReq.status = ok ? 'approved' : 'rejected';
    t.status = 'resolved'; log(`${ok ? 'Duyệt' : 'Từ chối'} yêu cầu đổi trả đơn ${t.orderId}`); DB.save();
    App.toast(ok ? 'Đã duyệt. Kế toán sẽ hoàn tiền trong mục Thanh toán.' : 'Đã từ chối yêu cầu'); App.refresh();
  },
  replyReview(i) { const v = DB.data.reviews[i]; v.reply = val('rv-' + i); log(`Trả lời đánh giá của ${v.customer}`); DB.save(); App.toast('Đã trả lời'); App.refresh(); },
  saveFaq() {
    DB.data.faq = [...document.querySelectorAll('.faq-row')].map((r) => ({ q: r.querySelector('input').value.trim(), a: r.querySelector('textarea').value.trim() })).filter((f) => f.q && f.a);
    log('Cập nhật FAQ và câu trả lời chatbot'); DB.save(); App.toast('Đã lưu FAQ'); App.refresh();
  },

  // Cấu hình
  saveSettings() {
    const s = DB.data.settings;
    ['baseShip', 'chillFee', 'freeMin', 'otpLimit'].forEach((k) => (s[k] = +val('se-' + k)));
    log(`Cấu hình giao hàng: phí ${fmt(s.baseShip)}, giao lạnh ${fmt(s.chillFee)}, miễn phí từ ${fmt(s.freeMin)}`); DB.save(); App.toast('Đã lưu cấu hình'); App.refresh();
  },
  listAdd(key, id) { const v = val(id).trim(); if (!v) return; DB.data.settings[key].push(v); log(`Thêm ${key === 'slots' ? 'khung giờ' : 'khu vực giao nhanh'} ${v}`); DB.save(); App.refresh(); },
  listDel(key, i) { const v = DB.data.settings[key].splice(i, 1)[0]; log(`Xóa ${key === 'slots' ? 'khung giờ' : 'khu vực giao nhanh'} ${v}`); DB.save(); App.refresh(); },
  integ(i) { const g = DB.data.settings.integrations[i]; g.on = !g.on; log(`${g.on ? 'Bật' : 'Tắt'} kết nối ${g.name}`); DB.save(); App.refresh(); },
};

function ingRow(i) {
  return `<div class="row gap ing-row mb"><select class="input" style="flex:2">${[PR(i.sku), ...DB.data.products].filter((p, n) => p && (n ? p.cat !== 'care' : p.removed)).map((p) => `<option value="${p.sku}" ${p.sku === i.sku ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><input class="input" type="number" style="flex:1" value="${i.qty}" aria-label="Định lượng"><button class="btn xs ghost" onclick="this.parentElement.remove()" aria-label="Xóa">✕</button></div>`;
}

const SDESC = {
  s1: { group: 'Nhóm 1 · Bảng 7', title: 'Đăng nhập và phân quyền theo vai trò (RBAC)', summary: 'Nhân viên đăng nhập bằng tài khoản nội bộ và xác thực hai lớp. Mỗi vai trò chỉ thấy các chức năng thuộc trách nhiệm của mình để bảo vệ dữ liệu khách hàng và thanh toán.', reqs: ['Tài khoản nội bộ + xác thực hai lớp bằng OTP qua SMS hoặc email', 'Super Admin: cấu hình chung và vai trò nhân viên', 'Sản phẩm & Nội dung: SKU, chứng nhận, công thức, blog', 'Vận hành đơn: xử lý đơn, đội giao hàng', 'Marketing: banner, voucher, Flash Sale, thông báo', 'CSKH: hỗ trợ, đổi trả. Kế toán online: thanh toán, hoàn tiền, hóa đơn VAT', 'Nhật ký chỉnh sửa giá, tồn kho, đơn hàng'], tryit: ['Chọn vai trò "Vận hành đơn", mã OTP 123456', 'Ở trang chủ, các mục không thuộc vai trò sẽ bị khóa', 'Vào Tài khoản để đổi vai trò hoặc xem nhật ký'] },
  s2: { group: 'Nhóm 2 · Bảng 7', title: 'Dashboard và báo cáo', summary: 'Số liệu kinh doanh online, hiệu quả của thực đơn tuần và dự báo nhu cầu để lên kế hoạch thu hoạch, nhập hàng.', reqs: ['Doanh thu online, số đơn, AOV theo ngày, tuần, tháng', 'Tỉ lệ đơn theo thực đơn tuần so với đơn lẻ', 'Tỉ lệ thêm thực đơn vào giỏ, giữ chân khách, tỉ lệ hủy và trả hàng tươi', 'Dự báo nhu cầu từ đơn thực đơn và ngày giao đã chia đợt', 'Xuất số lượng dự kiến ra Excel cho bộ phận thu hoạch, thu mua'], tryit: ['Đổi Ngày / Tuần / Tháng', 'Bấm "Xuất Excel" ở bảng dự báo'] },
  s3: { group: 'Nhóm 3 · Bảng 7', title: 'Quản lý danh mục và sản phẩm', summary: 'Nhân viên tự sửa thông tin và ảnh sản phẩm ngay trên app. Thay đổi hiện ngay bên giao diện khách hàng.', reqs: ['Danh mục: rau củ quả, thịt, hải sản & trứng, đồ khô & gia vị, mỹ phẩm & chăm sóc nhà cửa', 'Nhãn chất lượng, số / ảnh chứng nhận, xuất xứ, ghi chú bảo quản', 'Giá và đơn vị (gram, bó, hộp) để quy đổi công thức sang giỏ hàng', 'Tải ảnh sản phẩm từ máy (tự thu nhỏ)', 'Nhập / xuất hàng loạt bằng Excel (CSV)', 'Xuất toàn bộ dữ liệu (data.js) để đưa lên GitHub'], tryit: ['Mở một sản phẩm, đổi giá hoặc tải ảnh, bấm Lưu', 'Mở giao diện khách hàng để thấy thay đổi', 'Bấm "Xuất Excel" để tải danh sách'] },
  s4: { group: 'Nhóm 4 · Bảng 7', title: 'Kho online và hạn dùng', summary: 'Theo dõi tồn kho cho đơn online, giữ hàng cho các đợt giao tương lai, quản lý lô theo FEFO.', reqs: ['Tồn kho, số lượng đang giữ cho đơn (kể cả đợt giao sau)', 'Lô hàng tươi xuất theo FEFO (hết hạn trước, xuất trước)', 'Cảnh báo sắp hết hàng, sắp hết hạn; đưa vào Flash Sale trong ngày', 'Danh sách SKU thay thế có dinh dưỡng tương đương khi hết hàng'], tryit: ['Lọc "Sắp hết hạn" rồi bấm "Flash Sale"', 'Sửa SKU thay thế của Bông cải xanh (đang hết hàng)'] },
  s5: { group: 'Nhóm 5 · Bảng 7', title: 'Quản lý thực đơn và công thức', summary: 'Dữ liệu nền cho AI: đối tượng, chế độ ăn, chất gây dị ứng, định lượng cho một phần và nhóm món dùng chung nguyên liệu.', reqs: ['Đối tượng: mẹ bầu, bé, người lớn tuổi, văn phòng; chế độ: Eat Clean, chay...', 'Khai báo chất gây dị ứng', 'SKU và định lượng cho 1 phần để app tính theo số người', 'Nhóm công thức dùng chung nguyên liệu cho tính năng Zero-Waste'], tryit: ['Mở một công thức, đổi định lượng hoặc thêm bước', 'Lọc món theo bữa hoặc tìm theo tên', 'Mở tab "Nhóm Zero-Waste" để xem các món dùng chung nguyên liệu'] },
  s6: { group: 'Nhóm 6 · Bảng 7', title: 'Đơn hàng và điều phối chia đợt giao', summary: 'Đơn chính được tách thành đơn con theo ngày và khung giờ giao. Nhân viên xác nhận, soạn hàng, giao cho đội cung ứng và cập nhật trạng thái.', reqs: ['Tách đơn con theo ngày giao và khung giờ khách chọn', 'Xác nhận đơn, in phiếu soạn hàng tách hàng tươi và hàng khô', 'Chuyển đơn cho đội cung ứng, cập nhật trạng thái', 'Xử lý sự cố: hủy cả đơn hoặc hủy một đợt giao'], tryit: ['Đặt một đơn bên giao diện khách hàng, đơn hiện ở đây ngay', 'Mở đơn, bấm "In phiếu soạn hàng"', 'Chuyển đợt sang "Đang giao": khách thấy nút theo dõi GPS'] },
  s7: { group: 'Nhóm 7 · Bảng 7', title: 'Thanh toán và đối soát online', summary: 'Kiểm tra giao dịch theo từng phương thức, đối soát với cổng thanh toán, hoàn tiền và gửi hóa đơn VAT.', reqs: ['Giao dịch qua COD, MoMo, ZaloPay, VNPay, ShopeePay, VietQR, thẻ', 'Đối soát số tiền với cổng thanh toán, phát hiện chênh lệch', 'Hoàn tiền về ví, ngân hàng, hoặc bằng điểm / voucher', 'Nhận yêu cầu và gửi hóa đơn VAT điện tử qua email / app'], tryit: ['Bấm "Đối soát" để thấy một giao dịch lệch', 'Gửi hóa đơn VAT cho đơn đang chờ'] },
  s8: { group: 'Nhóm 8 · Bảng 7', title: 'Khách hàng, hồ sơ và thành viên (CRM)', summary: 'Nhân viên được phép xem hồ sơ, lịch sử mua và hồ sơ gia đình để hỗ trợ và khuyến khích mua lại.', reqs: ['Hồ sơ khách, lịch sử đơn, hành vi mua', 'Thông tin hồ sơ gia đình liên quan (chế độ ăn, dị ứng)', 'Quy tắc tích điểm và điều kiện lên hạng', 'Điều chỉnh điểm có ghi nhật ký'], tryit: ['Mở khách Nguyễn Minh Anh', 'Đổi số điểm cần để lên Gold rồi lưu'] },
  s9: { group: 'Nhóm 9 · Bảng 7', title: 'Khuyến mãi, nội dung và sự kiện', summary: 'Tạo voucher, lên lịch Flash Sale, đổi banner trang chủ và quản lý blog.', reqs: ['Voucher đơn đầu, combo thực đơn tuần, VIP, miễn phí giao', 'Lên lịch Flash Sale hàng tươi mỗi ngày', 'Banner trang chủ theo mùa, chiến dịch', 'Soạn và đăng bài blog'], tryit: ['Sửa một banner rồi xem trang chủ khách hàng', 'Tạo voucher mới'] },
  s10: { group: 'Nhóm 10 · Bảng 7', title: 'Quản lý thông báo đẩy', summary: 'Tạo chiến dịch thông báo, chọn tệp khách theo hạng, chế độ ăn hoặc hành vi, hẹn giờ và quản lý thông báo tự động.', reqs: ['Tạo chiến dịch thông báo', 'Chọn tệp khách theo hạng thành viên, chế độ ăn, hành vi mua', 'Hẹn giờ gửi phù hợp', 'Thông báo tự động gắn với hoạt động của khách'], tryit: ['Soạn thông báo và bấm "Gửi ngay"', 'Mở giao diện khách hàng > Thông báo để thấy tin vừa gửi'] },
  s11: { group: 'Nhóm 11 · Bảng 7', title: 'CSKH và kiểm duyệt đánh giá', summary: 'Trả lời câu hỏi sản phẩm, dinh dưỡng; xử lý đổi trả có ảnh; kiểm duyệt đánh giá; cập nhật FAQ cho chatbot.', reqs: ['Trả lời câu hỏi về sản phẩm và chế độ ăn', 'Xử lý đổi trả, hoàn tiền kèm ảnh thực phẩm hư hỏng', 'Theo dõi mức ưu tiên và tiến độ phiếu', 'Trả lời hoặc ẩn đánh giá vi phạm', 'Cập nhật FAQ và chatbot'], tryit: ['Mở phiếu đổi trả, duyệt hoàn tiền', 'Ẩn đánh giá chứa link quảng cáo'] },
  s12: { group: 'Nhóm 12 · Bảng 7', title: 'Cấu hình hệ thống và kết nối', summary: 'Phí giao hàng lạnh, khu vực giao nhanh, mức miễn phí giao, khung giờ; kết nối cổng thanh toán, SMS OTP, đối tác giao hàng. Kèm quản lý dữ liệu của bản demo.', reqs: ['Phí giao hàng lạnh, khu vực giao nhanh, mức đơn miễn phí giao', 'Các khung giờ giao khách được chọn', 'Kết nối cổng thanh toán, SMS OTP, đối tác giao hàng', 'Xuất / nhập / khôi phục dữ liệu (data.js)'], tryit: ['Đổi mức miễn phí giao rồi xem giỏ hàng khách', 'Tắt ZaloPay: phương thức này biến mất ở trang thanh toán'] },
};
const SFLOW = [['s1', 'me', 'Đăng nhập & phân quyền'], ['s2', 'dashboard', 'Dashboard & báo cáo'], ['s3', 'products', 'Sản phẩm'], ['s4', 'inventory', 'Kho & hạn dùng'], ['s5', 'recipes', 'Công thức & thực đơn'], ['s6', 'orders', 'Đơn hàng & chia đợt'], ['s7', 'payments', 'Thanh toán & đối soát'], ['s8', 'crm', 'Khách hàng (CRM)'], ['s9', 'promos', 'Khuyến mãi & nội dung'], ['s10', 'push', 'Thông báo đẩy'], ['s11', 'care', 'CSKH & đánh giá'], ['s12', 'settings', 'Cấu hình hệ thống']].map(([key, route, name], i) => ({ key, route, name, no: i + 1 }));

const sscreens = {
  login: {
    header: false, tabs: false, desc: 's1',
    render: () => `<div class="welcome"><div class="row gap" style="justify-content:center"><img class="brand-logo sm" src="assets/brand/logo.png" alt="Organica"><div><b style="font-size:19px">Staff</b><div class="small muted">Hệ thống quản trị nội bộ</div></div></div>
      <div class="mt2"><div class="field"><label>Vai trò</label><select id="st-role" class="input" onchange="A.pickRole(this.value)">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${k === (T().pendingRole || 'super') ? 'selected' : ''}>${r.name}</option>`).join('')}</select></div>
      <div class="field"><label>Tên đăng nhập nội bộ</label><input id="st-user" class="input" value="${ROLES[T().pendingRole || 'super'].user}"></div>
      <div class="field"><label>Mật khẩu</label><input id="st-pass" class="input" type="password" value="${STAFF_PASS}"></div>
      <div class="field"><label>Xác thực hai lớp qua</label><div class="row gap"><label class="row gap small"><input type="radio" name="via" value="sms" checked> SMS OTP</label><label class="row gap small"><input type="radio" name="via" value="email"> Email OTP</label></div></div>
      <p class="err-msg" id="st-err"></p><button class="btn" onclick="A.login()">Đăng nhập</button>
      <p class="small muted center mt">Quyền truy cập được cấp theo vai trò để bảo vệ thông tin khách hàng và thanh toán.</p></div></div>`,
  },
  otp: {
    title: 'Xác thực hai lớp', back: true, tabs: false, desc: 's1',
    render: () => `<p class="center mt2">Nhập mã 6 số đã gửi qua ${T().otpVia === 'email' ? 'email công ty' : 'SMS'} tới tài khoản <b>${esc(T().pendingUser)}</b></p><div class="otp">${[0, 1, 2, 3, 4, 5].map(() => '<input inputmode="numeric" maxlength="1" oninput="A.otpInput(this)" onkeydown="if(event.key===\'Backspace\'&&!this.value&&this.previousElementSibling)this.previousElementSibling.focus()">').join('')}</div><p class="err-msg center" id="otp-err"></p>`,
    after: () => { setTimeout(() => App.toast('Mã OTP Organica Staff: 123456'), 500); setTimeout(() => document.querySelector('.otp input')?.focus(), 50); },
  },
  denied: {
    title: 'Không có quyền', back: true, desc: 's1',
    render: () => `<div class="lock-note"><span class="ico big">${icon('lock')}</span><p>Vai trò <b>${role().name}</b> không được truy cập chức năng này.</p><p class="small">Liên hệ Super Admin nếu cần cấp thêm quyền.</p><button class="btn" onclick="App.go('home')">Về trang chủ</button></div>`,
  },
  home: {
    title: 'Organica Staff', tab: 'home', desc: 's1',
    actions: () => `<button class="ic" onclick="A.notices()" aria-label="Cần chú ý">${icon('bell')}${notices().length ? `<i class="badge">${notices().length}</i>` : ''}</button><button class="ic" onclick="App.go('me')" aria-label="Tài khoản">${icon('user')}</button>`,
    render: () => {
      const pending = pendingCount();
      const t0 = dashDay(0).rev; const dv = Math.round(((t0 - dashDay(1).rev) / dashDay(1).rev) * 100);
      return `<div class="hdr-band"><div class="row between"><span class="rolebadge">${icon('user', 'i')} ${esc(T().user)} · ${role().name}</span></div><div class="kpis mt">${kpi('Doanh thu hôm nay', fmt(t0), `${dv >= 0 ? '+' : ''}${dv}% so với hôm qua`, dv < 0)}${kpi('Đơn chờ xác nhận', pending, pending ? 'cần xử lý' : 'đã xử lý hết')}</div></div>
        <div class="sec-title" style="margin-top:0"><h3>Chức năng</h3><span class="small muted">${role().mods.length}/${Object.keys(MODS).length} được cấp quyền</span></div>
        <div class="mod-grid">${Object.entries(MODS).map(([k, [e, l]]) => `<button class="${can(k) ? '' : 'locked'}" onclick="${can(k) ? `App.go('${k}')` : `App.toast('Vai trò ${role().name} không có quyền: ${l}')`}"><span class="ico">${icon(e)}</span>${l}${can(k) ? '' : `<i class="lk">${icon('lock')}</i>`}</button>`).join('')}</div>`;
    },
  },
  dashboard: {
    title: 'Dashboard', tab: 'dash', desc: 's2', mod: 'dashboard',
    render: () => {
      const per = T().period; const k = { day: 1, week: 7, month: 30 }[per];
      const os = DB.data.orders.filter((o) => !o.cancelled);
      const days = [...Array(k * 2).keys()].map((i) => dashDay(k * 2 - 1 - i)); // kỳ trước + kỳ này
      const cur = dashSum(days.slice(k)); const prev = dashSum(days.slice(0, k));
      const pct = (a, b) => { const v = ((a - b) / b) * 100; return [(v >= 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + '%', v < 0]; };
      const pts = (a, b) => { const v = Math.round(a) - Math.round(b); return [(v >= 0 ? '+' : '') + v + ' điểm %', v < 0]; };
      const vs = { day: 'so với hôm qua', week: 'so với 7 ngày trước', month: 'so với 30 ngày trước' }[per];
      const today0 = days[days.length - 1];
      let bars; let title;
      if (per === 'day') {
        // Theo khung 2 giờ, 6h–22h; đơn thật cộng vào khung giờ đã đặt.
        const W = [0.06, 0.12, 0.14, 0.13, 0.09, 0.12, 0.2, 0.14];
        bars = W.map((w, i) => ({ l: 6 + i * 2 + 'h', v: today0.base * w + today0.os.filter((o) => Math.min(7, Math.max(0, Math.floor((new Date(o.created).getHours() - 6) / 2))) === i).reduce((s, o) => s + o.total, 0) }));
        title = 'Doanh thu hôm nay theo giờ';
      } else if (per === 'week') {
        bars = days.slice(k).map((x) => ({ l: x.d.toLocaleDateString('vi-VN', { weekday: 'short' }), v: x.rev }));
        title = 'Doanh thu 7 ngày';
      } else {
        bars = [...Array(6).keys()].map((i) => { const g = days.slice(k + i * 5, k + i * 5 + 5); return { l: g[0].key.slice(8) + '/' + g[0].key.slice(5, 7), v: g.reduce((s, x) => s + x.rev, 0) }; });
        title = 'Doanh thu 30 ngày (mỗi cột 5 ngày)';
      }
      const max = Math.max(...bars.map((d) => d.v));
      const hi = per === 'day' ? Math.min(7, Math.max(0, Math.floor((new Date().getHours() - 6) / 2))) : bars.length - 1;
      const menuShare = Math.round(cur.menu);
      const forecast = {};
      os.forEach((o) => o.deliveries.filter((d) => !d.cancelled && d.status !== 'delivered').forEach((d) => skusOf(o, d).forEach((s) => { const it = o.items.find((i) => i.sku === s); if (!it) return; const f = forecast[s] || (forecast[s] = { qty: 0, dates: new Set(), menu: 0 }); const q = d.qty?.[s] ?? it.qty; f.qty += q; f.dates.add(d.date); if (o.type === 'menu') f.menu += q; })));
      const rows = Object.entries(forecast).sort((a, b) => b[1].qty - a[1].qty).slice(0, 10);
      T()._forecast = rows.map(([s, f]) => [s, PR(s)?.name, f.qty, Math.ceil(f.qty * 1.15 + 20), [...f.dates].sort().join(' ')]);
      return `${tabsRow('period', [['day', 'Hôm nay'], ['week', '7 ngày'], ['month', '30 ngày']])}
        <div class="kpis mt">${kpi('Doanh thu online', (cur.rev / 1e6).toFixed(1) + (LANG === 'en' ? ' M' : ' tr'), ...pct(cur.rev, prev.rev))}${kpi('Số đơn', cur.cnt, ...pct(cur.cnt, prev.cnt))}${kpi('Giá trị TB/đơn (AOV)', fmt(cur.aov), ...pct(cur.aov, prev.aov))}${kpi('Đơn theo thực đơn tuần', menuShare + '%', ...pts(cur.menu, prev.menu))}</div>
        <p class="small muted mt">${vs}</p>
        <div class="card mt"><div class="row between"><b>${title}</b><span class="small muted">triệu đồng</span></div><div class="bars">${bars.map((d, i) => `<div class="${i === hi ? '' : 'dim'}" style="--h:${d.v / max}"><b>${(d.v / 1e6).toFixed(1)}</b><i></i><span>${d.l}</span></div>`).join('')}</div></div>
        <div class="card"><b>Hiệu quả</b>${[['Tỉ lệ thêm thực đơn vào giỏ', Math.round(cur.p2c)], ['Tỉ lệ khách quay lại', Math.round(cur.back)], ['Đơn theo thực đơn tuần', menuShare], ['Tỉ lệ hủy đơn', +cur.cancel.toFixed(1)], ['Trả hàng tươi', +cur.fresh.toFixed(1)]].map(([l, v]) => `<div class="meter"><span class="lbl small">${l}</span><span class="bar"><i style="width:${Math.min(100, v)}%"></i></span><b>${v}%</b></div>`).join('')}</div>
        <div class="card"><div class="row between"><b>Dự báo nhu cầu (đợt giao sắp tới)</b><button class="btn xs" onclick="App.download('du-bao-nhu-cau.csv',csv([['SKU','Sản phẩm','Đã đặt','Dự kiến cần (+15%)','Ngày giao'],...T()._forecast]),'text/csv')">${icon('down', 'i')} Xuất Excel</button></div><p class="small muted">Tổng hợp từ đơn thực đơn tuần và ngày giao đã chia đợt, gửi bộ phận thu hoạch và thu mua.</p><table class="tbl"><tr><th>Sản phẩm</th><th class="num">Đã đặt</th><th class="num">Cần</th><th>Ngày giao</th></tr>${rows.map(([s, f]) => `<tr><td>${PR(s) ? pimg(PR(s), 'xxs') : ''} ${esc(PR(s)?.name || s)}</td><td class="num">${f.qty}</td><td class="num"><b>${Math.ceil(f.qty * 1.15 + 20)}</b></td><td class="small">${[...f.dates].sort().map((x) => x.slice(8) + '/' + x.slice(5, 7)).join(', ')}</td></tr>`).join('')}</table></div>`;
    },
  },
  products: {
    title: 'Sản phẩm', tab: 'products', desc: 's3', mod: 'products',
    actions: () => `<button class="ic" onclick="App.go('product/new')" aria-label="Thêm sản phẩm">＋</button>`,
    render: () => {
      const q = norm(T().pq); const cat = T().pcat;
      const list = DB.data.products.filter((p) => (!cat || p.cat === cat) && (!q || norm(p.name + p.sku).includes(q)));
      return `<div class="search">${icon('search')}<input placeholder="Tìm tên hoặc SKU" value="${esc(T().pq)}" onchange="T().pq=this.value;App.save();App.refresh()"></div>
        <div class="chips mt"><button class="chip ${!cat ? 'on' : ''}" onclick="T().pcat='';App.save();App.refresh()">Tất cả (${DB.data.products.length})</button>${Object.entries(CAT).map(([k, v]) => `<button class="chip ${cat === k ? 'on' : ''}" onclick="T().pcat='${k}';App.save();App.refresh()">${v}</button>`).join('')}</div>
        <div class="row gap mt"><button class="btn sm ghost grow" onclick="A.exportProducts()">${icon('down', 'i')} Xuất Excel</button><label class="btn sm ghost grow">${icon('up', 'i')} Nhập Excel<input type="file" accept=".csv" hidden onchange="A.importProducts(this)"></label></div>
        <div class="card mt">${list.map((p) => `<div class="li tap" onclick="App.go('product/${p.sku}')">${pimg(p, 'sm')}<div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${p.sku} · ${p.pack}${p.unit} · <span class="cert">${esc(p.label)}</span></div></div><div style="text-align:right"><b class="small">${fmt(p.price)}</b><div class="s" style="color:${p.stock <= 0 ? 'var(--red)' : p.stock < 30 ? 'var(--sun)' : 'var(--muted)'}">Tồn ${p.stock}</div></div></div>`).join('')}</div>
        <p class="small muted mt">Sửa xong, vào Cấu hình > Dữ liệu để xuất file data.js và đưa lên GitHub.</p>`;
    },
  },
  product: {
    title: (sku) => (sku === 'new' ? 'Thêm sản phẩm' : 'Sửa sản phẩm'), back: true, tab: 'products', desc: 's3', mod: 'products',
    render: (sku) => {
      const isNew = sku === 'new';
      const p = isNew ? { sku: '', name: '', cat: 'veg', emoji: '🥬', price: 0, pack: 500, unit: 'g', label: LABELS[2], cert: '', origin: '', storage: '', stock: 0, exp: 7, perish: true, tags: [], alt: [], img: T().newImg || '' } : PR(sku);
      if (!p || p.removed) return '<p>Không tìm thấy sản phẩm.</p>';
      const f = (id, label, v, type = 'text', extra = '') => `<div class="field"><label>${label}</label><input id="${id}" class="input" type="${type}" value="${esc(v)}" ${extra}></div>`;
      const sel = (id, label, v, opts) => `<div class="field"><label>${label}</label><select id="${id}" class="input">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
      return `<div class="card"><div class="img-edit">${pimg(p)}<div class="col grow"><b>Ảnh sản phẩm</b><label class="btn sm soft">${icon('camera', 'i')} Tải ảnh lên<input type="file" accept="image/*" hidden onchange="${isNew ? 'A.newImg(this)' : `A.uploadImg('${p.sku}',this)`}"></label>${p.img && !isNew ? `<button class="btn sm ghost" onclick="A.removeImg('${p.sku}')">Xóa ảnh</button>` : ''}</div></div></div>
        <div class="card">${isNew ? f('pe-sku', 'Mã SKU', '', 'text', 'placeholder="VD: RAU23"') : `<div class="small muted mb">SKU: <b>${p.sku}</b></div>`}
          ${f('pe-name', 'Tên sản phẩm', p.name)}<div class="row gap"><div class="grow">${sel('pe-cat', 'Danh mục', p.cat, Object.entries(CAT))}</div><input id="pe-emoji" type="hidden" value="${p.emoji}"></div>
          <div class="row gap"><div class="grow">${f('pe-price', 'Giá bán (đ)', p.price, 'number', 'min="0" step="1000"')}</div><div style="width:90px">${f('pe-pack', 'Quy cách', p.pack, 'number')}</div><div style="width:90px">${sel('pe-unit', 'Đơn vị', p.unit, [['g', 'gram'], ['ml', 'ml'], ['quả', 'quả'], ['trái', 'trái'], ['bó', 'bó'], ['hộp', 'hộp']])}</div></div>
          ${sel('pe-label', 'Nhãn chất lượng', p.label, LABELS.map((l) => [l, l]))}${f('pe-cert', 'Số chứng nhận', p.cert)}${f('pe-origin', 'Xuất xứ', p.origin)}
          <div class="field"><label>Hướng dẫn bảo quản</label><textarea id="pe-storage" class="input" rows="2">${esc(p.storage)}</textarea></div>
          <div class="row gap"><div class="grow">${f('pe-stock', 'Tồn kho', p.stock, 'number', 'min="0"')}</div><div class="grow">${f('pe-exp', 'Hạn dùng (ngày)', p.exp, 'number', 'min="1"')}</div></div>
          <div class="row gap wrap small"><label class="row gap"><input type="checkbox" id="pe-perish" ${p.perish ? 'checked' : ''}> Hàng tươi (giao lạnh)</label><label class="row gap"><input type="checkbox" id="pe-tag-new" ${p.tags.includes('new') ? 'checked' : ''}> Hàng mới</label><label class="row gap"><input type="checkbox" id="pe-tag-season" ${p.tags.includes('season') ? 'checked' : ''}> Theo mùa</label></div>
          ${f('pe-alt', 'SKU thay thế khi hết hàng (cách nhau dấu phẩy)', (p.alt || []).join(', '))}</div>
        <button class="btn mt" onclick="A.saveProduct('${sku}')">Lưu sản phẩm</button>${isNew ? '' : `<button class="btn ghost mt" onclick="A.deleteProduct('${p.sku}')">Xóa sản phẩm</button>`}`;
    },
  },
  inventory: {
    title: 'Kho & hạn dùng', tab: 'home', desc: 's4', mod: 'inventory',
    render: () => {
      const f = T().invf;
      const near = (p) => p.batches.some((b) => b.qty > 0 && daysLeft(b.exp) <= 1);
      const list = DB.data.products.filter((p) => (f === 'low' ? p.stock > 0 && p.stock < 30 : f === 'exp' ? near(p) : f === 'oos' ? p.stock <= 0 : true)).sort((a, b) => near(b) - near(a) || a.stock - b.stock);
      return `${tabsRow('invf', [['all', 'Tất cả'], ['exp', `${icon('clock', 'i')} Sắp hết hạn`], ['low', `${icon('trend', 'i')} Sắp hết hàng`], ['oos', `${icon('ban', 'i')} Hết hàng`]])}
        ${list.map((p) => { const rsv = reserved(p.sku); return `<div class="card mt"><div class="row gap">${pimg(p, 'xs')}<div class="grow"><b class="small">${esc(p.name)}</b><div class="small muted">Tồn ${p.stock} · đang giữ cho đơn ${rsv} · khả dụng <b>${Math.max(0, p.stock - rsv)}</b></div></div>${p.stock <= 0 ? '<span class="status cancelled">Hết</span>' : p.stock < 30 ? '<span class="status pending">Thấp</span>' : ''}</div>
          ${p.batches.length ? `<table class="tbl mt"><tr><th>Lô (FEFO)</th><th class="num">SL</th><th>Hạn dùng</th></tr>${[...p.batches].sort((a, b) => a.exp.localeCompare(b.exp)).map((b, i) => { const dl = daysLeft(b.exp); return `<tr><td>${i === 0 ? '→ ' : ''}${b.lot}</td><td class="num">${b.qty}</td><td>${b.exp.slice(8)}/${b.exp.slice(5, 7)} ${dl < 0 ? '<span class="status cancelled">Quá hạn</span>' : dl <= 1 ? '<span class="status shipping">Còn ' + dl + ' ngày</span>' : ''}</td></tr>`; }).join('')}</table>` : ''}
          ${p.stock <= 0 || p.alt?.length ? `<div class="row gap mt"><input id="alt-${p.sku}" class="input" value="${(p.alt || []).join(', ')}" placeholder="SKU thay thế"><button class="btn xs ghost" onclick="A.saveAlt('${p.sku}')">Lưu</button></div><div class="small muted">${(p.alt || []).map((a) => PR(a)?.name).join(', ')}</div>` : ''}
          <div class="row gap mt">${near(p) ? `<button class="btn xs acc" onclick="A.toFlash('${p.sku}')">${icon('bolt', 'i')} Flash Sale</button>` : ''}<button class="btn xs soft" onclick="A.restock('${p.sku}')">+ Nhập lô</button></div></div>`; }).join('') || '<p class="muted mt">Không có sản phẩm</p>'}`;
    },
  },
  recipes: {
    title: 'Công thức & thực đơn', tab: 'home', desc: 's5', mod: 'recipes',
    actions: () => `<button class="ic" onclick="App.go('recipe/new')" aria-label="Thêm công thức">＋</button>`,
    render: () => {
      const uses = {};
      DB.data.recipes.forEach((r) => r.ing.forEach((i) => { if (PR(i.sku)?.perish) (uses[i.sku] || (uses[i.sku] = [])).push(r); }));
      const clusters = Object.entries(uses).filter(([, rs]) => rs.length >= 4).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
      const short = (r) => r.meals.split('').map((m) => MEAL[m].replace('Bữa ', '')).join(', ').replace(/^./, (c) => c.toUpperCase());
      const tile = (r, sub = '') => `<button class="rtile" onclick="App.go('recipe/${r.id}')">${rimg(r)}<span class="nm">${esc(r.name)}</span>${sub}</button>`;
      const tabs = tabsRow('rTab', [['list', `Công thức (${DB.data.recipes.length})`], ['zw', `Nhóm Zero-Waste (${clusters.length})`]]);
      if (T().rTab === 'zw') return `${tabs}<p class="small muted mt">Mỗi nhóm là các món dùng chung một nguyên liệu tươi. AI ưu tiên ghép các món cùng nhóm vào một thực đơn.</p>
        ${clusters.map(([s, rs]) => `<div class="card"><div class="row gap mb">${pimg(PR(s), 'sm')}<div class="grow"><b>${esc(PR(s).name)}</b><div class="small muted">${rs.length} món dùng chung</div></div></div><div class="rgrid three">${rs.slice(0, 6).map((r) => tile(r)).join('')}</div>${rs.length > 6 ? `<details class="rmore"><summary class="link">Xem thêm ${rs.length - 6} món</summary><div class="rgrid three">${rs.slice(6).map((r) => tile(r)).join('')}</div></details>` : ''}</div>`).join('')}`;
      const q = norm(T().rq); const list = DB.data.recipes.filter((r) => (T().rMeal === 'all' || r.meals.includes(T().rMeal)) && norm(r.name).includes(q));
      return `${tabs}<div class="search mt">${icon('search')}<input placeholder="Tìm món" aria-label="Tìm món" value="${esc(T().rq)}" onchange="T().rq=this.value;App.save();App.refresh()"></div>
        <div class="mt">${tabsRow('rMeal', [['all', 'Tất cả'], ...Object.entries(MEAL)])}</div>
        ${Object.entries(PROTEIN).map(([k, v]) => [v, list.filter((r) => r.protein === k)]).filter(([, rs]) => rs.length).map(([v, rs]) => `<div class="sec-title"><h3>Món ${v}</h3><span class="small muted">${rs.length} món</span></div><div class="rgrid">${rs.map((r) => tile(r, `<span class="small muted">${short(r)} · ${r.time} phút</span>${DB.allergens(r).length ? `<span class="tag red">Dị ứng: ${esc(DB.allergens(r).join(', '))}</span>` : ''}`)).join('')}</div>`).join('') || '<p class="muted mt">Không tìm thấy món nào</p>'}`;
    },
  },
  recipe: {
    title: (id) => (id === 'new' ? 'Thêm công thức' : 'Sửa công thức'), back: true, tab: 'home', desc: 's5', mod: 'recipes',
    render: (id) => {
      const r = id === 'new' ? { name: '', emoji: '🍲', time: 20, kcal: 300, protein: 'chay', method: '', meals: 'LD', diets: [], groups: [], allergens: [], ing: [{ sku: 'RAU01', qty: 100 }], steps: [] } : DB.recipe(id);
      const cb = (pre, k, l, on) => `<label class="chip ${on ? 'on' : ''}" style="cursor:pointer"><input type="checkbox" id="${pre}${k}" ${on ? 'checked' : ''} hidden onchange="this.parentElement.classList.toggle('on',this.checked)">${l}</label>`;
      return `<div class="card"><div class="row gap"><div class="field grow"><label>Tên món</label><input id="re-name" class="input" value="${esc(r.name)}"></div><input id="re-emoji" type="hidden" value="${r.emoji}"></div>
        <div class="row gap"><div class="field grow"><label>Thời gian (phút)</label><input id="re-time" type="number" class="input" value="${r.time}"></div><div class="field grow"><label>Calo / phần</label><input id="re-kcal" type="number" class="input" value="${r.kcal}"></div></div>
        <div class="row gap"><div class="field grow"><label>Loại đạm</label><select id="re-protein" class="input">${Object.entries(PROTEIN).map(([k, v]) => `<option value="${k}" ${k === r.protein ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="field grow"><label>Cách chế biến</label><input id="re-method" class="input" value="${esc(r.method)}"></div></div>
        <div class="field"><label>Bữa</label><div class="chips wrap">${Object.entries(MEAL).map(([k, v]) => cb('re-meal-', k, v, r.meals.includes(k))).join('')}</div></div>
        <div class="field"><label>Chế độ ăn</label><div class="chips wrap">${Object.entries(DIET).map(([k, v]) => cb('re-d-', k, v, r.diets.includes(k))).join('')}</div></div>
        <div class="field"><label>Đối tượng</label><div class="chips wrap">${Object.entries(GROUP).map(([k, v]) => cb('re-g-', k, v, r.groups.includes(k))).join('')}</div></div>
        <div class="field"><label>Chất gây dị ứng (cách nhau dấu phẩy)</label><input id="re-all" class="input" value="${r.allergens.join(', ')}" placeholder="tôm, cá, trứng, đậu nành, gluten, hạt"></div></div>
        <div class="card"><b>Nguyên liệu cho 1 phần</b><p class="small muted">Đơn vị theo sản phẩm (gram, ml, quả...). App nhân theo số người và quy đổi ra số gói.</p><div id="ing-list">${r.ing.map(ingRow).join('')}</div><button class="btn xs soft" onclick="A.addIngRow()">+ Nguyên liệu</button></div>
        <div class="card"><div class="field"><label>Các bước (mỗi dòng một bước, ghi "(10 phút)" để có hẹn giờ)</label><textarea id="re-steps" class="input" rows="6">${esc(r.steps.join('\n'))}</textarea></div></div>
        <button class="btn mt" onclick="A.saveRecipe('${id}')">Lưu công thức</button>`;
    },
  },
  orders: {
    title: 'Đơn hàng', tab: 'orders', desc: 's6', mod: 'orders',
    render: () => {
      const f = T().of; const os = DB.data.orders;
      const list = os.filter((o) => f === 'all' || DB.orderStatus(o) === f);
      return `<div class="chips">${[['all', 'Tất cả'], ...Object.entries(ORDER_STATUS)].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" onclick="T().of='${k}';App.save();App.refresh()">${l} (${k === 'all' ? os.length : os.filter((o) => DB.orderStatus(o) === k).length})</button>`).join('')}</div>
        ${list.map((o) => { const s = DB.orderStatus(o); return `<div class="card tap mt" onclick="App.go('order/${o.id}')"><div class="row between"><b>${o.id}</b>${statusPill(s)}</div><div class="small">${esc(o.name)} · ${o.items.length} SP · <b>${fmt(o.total)}</b></div><div class="small muted">${hm(o.created)} · ${o.type === 'menu' ? `${icon('calendar', 'i')} Thực đơn tuần` : 'Đơn lẻ'} · ${o.deliveries.length} đợt · ${PAY[o.pay.method].name.split(' (')[0]}</div><div class="row gap wrap mt">${o.deliveries.map((d) => `<span class="tag ${d.cancelled ? 'red' : 'gray'}">Đợt ${d.no}: ${d.date.slice(8)}/${d.date.slice(5, 7)} · ${d.cancelled ? 'hủy' : ORDER_STATUS[d.status]}</span>`).join('')}</div></div>`; }).join('') || '<p class="muted mt">Không có đơn</p>'}`;
    },
  },
  order: {
    title: (id) => 'Đơn ' + id, back: true, tab: 'orders', desc: 's6', mod: 'orders',
    render: (id) => {
      const o = DB.order(id); if (!o) return '<p>Không tìm thấy đơn</p>';
      const s = DB.orderStatus(o); const flow = ['pending', 'packing', 'shipping', 'delivered'];
      const opsCan = ['super', 'ops'].includes(T().role);
      return `<div class="card"><div class="row between"><b>${esc(o.name)}</b>${statusPill(s)}</div><div class="small muted">${esc(o.phone)} · ${esc(o.address)}</div>${o.note ? `<div class="small mt">${icon('note', 'i')} ${esc(o.note)}</div>` : ''}<div class="small mt">${o.type === 'menu' ? `${icon('calendar', 'i')} Đơn theo thực đơn tuần` : 'Đơn lẻ'}</div><div class="row gap mt pay-line"><span class="logo-box">${payLogo(o.pay.method)}</span><div class="grow small">${PAY[o.pay.method].name}<div class="tx-tags">${statusPill(DB.payStatus(o), PAY_STATUS)}</div></div></div></div>
        ${opsCan && s !== 'cancelled' ? `<div class="row gap mt wrap-btns">${s === 'pending' ? `<button class="btn sm" onclick="A.confirmOrder('${id}')">${icon('check', 'i')} Xác nhận đơn</button>` : ''}<button class="btn sm ghost" onclick="A.packing('${id}')">${icon('print', 'i')} In phiếu soạn hàng</button></div>` : ''}
        <div class="card mt"><b>Sản phẩm theo đợt giao</b>
        ${deliveryLines(o).map((lines, i) => {
          const d = o.deliveries[i]; const nx = flow[flow.indexOf(d.status) + 1];
          return `<div class="split-row"><div class="row between"><div><b>Đợt ${d.no} · ${dmy(d.date)}</b><div class="small muted">${d.slot}</div></div>${statusPill(d.cancelled ? 'cancelled' : d.status)}</div>
          <div class="${d.cancelled ? 'dim' : ''}">${lines.map((l) => { const p = PR(l.sku); return `<div class="li">${p ? pimg(p, 'xs') : ''}<div class="grow"><div class="t">${esc(p?.name || l.sku)}</div><div class="s">${icon(p?.perish ? 'snow' : 'box', 'i')} <span>${fmt(l.price)} × ${l.qty}</span>${l.free ? ` <span class="tag acc">Quà đổi điểm ×${l.free}</span>` : ''}</div></div><b class="small nowrap">${fmt(l.total)}</b></div>`; }).join('') || '<p class="small muted">Không có sản phẩm</p>'}</div>
          ${o.deliveries.length > 1 ? `<div class="row between small"><span class="muted">Tiền hàng đợt ${d.no}</span><b>${fmt(lines.reduce((t, l) => t + l.total, 0))}</b></div>` : ''}
          ${!d.cancelled && opsCan && nx ? `<div class="row gap mt"><button class="btn xs" onclick="A.setDelivery('${id}',${d.no},'${nx}')">→ ${nx === 'shipping' ? 'Giao cho đội cung ứng' : ORDER_STATUS[nx]}</button>${d.status !== 'shipping' ? `<button class="btn xs ghost" onclick="A.cancelDelivery('${id}',${d.no})">Hủy đợt</button>` : ''}</div>` : ''}</div>`;
        }).join('')}
        <div class="split-row">${orderSums(o)}<div class="row between mt"><b>Tổng tiền</b><b style="font-size:17px">${fmt(o.total)}</b></div></div></div>
        ${o.log.length ? `<div class="card"><b>Lịch sử xử lý</b>${o.log.map((l) => `<div class="li small"><div class="grow">${esc(l.text)}<div class="s">${esc(l.by)} · ${hm(l.t)}</div></div></div>`).join('')}</div>` : ''}
        ${opsCan && s === 'pending' ? `<button class="btn ghost mt" onclick="A.cancelOrder('${id}')">Hủy đơn</button>` : ''}${!opsCan ? '<p class="small muted mt">Vai trò của bạn chỉ được xem đơn. Cập nhật trạng thái do bộ phận Vận hành đơn thực hiện.</p>' : ''}`;
    },
  },
  payments: {
    title: 'Thanh toán & đối soát', tab: 'home', desc: 's7', mod: 'payments',
    render: () => {
      const os = DB.data.orders; const tab = T().payTab;
      const by = {}; os.forEach((o) => { const b = by[o.pay.method] || (by[o.pay.method] = { n: 0, amt: 0 }); b.n++; b.amt += o.total; });
      const refunds = os.flatMap((o) => DB.dueRefunds(o).map((r) => [o, r]));
      const vats = os.filter((o) => o.vat);
      return `<div class="kpis">${kpi('Đã thu', fmt(os.filter((o) => o.pay.status === 'paid').reduce((s, o) => s + o.total, 0)))}${kpi('Chờ thu COD', fmt(os.filter((o) => o.pay.status === 'cod_pending').reduce((s, o) => s + o.total, 0)))}</div>
        <div class="card mt"><b>Theo phương thức</b>${Object.entries(by).map(([m, b]) => `<div class="li"><span class="logo-box">${payLogo(m)}</span><div class="grow small">${PAY[m].name.split(' (')[0]}<div class="s">${b.n} GD</div></div><b class="small nowrap">${fmt(b.amt)}</b></div>`).join('')}</div>
        <div class="mt">${tabsRow('payTab', [['tx', 'Giao dịch'], ['refund', `Hoàn tiền (${refunds.length})`], ['vat', `Hóa đơn VAT (${vats.filter((o) => !o.vat.sent).length})`]])}</div>
        ${tab === 'tx' ? `<button class="btn sm mt" onclick="A.reconcile()">${icon('refresh', 'i')} Đối soát với cổng thanh toán</button><div class="card mt">${os.filter((o) => o.pay.method !== 'cod' || o.pay.status !== 'cod_pending').map((o) => `<div class="li"><span class="logo-box">${payLogo(o.pay.method)}</span><div class="grow"><div class="t small">${o.id} · ${o.pay.txn}</div><div class="s">${PAY[o.pay.method].name.split(' (')[0]} · ${hm(o.created)}</div>${o.pay.mismatch ? `<div class="s" style="color:var(--red)">Cổng ghi nhận ${fmt(o.pay.gatewayAmount)}, lệch ${fmt(o.total - o.pay.gatewayAmount)} <a class="link" onclick="A.fixMismatch('${o.id}')">Đã xử lý</a></div>` : ''}<div class="tx-tags">${statusPill(DB.payStatus(o), PAY_STATUS)} ${o.pay.reconciled ? '<span class="status ok">Khớp</span>' : o.pay.mismatch ? '<span class="status bad">Lệch</span>' : ''}</div></div><b class="small nowrap">${fmt(o.total)}</b></div>`).join('')}${(DB.data.failedTx || []).map((f) => `<div class="li"><span class="logo-box">${payLogo(f.method)}</span><div class="grow"><div class="t small">${f.code} · thất bại</div><div class="s">${PAY[f.method].name.split(' (')[0]} · ${esc(f.reason)}</div><div class="tx-tags">${statusPill('failed', PAY_STATUS)}</div></div><b class="small nowrap">${fmt(f.amount)}</b></div>`).join('')}</div>`
        : tab === 'refund' ? `<div class="mt">${refunds.map(([o, r]) => `<div class="card"><div class="row between"><b>${o.id}</b><b>${fmt(r.amount)}</b></div><div class="small muted">${esc(r.why)}</div><button class="btn xs mt" onclick="A.refund('${o.id}','${r.key}')">Hoàn tiền</button></div>`).join('') || '<p class="muted">Không có yêu cầu hoàn tiền chờ xử lý</p>'}${os.flatMap((o) => (o.refunds || (o.pay.status === 'refunded' ? [{ amount: o.total }] : [])).map((r) => `<div class="li small"><span class="grow">${o.id} · ${esc(o.name)}</span><b>${fmt(r.amount)}</b>${statusPill('refunded', PAY_STATUS)}</div>`)).join('')}</div>`
        : `<div class="mt">${vats.map((o) => `<div class="card"><div class="row between"><b>${o.id}</b>${o.vat.sent ? '<span class="status ok">Đã gửi</span>' : '<span class="status pending">Chờ xuất</span>'}</div><div class="small">${esc(o.vat.company)} · MST ${esc(o.vat.tax)}</div><div class="small muted">${esc(o.vat.email)} · ${fmt(o.total)}${o.vat.no ? ' · Số HĐ ' + o.vat.no : ''}</div>${o.vat.sent ? '' : `<button class="btn xs mt" onclick="A.sendVat('${o.id}')">${icon('mail', 'i')} Xuất & gửi hóa đơn</button>`}</div>`).join('') || '<p class="muted">Chưa có yêu cầu</p>'}</div>`}`;
    },
  },
  crm: {
    title: 'Khách hàng', tab: 'home', desc: 's8', mod: 'crm',
    render: () => {
      const q = norm(T().cq); const m = DB.data.membership;
      return `<div class="search">${icon('search')}<input placeholder="Tên, số điện thoại" value="${esc(T().cq)}" onchange="T().cq=this.value;App.save();App.refresh()"></div>
        <div class="card mt" data-live>${DB.data.customers.filter((c) => !q || norm(c.name + c.phone).includes(q)).map((c) => { const os = DB.data.orders.filter((o) => o.customer === c.id); return `<div class="li tap" onclick="App.go('customer/${c.id}')"><span class="logo-mark" style="width:38px;height:38px;border-radius:50%;font-size:15px">${esc(c.name.split(' ').pop()[0])}</span><div class="grow"><div class="t small">${esc(c.name)}</div><div class="s">${c.phone} · ${os.length} đơn · ${fmt(os.reduce((s, o) => s + o.total, 0))}</div></div><span class="tag gold">${DB.tier(c.lifetime).name}</span></div>`; }).join('')}</div>
        <div class="card"><b>Quy tắc tích điểm & hạng thành viên</b><div class="row gap mt"><div class="field grow"><label>Số tiền cho 1 điểm (đ)</label><input id="ru-per" type="number" class="input" value="${m.perAmount}"></div><div class="field grow"><label>Giá trị 1 điểm (đ)</label><input id="ru-red" type="number" class="input" value="${m.redeemValue}"></div></div>
        <div class="kpis">${m.tiers.map((t, i) => `<div class="field grow"><label>${t.name}</label><input id="ru-t${i}" type="number" class="input" value="${t.min}" ${i ? '' : 'disabled'}></div>`).join('')}</div><p class="small muted">Điểm tích lũy tối thiểu để lên hạng.</p><button class="btn sm" onclick="A.saveRules()">Lưu quy tắc</button></div>`;
    },
  },
  customer: {
    title: (id) => DB.customer(id)?.name || 'Khách hàng', back: true, tab: 'home', desc: 's8', mod: 'crm',
    render: (id) => {
      const c = DB.customer(id); const os = DB.data.orders.filter((o) => o.customer === id);
      const top = {}; os.forEach((o) => o.items.forEach((i) => (top[i.sku] = (top[i.sku] || 0) + i.qty)));
      const fam = c.family;
      return `<div class="card" data-live><div class="row between"><b>${esc(c.name)}</b><span class="tag gold">${DB.tier(c.lifetime).name}</span></div><div class="small muted">${c.phone} · ${esc(c.email)} · thành viên từ ${c.joined}</div><div class="kpis mt">${kpi('Điểm hiện có', c.points)}${kpi('Tổng chi tiêu', fmt(os.reduce((s, o) => s + o.total, 0)))}${kpi('Số đơn', os.length)}${kpi('Đơn theo thực đơn', os.length ? Math.round((os.filter((o) => o.type === 'menu').length / os.length) * 100) + '%' : '—')}</div></div>
        <div class="card"><b>Hồ sơ gia đình</b>${fam ? `<div class="small mt">${fam.people} người: ${fam.members.map((m) => `${esc(m.role)} ${m.age} tuổi`).join(', ')}</div><div class="small">Chế độ: ${DIET[fam.diet]} · Dị ứng: ${fam.allergies.join(', ') || 'không'} · Ngân sách ${fmt(fam.budget)}/tuần</div>` : '<p class="small muted">Chưa khai báo</p>'}</div>
        <div class="card"><b>Hay mua</b><div class="row gap wrap mt">${Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, n]) => `<span class="tag">${PR(s) ? pimg(PR(s), 'xxs') : ''} ${esc(PR(s)?.name || s)} ×${n}</span>`).join('') || '<span class="small muted">Chưa có</span>'}</div></div>
        <div class="card"><b>Lịch sử đơn</b>${os.map((o) => `<div class="li tap" onclick="App.go('order/${o.id}')"><div class="grow small">${o.id} · ${hm(o.created)}<div class="tx-tags">${statusPill(DB.orderStatus(o))}</div></div><b class="small nowrap">${fmt(o.total)}</b></div>`).join('') || '<p class="small muted">Chưa có đơn</p>'}</div>
        <div class="card"><b>Điều chỉnh điểm</b><div class="row gap mt"><input id="pt-n" type="number" class="input" placeholder="+100 / -50" style="width:110px"><input id="pt-r" class="input" placeholder="Lý do"></div><button class="btn sm mt" onclick="A.adjustPoints('${id}')">Cập nhật</button></div>`;
    },
  },
  promos: {
    title: 'Khuyến mãi & nội dung', tab: 'home', desc: 's9', mod: 'promos',
    render: () => {
      const tab = T().prTab; const d = DB.data;
      return `${tabsRow('prTab', [['voucher', 'Voucher'], ['flash', 'Flash Sale'], ['banner', 'Banner'], ['blog', 'Blog']])}<div class="mt">${
        tab === 'voucher' ? `${d.vouchers.map((v, i) => `<div class="card row gap"><span class="tag acc">${v.code}</span><div class="grow"><div class="small strong">${esc(v.name)}</div><div class="small muted">${{ first: 'Đơn đầu', menu: 'Combo thực đơn', vip: 'VIP', all: 'Mọi đơn' }[v.rule]} · HSD ${v.expires}</div></div><label class="switch"><input type="checkbox" ${v.active ? 'checked' : ''} onchange="A.toggle('vouchers',${i})"><span></span></label></div>`).join('')}<button class="btn soft mt" onclick="A.voucherModal()">+ Tạo voucher</button>`
        : tab === 'flash' ? `<div class="card"><b>${icon('bolt', 'i')} Flash Sale hàng tươi hôm nay</b><div class="row gap mt"><div class="field grow"><label>Bắt đầu</label><input id="fl-s" type="time" class="input" value="${d.flash.start}"></div><div class="field grow"><label>Kết thúc</label><input id="fl-e" type="time" class="input" value="${d.flash.end}"></div></div>${d.flash.items.map((f, i) => `<div class="li">${pimg(PR(f.sku), 'xs')}<div class="grow small">${esc(PR(f.sku)?.name)}<div class="row gap" style="margin-top:4px"><input class="input fl-pct" type="number" value="${f.pct}" style="width:72px"> %</div></div><button class="btn xs ghost" onclick="A.removeFlash(${i})">✕</button></div>`).join('')}<div class="row gap mt"><select id="fl-add" class="input">${d.products.filter((p) => p.perish && !d.flash.items.some((f) => f.sku === p.sku)).map((p) => `<option value="${p.sku}">${esc(p.name)}</option>`).join('')}</select><button class="btn xs soft" onclick="A.addFlash()">Thêm</button></div><button class="btn sm mt" onclick="A.saveFlash()">Lưu lịch Flash Sale</button></div>`
        : tab === 'banner' ? `${d.banners.map((b, i) => `<div class="banner${b.img ? ' pic' : ''}" style="background:${b.color};min-height:90px;margin-bottom:8px;opacity:${b.active ? 1 : 0.45}" onclick="A.bannerModal(${i})">${b.img ? `<img src="${esc(b.img)}" alt="${esc(b.title)}">` : `<div class="grow"><h3>${esc(b.title)}</h3><p>${esc(b.sub)}</p></div><span class="big">${icon('leaf')}</span>`}</div><div class="row between mb small"><span class="muted">Bấm banner để sửa</span><label class="row gap">Hiển thị <span class="switch"><input type="checkbox" ${b.active ? 'checked' : ''} onchange="A.toggle('banners',${i})"><span></span></span></label></div>`).join('')}<button class="btn soft" onclick="A.bannerModal('new')">+ Thêm banner</button>`
        : `<div class="card">${d.posts.map((p, i) => `<div class="li"><div class="grow"><div class="t small">${esc(p.title)}</div><div class="s">${p.date}</div><div class="tx-tags">${p.status === 'published' ? '<span class="status ok">Đã đăng</span>' : '<span class="status pending">Nháp</span>'}</div></div><button class="btn xs ${p.status === 'published' ? 'ghost' : ''}" onclick="A.togglePost(${i})">${p.status === 'published' ? 'Gỡ bài' : 'Đăng'}</button></div>`).join('')}</div><div class="row gap mt"><input id="po-t" class="input" placeholder="Tiêu đề bài mới"><button class="btn xs" onclick="A.addPost()">Tạo nháp</button></div>`}</div>`;
    },
  },
  push: {
    title: 'Thông báo đẩy', tab: 'home', desc: 's10', mod: 'push',
    render: () => {
      const auds = [['all', 'Tất cả khách hàng'], ['tier:Silver', 'Hạng Silver'], ['tier:Gold', 'Hạng Gold'], ['tier:Diamond', 'Hạng Diamond'], ['diet:veg', 'Chế độ ăn: chay'], ['diet:eatclean', 'Chế độ ăn: Eat Clean'], ['menu', 'Hay mua theo thực đơn tuần'], ['idle', 'Chưa mua trong 14 ngày']];
      return `<div class="card"><b>Tạo chiến dịch</b><div class="field mt"><label>Tiêu đề</label><input id="pu-t" class="input" placeholder="VD: Bí đỏ mới thu hoạch"></div><div class="field"><label>Nội dung</label><textarea id="pu-b" class="input" rows="2"></textarea></div>
        <div class="field"><label>Tệp khách</label><select id="pu-a" class="input" onchange="$('#pu-reach').textContent=A.reach(this.value).toLocaleString('vi-VN')">${auds.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><span class="small muted">Ước tính tiếp cận: <b id="pu-reach">${A.reach('all').toLocaleString('vi-VN')}</b> thiết bị</span></div>
        <div class="field"><label>Hẹn giờ gửi</label><input id="pu-time" type="datetime-local" class="input" value="${new Date(Date.now() + 864e5).toISOString().slice(0, 11)}18:00"></div>
        <div class="row gap"><button class="btn sm grow" onclick="A.sendCampaign(true)">Gửi ngay</button><button class="btn sm ghost grow" onclick="A.sendCampaign(false)">Hẹn giờ</button></div></div>
        <div class="sec-title"><h3>Chiến dịch</h3></div><div class="card">${DB.data.campaigns.map((c) => `<div class="li"><div class="grow"><div class="t small">${esc(c.title)}</div><div class="s">${esc(c.audience)} · ${esc(c.time)}</div></div>${c.status === 'sent' ? '<span class="status ok">Đã gửi</span>' : '<span class="status pending">Đã hẹn</span>'}</div>`).join('')}</div>
        <div class="sec-title"><h3>Thông báo tự động</h3></div><div class="card">${DB.data.autoNotifs.map((n, i) => `<div class="li"><span class="grow small">${n.name}</span><label class="switch"><input type="checkbox" ${n.on ? 'checked' : ''} onchange="A.toggle('autoNotifs',${i},'on')"><span></span></label></div>`).join('')}</div>`;
    },
  },
  care: {
    title: 'CSKH & đánh giá', tab: 'home', desc: 's11', mod: 'care',
    render: () => {
      const tab = T().cTab; const d = DB.data;
      const prio = { high: ['red', 'Cao'], normal: ['gray', 'Thường'], low: ['gray', 'Thấp'] };
      return `${tabsRow('cTab', [['tickets', `Phiếu hỗ trợ (${d.tickets.filter((t) => t.status !== 'resolved').length})`], ['reviews', 'Đánh giá'], ['faq', 'FAQ & chatbot']])}<div class="mt">${
        tab === 'tickets' ? d.tickets.slice().sort((a, b) => (a.status === 'resolved') - (b.status === 'resolved') || (a.priority === 'high' ? -1 : 1)).map((t) => `<div class="card tap" onclick="App.go('ticket/${t.id}')"><div class="row between"><b class="small">${t.id} · ${t.type === 'return' ? `${icon('camera', 'i')} Đổi trả` : `${icon('help', 'i')} Câu hỏi`}</b><span class="row gap"><span class="tag ${prio[t.priority][0]}">${prio[t.priority][1]}</span>${statusPill(t.status, { new: 'Mới', processing: 'Đang xử lý', resolved: 'Đã xử lý' })}</span></div><div class="small mt">${esc(t.subject)}</div><div class="small muted">${esc(DB.customer(t.customer)?.name)} · ${t.created}</div></div>`).join('')
        : tab === 'reviews' ? d.reviews.map((v, i) => `<div class="card" style="opacity:${v.hidden ? 0.5 : 1}"><div class="row between"><b class="small">${esc(v.customer)}</b><span style="color:var(--gold)">${'★'.repeat(v.stars)}${'☆'.repeat(5 - v.stars)}</span></div><div class="small muted">${v.sku ? esc(PR(v.sku)?.name) : 'Dịch vụ giao hàng'}</div><p class="small" style="margin:6px 0">${esc(v.text)}</p><div class="row gap"><input id="rv-${i}" class="input" value="${esc(v.reply)}" placeholder="Trả lời khách"><button class="btn xs" onclick="A.replyReview(${i})">Gửi</button></div><button class="link mt" onclick="A.toggle('reviews',${i},'hidden')">${v.hidden ? 'Hiện lại' : 'Ẩn (vi phạm quy tắc)'}</button></div>`).join('')
        : `<p class="small muted">Chatbot trong app khách hàng dùng các câu này để trả lời.</p><div id="faq-list">${d.faq.map((f) => `<div class="card faq-row"><input class="input mb" value="${esc(f.q)}"><textarea class="input" rows="2">${esc(f.a)}</textarea></div>`).join('')}</div><div class="row gap mt"><button class="btn sm ghost grow" onclick="$('#faq-list').insertAdjacentHTML('beforeend','<div class=&quot;card faq-row&quot;><input class=&quot;input mb&quot; placeholder=&quot;Câu hỏi&quot;><textarea class=&quot;input&quot; rows=&quot;2&quot; placeholder=&quot;Trả lời&quot;></textarea></div>')">+ Thêm câu</button><button class="btn sm grow" onclick="A.saveFaq()">Lưu FAQ</button></div>`}</div>`;
    },
  },
  ticket: {
    title: (id) => 'Phiếu ' + id, back: true, tab: 'home', desc: 's11', mod: 'care',
    render: (id) => {
      const t = DB.data.tickets.find((x) => x.id === id); const o = t.orderId ? DB.order(t.orderId) : null;
      const photo = t.photo || o?.returnReq?.photo;
      return `<div class="card"><div class="row between"><b>${esc(t.subject)}</b>${statusPill(t.status, { new: 'Mới', processing: 'Đang xử lý', resolved: 'Đã xử lý' })}</div><div class="small muted">${esc(DB.customer(t.customer)?.name)} · ${t.created}${o ? ` · <a class="link" onclick="App.go('order/${o.id}')">Đơn ${o.id}</a>` : ''}</div><p class="small">${esc(t.msg)}</p>${photo ? `<img src="${photo}" alt="Ảnh khách gửi" style="width:100%;border-radius:12px">` : t.type === 'return' ? `<div class="note-box small">${icon('camera', 'i')} Ảnh khách gửi (bản mẫu không có ảnh)</div>` : ''}${o?.returnReq ? `<div class="small mt">Hoàn về: <b>${{ wallet: 'Ví / phương thức ban đầu', bank: 'Ngân hàng', points: 'Điểm', voucher: 'Voucher' }[o.returnReq.refundTo]}</b></div>` : ''}</div>
        <div class="card"><div class="row gap wrap"><span class="small">Ưu tiên</span>${['high', 'normal', 'low'].map((p) => `<button class="chip ${t.priority === p ? 'on' : ''}" onclick="A.ticketPriority('${id}','${p}')">${{ high: 'Cao', normal: 'Thường', low: 'Thấp' }[p]}</button>`).join('')}</div><div class="row gap wrap mt"><span class="small">Tiến độ</span>${['new', 'processing', 'resolved'].map((s) => `<button class="chip ${t.status === s ? 'on' : ''}" onclick="A.ticketStatus('${id}','${s}')">${{ new: 'Mới', processing: 'Đang xử lý', resolved: 'Xong' }[s]}</button>`).join('')}</div></div>
        ${(t.replies || []).map((r) => `<div class="bubble me" style="margin-left:auto;margin-top:8px">${esc(r.text)}<div style="font-size:10px;opacity:.7">${esc(r.by)} · ${hm(r.t)}</div></div>`).join('')}
        <div class="field mt"><label>Trả lời khách</label><textarea id="tk-reply" class="input" rows="2"></textarea></div><button class="btn sm" onclick="A.ticketReply('${id}')">Gửi trả lời</button>
        ${t.type === 'return' && o?.returnReq && !['approved', 'refunded', 'rejected'].includes(o.returnReq.status) ? `<div class="row gap mt2"><button class="btn acc" onclick="A.approveReturn('${id}',true)">Duyệt hoàn tiền</button><button class="btn ghost" onclick="A.approveReturn('${id}',false)">Từ chối</button></div>` : ''}`;
    },
  },
  settings: {
    title: 'Cấu hình hệ thống', tab: 'home', desc: 's12', mod: 'settings',
    render: () => {
      const s = DB.data.settings;
      const num = (k, l) => `<div class="field grow"><label>${l}</label><input id="se-${k}" type="number" step="1000" class="input" value="${s[k]}"></div>`;
      const list = (key, id, ph) => `<div class="chips wrap mt">${s[key].map((x, i) => `<span class="chip">${esc(x)} <a style="cursor:pointer" onclick="A.listDel('${key}',${i})">✕</a></span>`).join('')}</div><div class="row gap mt"><input id="${id}" class="input" placeholder="${ph}"><button class="btn xs soft" onclick="A.listAdd('${key}','${id}')">Thêm</button></div>`;
      return `<div class="card"><b>${icon('truck', 'i')} Giao hàng</b><div class="row gap mt">${num('baseShip', 'Phí giao cơ bản')}${num('chillFee', 'Phí giao lạnh / đợt thêm')}</div><div class="row gap">${num('freeMin', 'Miễn phí giao từ')}${num('otpLimit', 'Yêu cầu OTP từ')}</div><button class="btn sm" onclick="A.saveSettings()">Lưu</button></div>
        <div class="card"><b>${icon('bolt', 'i')} Khu vực giao nhanh</b>${list('fastAreas', 'se-area', 'VD: Quận 7')}</div>
        <div class="card"><b>${icon('clock', 'i')} Khung giờ giao</b>${list('slots', 'se-slot', 'VD: 11:00–13:00')}</div>
        <div class="card"><b>${icon('plug', 'i')} Kết nối</b>${s.integrations.map((g, i) => `<div class="li"><div class="grow"><div class="t small">${esc(g.name)}</div><div class="s">${g.type}</div></div><span class="status ${g.on ? 'ok' : 'cancelled'}">${g.on ? 'Hoạt động' : 'Tắt'}</span><label class="switch"><input type="checkbox" ${g.on ? 'checked' : ''} onchange="A.integ(${i})"><span></span></label></div>`).join('')}</div>
        ${dataCard()}`;
    },
  },
  audit: {
    title: 'Nhật ký chỉnh sửa', back: true, tab: 'me', desc: 's1', mod: 'audit',
    render: () => `<p class="small muted">Ghi lại mọi thay đổi về giá, tồn kho, đơn hàng và cấu hình.</p><div class="card">${DB.data.audit.map((a) => `<div class="li"><div class="grow"><div class="t small">${esc(a.action)}</div><div class="s">${esc(a.user)} · ${esc(a.role)}</div></div><span class="small muted">${hm(a.t)}</span></div>`).join('')}</div>`,
  },
  me: {
    title: 'Tài khoản', tab: 'me', desc: 's1',
    render: () => `<div class="card row gap"><span class="logo-mark" style="width:50px;height:50px;border-radius:50%">${esc(T().user[0].toUpperCase())}</span><div class="grow"><b>${esc(T().user)}</b><div class="small muted">${role().name}</div><span class="tag">2FA ${T().otpVia === 'email' ? 'Email' : 'SMS'} đang bật</span></div></div>
      <div class="card"><b>Phân quyền theo vai trò</b><table class="tbl mt"><tr><th>Vai trò</th><th>Được truy cập</th></tr>${Object.entries(ROLES).map(([k, r]) => `<tr style="${k === T().role ? 'background:var(--pri-l)' : ''}"><td class="small strong">${r.name}</td><td class="small">${r.mods.length === 12 ? 'Toàn bộ' : r.mods.map((m) => MODS[m][1]).join(', ')}</td></tr>`).join('')}</table></div>
      <div class="card menu-list"><div class="li"><span class="ico sm">${icon('globe')}</span><span class="grow t">Ngôn ngữ</span>${I18N.switcher()}</div>${can('audit') ? `<div class="li tap" onclick="App.go('audit')"><span class="ico sm">${icon('list')}</span><span class="grow t">Nhật ký chỉnh sửa</span><span class="chev">›</span></div>` : ''}<div class="li tap" onclick="T().pendingRole='${T().role}';A.logout()"><span class="ico sm">${icon('refresh')}</span><span class="grow t">Đổi vai trò (đăng nhập lại)</span><span class="chev">›</span></div></div>
      <button class="btn ghost mt" onclick="A.logout()">Đăng xuất</button>`,
  },
};

function dataCard() {
  return `<div class="card"><b>${icon('data', 'i')} Dữ liệu của app</b><p class="small muted">App không có máy chủ: chỉnh sửa được lưu trong trình duyệt này. Để mọi người thấy bản đã sửa, bấm "Xuất data.js", chép đè vào thư mục <b>js/</b> của app rồi đẩy lên GitHub.</p>
    <div class="col"><button class="btn sm" onclick="A.exportData()">${icon('down', 'i')} Xuất data.js</button><label class="btn sm ghost">${icon('up', 'i')} Nhập data.js / JSON<input type="file" accept=".js,.json" hidden onchange="A.importData(this)"></label><button class="btn sm ghost" onclick="A.resetData()">${icon('refresh', 'i')} Khôi phục mặc định</button></div></div>`;
}

App.init({
  key: 'organica_staff',
  roleLabel: 'Nhân viên',
  flowSource: 'Bảng 7',
  home: 'home',
  start: () => (T().in ? 'home' : 'login'),
  guard: (name) => {
    if (!T().in && name !== 'login' && !(name === 'otp' && A.passed)) return 'login';
    const sc = sscreens[name];
    if (T().in && sc?.mod && !can(sc.mod)) return 'denied';
    return null;
  },
  isMember: () => true,
  lockHtml: () => '',
  screens: sscreens,
  desc: SDESC,
  flow: SFLOW,
  tabs: [
    { tab: 'home', route: 'home', icon: 'grid', label: 'Trang chủ' },
    { tab: 'orders', route: 'orders', icon: 'receipt', label: 'Đơn hàng' },
    { tab: 'products', route: 'products', icon: 'box', label: 'Sản phẩm' },
    { tab: 'dash', route: 'dashboard', icon: 'chart', label: 'Báo cáo' },
    { tab: 'me', route: 'me', icon: 'user', label: 'Tài khoản' },
  ],
  defaults: { in: false, role: 'super', user: 'admin', pendingRole: 'super', pendingUser: '', otpVia: 'sms', period: 'week', pq: '', pcat: '', invf: 'all', rTab: 'list', rMeal: 'all', rq: '', of: 'all', payTab: 'tx', cq: '', prTab: 'voucher', cTab: 'tickets', newImg: '' },
});
