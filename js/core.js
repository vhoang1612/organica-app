// Phần dùng chung cho cả hai giao diện: lưu dữ liệu, điều hướng, khung điện thoại, bảng mô tả.
const $ = (s, el = document) => el.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString('vi-VN') + 'đ';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const localDate = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const dmy = (d) => new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString(LOCALE, { weekday: 'short', day: '2-digit', month: '2-digit' });
const hm = (d) => new Date(d).toLocaleString(LOCALE, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

const CAT = { veg: 'Rau củ quả', meat: 'Thịt, hải sản & trứng', dry: 'Đồ khô & gia vị hữu cơ', care: 'Mỹ phẩm & chăm sóc nhà cửa' };
const DIET = { home: 'Cơm nhà', eatclean: 'Eat Clean', weightloss: 'Giảm cân', veg: 'Ăn chay', health: 'Cải thiện sức khỏe' };
const GROUP = { pregnant: 'Mẹ bầu', baby: 'Bé ăn dặm', elder: 'Người lớn tuổi', busy: 'Dân văn phòng bận rộn' };
const MEAL = { B: 'Bữa sáng', L: 'Bữa trưa', D: 'Bữa tối' };
const PROTEIN = { ga: 'gà', heo: 'heo', ca: 'cá', tom: 'tôm', bo: 'bò', trung: 'trứng', dau: 'đậu phụ', chay: 'rau củ' };
const ORDER_STATUS = { pending: 'Chờ xác nhận', packing: 'Đang soạn hàng', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy' };
const PAY = {
  cod: { name: 'Thanh toán khi nhận hàng (COD)', logo: 'cod' },
  momo: { name: 'Ví MoMo', logo: 'momo' },
  zalopay: { name: 'ZaloPay', logo: 'zalopay' },
  vnpay: { name: 'VNPay', logo: 'vnpay' },
  shopeepay: { name: 'ShopeePay', logo: 'shopeepay' },
  vietqr: { name: 'Chuyển khoản VietQR', logo: 'vietqr' },
  card: { name: 'Thẻ quốc tế Visa / Mastercard / JCB', logo: 'visa' },
};
const PAY_STATUS = { paid: 'Đã thanh toán', cod_pending: 'Chờ thu COD', failed: 'Thất bại', refund_due: 'Chờ hoàn tiền', refunded: 'Đã hoàn tiền', pending: 'Chờ thanh toán' };

// Logo thật: file trong assets/payments (đặt đúng tên file là app tự dùng), một số logo lấy từ Wikimedia Commons.
// Thiếu file thì hiện tên phương thức thay thế.
const WM = 'https://upload.wikimedia.org/wikipedia/commons/';
const LOGO = {
  momo: 'assets/payments/momo.png', vnpay: 'assets/payments/vnpay.png', shopeepay: 'assets/payments/shopeepay.png', cod: 'assets/payments/cod.png',
  zalopay: WM + 'a/ad/Zalopay_horizontal_logo_2025.svg', vietqr: WM + '6/68/VietQR_Logo.svg', jcb: WM + '4/40/JCB_logo.svg',
  visa: 'assets/payments/visa.svg', mastercard: 'assets/payments/mastercard.svg',
};
const logoImg = (key, label, cls) => `<img class="paylogo ${cls}" src="${LOGO[key]}" alt="${esc(label)}" onerror="this.outerHTML='<b class=paylogo-txt>${esc(label)}</b>'">`;
function payLogo(method, big) {
  const cls = big ? 'big' : '';
  if (method === 'card') return `<span class="paylogo-row">${logoImg('visa', 'VISA', cls)}${logoImg('mastercard', 'MC', cls)}${logoImg('jcb', 'JCB', cls)}</span>`;
  return logoImg(PAY[method].logo, { cod: 'COD', momo: 'MoMo', zalopay: 'ZaloPay', vnpay: 'VNPAY', shopeepay: 'ShopeePay', vietqr: 'VietQR' }[method], cls);
}

// Ảnh sản phẩm: ảnh nhân viên tải lên > file assets/products/<SKU>.jpg > icon.
function pimg(p, cls = '') {
  const src = p.img || `assets/products/${p.sku}.jpg`;
  return `<div class="pimg ${cls}" data-cat="${p.cat}"><span>${icon('box')}</span><img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()"></div>`;
}

// Ảnh món ăn: file assets/recipes/<mã món>.jpg, không có thì hiện icon.
const rimg = (r, cls = '') => `<div class="pimg ${cls}"><span>${icon('chef')}</span><img src="assets/recipes/${r.id}.jpg" alt="" loading="lazy" onerror="this.remove()"></div>`;

const GIFT_BACK = 'Trả lại điểm món quà bỏ khỏi giỏ';
// Chữ thường, mỗi từ cách nhau một dấu cách, có dấu cách hai đầu: để so nguyên từ tiếng Việt (\b của JS không hiểu chữ có dấu).
const wordsOf = (s) => ` ${String(s ?? '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const ALLERGEN_IN = {
  'tôm': / (tôm|tép) /, 'cá': / (cá|nước mắm) /, 'trứng': / (trứng|mayonnaise) /, 'đậu nành': / (đậu (phụ|hũ|hủ|nành|tương)|tàu hũ|nước tương|xì dầu|miso) /,
  'gluten': / (mì|lúa mạch|yến mạch|soba|nước tương|xì dầu) /, 'hạt': / (hạt điều|hạnh nhân|đậu phộng|lạc|óc chó|macca|hạt dẻ) /,
};

const DB = {
  KEY: 'organica_db',
  data: null,
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { /* dữ liệu hỏng thì dùng lại mặc định */ }
    // Bản 1 → 2 chỉ đổi banner trang chủ: giữ nguyên đơn hàng, giỏ hàng... đã lưu.
    if (d && d.version === 1) { d.banners = structuredClone(SEED.banners); d.version = 2; }
    // Bản 4 → 5 tách "Thực phẩm tươi" thành danh mục Rau củ quả và Thịt, bỏ sản phẩm gộp RAU24: giữ nguyên dữ liệu đã lưu.
    if (d && d.version === 4) {
      d.products = d.products.filter((p) => p.sku !== 'RAU24' || d.orders.some((o) => o.items.some((i) => i.sku === 'RAU24')));
      d.products.forEach((p) => { if (p.cat === 'fresh') p.cat = p.sku.startsWith('TH') ? 'meat' : 'veg'; });
      d.version = 5;
    }
    // Bản 5 → 6 thêm đánh giá khen mẫu cho từng sản phẩm: giữ nguyên dữ liệu đã lưu.
    if (d && d.version === 5) {
      const has = new Set(d.reviews.map((v) => v.id));
      d.reviews.push(...structuredClone(SEED.reviews.filter((v) => !has.has(v.id))));
      d.version = 6;
    }
    // Bản 6 → 7 thêm đơn mẫu đang giao (OG10298): giữ nguyên dữ liệu đã lưu, bỏ qua nếu cửa hàng đã xóa sản phẩm trong đơn.
    if (d && d.version === 6) {
      const o = SEED.orders.find((x) => x.id === 'OG10298');
      if (!d.orders.some((x) => x.id === o.id) && o.items.every((i) => d.products.some((p) => p.sku === i.sku))) d.orders.unshift(structuredClone(o));
      d.version = 7;
    }
    this.data = d && d.version === SEED.version ? d : structuredClone(SEED);
    // Sản phẩm cửa hàng đã xóa vẫn giữ tên, ảnh ở đây cho đơn cũ, công thức, mục yêu thích. Dữ liệu lưu trước khi có mục này thì lấy lại từ dữ liệu gốc.
    this.data.removed ||= SEED.products.filter((p) => !this.data.products.some((x) => x.sku === p.sku)).map((p) => this.archived(p));
    // Đơn COD xác nhận bằng OTP trước đây bị ghi "đã thanh toán" lúc đặt: chưa giao xong thì vẫn là chờ thu tiền.
    this.data.orders.forEach((o) => { if (o.pay.method === 'cod' && o.pay.status === 'paid' && !(o.deliveries.some((d) => d.status === 'delivered') && o.deliveries.every((d) => d.cancelled || d.status === 'delivered'))) o.pay.status = 'cod_pending'; });
    // Đã bỏ phương thức Napas: đơn cũ lưu trong trình duyệt chuyển sang thẻ để không lỗi khi hiển thị.
    [...this.data.orders.map((o) => o.pay), ...(this.data.failedTx || [])].forEach((x) => { if (x.method === 'napas') x.method = 'card'; });
    // Voucher đổi điểm trước đây chưa lưu người đổi: tìm lại theo lịch sử điểm.
    this.data.vouchers.forEach((v) => { if (/^DOI\d{5}$/.test(v.code) && !v.owner) v.owner = this.data.customers.find((c) => c.pointsHist?.some((h) => h.text === 'Đổi ' + v.name))?.id; });
    return this.data;
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); return true; } catch (e) { App.toast('Bộ nhớ trình duyệt đã đầy. Hãy dùng ảnh nhỏ hơn hoặc xuất dữ liệu.'); return false; }
  },
  reset() { localStorage.removeItem(this.KEY); this.load(); },
  archived: (p) => ({ ...p, stock: 0, batches: [], removed: true }),
  product(sku) { const has = (p) => p.sku === sku; return this.data.products.find(has) || this.data.removed?.find(has); },
  // Chất gây dị ứng của món: nhân viên khai báo cộng với những gì suy ra từ nguyên liệu và cách nấu (nước mắm có cá, nước tương có đậu nành và lúa mì).
  recipeText(r) { return wordsOf([r.name, ...r.ing.map((i) => this.product(i.sku)?.name), ...r.steps].join(' ')); },
  allergens(r) { const t = this.recipeText(r); return [...new Set([...r.allergens, ...Object.keys(ALLERGEN_IN).filter((a) => ALLERGEN_IN[a].test(t))])]; },
  recipe(id) { return this.data.recipes.find((r) => r.id === id); },
  order(id) { return this.data.orders.find((o) => o.id === id); },
  customer(id) { return this.data.customers.find((c) => c.id === id); },
  orderStatus(o) {
    if (o.cancelled) return 'cancelled';
    const ds = o.deliveries.filter((d) => !d.cancelled).map((d) => d.status);
    if (!ds.length) return 'cancelled';
    if (ds.every((s) => s === 'delivered')) return 'delivered';
    if (ds.every((s) => s === 'pending')) return 'pending';
    return ds.includes('shipping') ? 'shipping' : 'packing';
  },
  tier(lifetime) { return [...this.data.membership.tiers].reverse().find((t) => lifetime >= t.min); },
  // Mọi thay đổi điểm đi qua đây để số dư, hạng và lịch sử luôn khớp. lifetime là phần tính vào hạng.
  addPoints(c, pts, text, lifetime = Math.max(0, pts)) {
    if (!c || !pts) return;
    const before = c.points;
    c.points = Math.max(0, before + pts); c.lifetime = Math.max(0, c.lifetime + lifetime);
    (c.pointsHist ||= []).unshift({ t: new Date().toISOString(), text, pts: c.points - before });
  },
  // Đơn bị hủy: trả điểm đã dùng, thu lại điểm đã cộng (chỉ một lần cho mỗi đơn).
  undoPoints(o, why = 'đã hủy') {
    if (o.pointsUndone) return;
    o.pointsUndone = true;
    const c = this.customer(o.customer); const earned = o.earn ?? Math.floor(o.total / this.data.membership.perAmount); // đơn cũ chưa lưu earn
    this.addPoints(c, o.pointsUsed || 0, `Hoàn điểm đã dùng cho đơn ${o.id}`, 0);
    this.refundGifts(o.gifts, `Hoàn điểm đổi quà của đơn ${o.id}`);
    this.addPoints(c, -earned, `Thu lại điểm đơn ${o.id} ${why}`, -earned);
  },
  // Trả hàng của các đợt đã hủy về kho, mỗi đợt chỉ một lần.
  restock(o) {
    deliveryLines(o).forEach((ls, i) => {
      const d = o.deliveries[i]; if (!d.cancelled || d.restocked) return;
      d.restocked = true; ls.forEach((l) => { const p = this.product(l.sku); if (p && !p.removed) p.stock += l.qty; });
    });
  },
  // Trừ bớt tiền khỏi đơn (hủy đợt, trả hàng) và thu lại điểm đã cộng cho phần đó. Số tiền cổng ghi nhận giảm theo để đối soát không lệch.
  cutTotal(o, amount, text) {
    const per = this.data.membership.perAmount; const earned = o.earn ?? Math.floor(o.total / per);
    o.total -= amount; o.pay.gatewayAmount -= amount;
    o.earn = Math.min(earned, Math.floor(o.total / per));
    this.addPoints(this.customer(o.customer), o.earn - earned, text, o.earn - earned);
  },
  // Hàng khách đã nhận nên được đổi trả, gộp các đợt đã giao.
  returnable(o) {
    const by = {};
    deliveryLines(o).forEach((ls, i) => { if (o.deliveries[i].cancelled || o.deliveries[i].status !== 'delivered') return; ls.forEach((l) => { const x = (by[l.sku] ||= { sku: l.sku, qty: 0, total: 0 }); x.qty += l.qty; x.total += l.total; }); });
    return Object.values(by);
  },
  // Khách trả lại mọi thứ trong đơn: hoàn cả phí giao và điểm đã dùng.
  returnsAll(o) { return o.deliveries.every((d) => d.cancelled || d.status === 'delivered') && this.returnable(o).every((l) => o.returnReq.items.includes(l.sku)); },
  returnAmount(o) { return this.returnsAll(o) ? o.total : Math.min(o.total, this.returnable(o).filter((l) => o.returnReq.items.includes(l.sku)).reduce((t, l) => t + l.total, 0)); },
  // Các khoản kế toán còn phải hoàn: đợt đã hủy (d<số đợt>), cả đơn đã hủy, đổi trả đã duyệt.
  dueRefunds(o) {
    const l = o.deliveries.filter((d) => d.refundDue).map((d) => ({ key: 'd' + d.no, amount: d.refund, why: `Hủy đợt ${d.no}` }));
    if (this.payStatus(o) === 'refund_due') l.push({ key: 'order', amount: o.total, why: 'Đơn đã hủy' });
    if (o.returnReq?.status === 'approved') l.push({ key: 'return', amount: this.returnAmount(o), why: 'Đổi trả đã được CSKH duyệt: ' + o.returnReq.reason });
    return l;
  },
  payStatus(o) { return o.cancelled && o.pay.status === 'paid' && o.total > 0 ? 'refund_due' : o.pay.status; },
  // Voucher riêng của một khách, dùng một lần.
  ownVoucher(owner, prefix, v) {
    let code; do code = prefix + String(Math.random()).slice(2, 7).padEnd(5, '0'); while (this.data.vouchers.some((x) => x.code === code));
    this.data.vouchers.push({ code, type: 'amount', max: v.value, rule: 'all', active: true, owner, ...v });
  },
  // Món đổi bằng điểm: gifts là danh sách { cost, by }, mỗi món một phần tử, by là khách đã trả điểm.
  refundGifts(gifts, text) { (gifts || []).forEach((g) => this.addPoints(this.customer(g.by), g.cost, text, 0)); },
  // Tiền của một dòng hàng trong giỏ hoặc trong đơn, món đổi điểm (free) không tính tiền.
  lineTotal(i) { return (i.qty - (i.free || 0)) * i.price; },
  flashPrice(p) { const f = this.data.flash.items.find((i) => i.sku === p.sku); return f ? Math.round(p.price * (1 - f.pct / 100) / 1000) * 1000 : null; },
};

// Mã sản phẩm của một đợt giao. Đơn mẫu không lưu sẵn: hàng khô và nửa đầu hàng tươi đi đợt 1.
function skusOf(o, d) {
  if (d.skus) return d.skus;
  const all = o.items.map((i) => i.sku);
  if (o.deliveries.length === 1) return all;
  const per = all.filter((s) => DB.product(s)?.perish); const half = Math.ceil(per.length / 2);
  return d.no === 1 ? [...all.filter((s) => !DB.product(s)?.perish), ...per.slice(0, half)] : per.slice(half);
}
// Sản phẩm của từng đợt kèm số lượng, số quà và thành tiền. Trừ dần phần đã xếp nên cộng các đợt luôn bằng tiền hàng của đơn.
function deliveryLines(o) {
  const left = Object.fromEntries(o.items.map((i) => [i.sku, { qty: i.qty, free: i.free || 0 }]));
  return o.deliveries.map((d) => skusOf(o, d).filter((sku) => left[sku]?.qty).map((sku) => {
    const l = left[sku]; const { price } = o.items.find((i) => i.sku === sku);
    const qty = Math.min(l.qty, d.qty?.[sku] ?? l.qty); const free = Math.min(l.free, qty);
    l.qty -= qty; l.free -= free;
    return { sku, qty, free, price, total: DB.lineTotal({ qty, free, price }) };
  }));
}

// Các dòng tiền của một đơn, hai giao diện dùng chung để khách và nhân viên thấy cùng cách tính.
function orderSums(o) {
  const cut = o.deliveries.reduce((t, d) => t + (d.refund || 0), 0); const back = o.pay.status === 'refunded' ? 0 : o.returnReq?.refunded;
  return [['Tạm tính', fmt(o.subtotal)], ['Phí giao', fmt(o.ship)], o.discount && [`Giảm giá${o.voucher ? ' (' + o.voucher + ')' : ''}`, '−' + fmt(o.discount)], cut && ['Trừ đợt đã hủy', '−' + fmt(cut)], back && ['Hoàn tiền đổi trả', '−' + fmt(back)]]
    .filter(Boolean).map(([k, v]) => `<div class="row between small mt"><span class="muted">${k}</span><span>${v}</span></div>`).join('');
}

const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  chef: '<path d="M6 13.9A4 4 0 0 1 7 6a5 5 0 0 1 10 0 4 4 0 0 1 1 7.9V20H6z"/><path d="M6 17h12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v-4M12 15V7M17 15v-6"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  spark: '<path d="M10 4l1.9 5.1L17 11l-5.1 1.9L10 18l-1.9-5.1L3 11l5.1-1.9z"/><path d="M18.5 3v4M16.5 5h4M18.5 16v4M16.5 18h4"/>',
  fridge: '<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M5.5 10h13M9 5.5V7M9 13v3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4L3 9.5M3 4.5v5h5M4 13a8 8 0 0 0 14.3 4l2.7-2.5M21 19.5v-5h-5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  chat: '<path d="M21 11.5a8 8 0 0 1-8 8c-1.4 0-2.7-.3-3.8-.9L4 20l1.4-4.6A8 8 0 1 1 21 11.5z"/><path d="M9 10h8M9 13.5h5"/>',
  ticket: '<path d="M3 8.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V10a2 2 0 0 0 0 4v1.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  gem: '<path d="M7 4h10l4 5.5L12 20.5 3 9.5z"/><path d="M3 9.5h18M9 9.5l3 11 3-11L12 4z"/>',
  pin: '<path d="M12 21.5s7-6.6 7-12a7 7 0 0 0-14 0c0 5.4 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.5"/>',
  heart: '<path d="M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2c0 6.2-9 11.7-9 11.7z"/>',
  news: '<path d="M4 4.5h13V18a2.5 2.5 0 0 0 2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V5a.5.5 0 0 1 .5-.5z"/><path d="M17 9h4v9a2 2 0 0 1-2 2.5M7 8.5h6.5M7 12.5h6.5M7 16h4"/>',
  store: '<path d="M4.5 4h15L21 9.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M4.5 12.5V20h15v-7.5M10 20v-4.5h4V20"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  key: '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3L20 3.5M16 7.5l3 3"/>',
  face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M9 14.5a4.2 4.2 0 0 0 6 0"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z"/>',
  trash: '<path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5L7 20.5h10l1-14M10 10.5v6M14 10.5v6"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  phone: '<path d="M5 3.5h3.5l1.8 4.5-2.3 1.7a12 12 0 0 0 6.3 6.3l1.7-2.3 4.5 1.8V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.7a2 2 0 0 1 2-2.2z"/>',
  truck: '<path d="M2.5 6h11.5v11H2.5zM14 10h4l3.5 3.5V17H14"/><circle cx="7" cy="17.5" r="2" fill="#fff"/><circle cx="17.5" cy="17.5" r="2" fill="#fff"/>',
  leaf: '<path d="M5 19C4 10 9 4.5 20 4c.5 10-5 16-13 14"/><path d="M4 21c2-5 5-8.5 10-11"/>',
  promo: '<path d="M4 9.5v5h3.5L17 19.5v-15L7.5 9.5z"/><path d="M8 14.5l1.5 6H12l-1-4.5M20 10v4"/>',
  camera: '<path d="M4 7.5h3.5L9.5 5h5l2 2.5H20a1 1 0 0 1 1 1V19H3V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  star: '<path d="M12 3.5l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/>',
  offline: '<path d="M2.5 9a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0M9.5 16.5a4 4 0 0 1 5 0M12 20h.01M4 3l16 18"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  data: '<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8"/>',
  down: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>',
  up: '<path d="M12 15.5v-11M7.5 9L12 4.5 16.5 9M5 20h14"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
  scan: '<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16M7.5 8v8M10.5 8v8M13.5 8v8M16.5 8v8"/>',
  plane: '<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  bowl: '<path d="M3 11.5h18a9 9 0 0 1-6 8.5H9a9 9 0 0 1-6-8.5z"/><path d="M7 11.5c0-3 2-5 5-5s5 2 5 5M12 6.5c0-2 1.2-3.5 3.5-3.5 0 2-1.2 3.5-3.5 3.5z"/>',
  book: '<path d="M12 6.5C10 4.8 7 4.5 3 4.5v14c4 0 7 .3 9 2 2-1.7 5-2 9-2v-14c-4 0-7 .3-9 2zM12 6.5v14"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  warehouse: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  note: '<path d="M5 3.5h14v11L13.5 20.5H5z"/><path d="M19 14.5h-5.5v6M8.5 8h7M8.5 12h4"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3.5a6 6 0 0 1-12 0zM12 17.5V21"/>',
  trend: '<path d="M3 6.5l6.5 6.5 4-4L21 16.5"/><path d="M15.5 16.5H21V11"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 4 2.5c-.9.5-1.3 1-1.3 2M12 17h.01"/>',
  print: '<path d="M7 9V3.5h10V9M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H17"/><path d="M7 14h10v6.5H7z"/>',
  check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
  snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.5 4L12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
};
const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

// Ô nhập khác với lúc vẽ trang, tức là người dùng đã sửa mà chưa lưu. Thanh kéo lưu ngay khi kéo nên bỏ qua.
const edited = (el) => (el.type === 'range' ? false : el.type === 'checkbox' || el.type === 'radio' ? el.checked !== el.defaultChecked
  : el.tagName === 'SELECT' ? el.selectedIndex !== Math.max(0, [...el.options].findLastIndex((x) => x.defaultSelected)) : el.value !== el.defaultValue);
const FIELDS = '#screen :is(input, textarea, select)';

const App = {
  cfg: null,
  state: null,
  current: null,
  init(cfg) {
    this.cfg = cfg;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(cfg.key) || '{}'); } catch (e) { /* bỏ qua */ }
    this.state = Object.assign(structuredClone(cfg.defaults), saved);
    DB.load();
    cfg.onLoad?.(saved);
    this.cleanCart();
    window.addEventListener('hashchange', () => { this.close(); this.render(); });
    window.addEventListener('storage', (e) => { if (e.key === DB.KEY) this.sync(); });
    $('#desc-fab').onclick = () => document.body.classList.toggle('show-desc');
    this.render();
    setInterval(() => document.querySelectorAll('[data-clock]').forEach((el) => (el.textContent = new Date().toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }))), 10000);
  },
  // Bỏ khỏi giỏ các sản phẩm đã bị xóa khỏi cửa hàng.
  cleanCart() {
    if (this.state.cart) Object.keys(this.state.cart).forEach((sku) => { const p = DB.product(sku); if (p && !p.removed) return; DB.refundGifts(this.state.cart[sku].gifts, GIFT_BACK); DB.save(); delete this.state.cart[sku]; this.save(); });
  },
  save() { localStorage.setItem(this.cfg.key, JSON.stringify(this.state)); },
  go(route) { if (location.hash.slice(1) === route) this.render(); else location.hash = route; },
  back() { if (history.length > 1) history.back(); else this.go(this.cfg.home); },
  parse() {
    const [name, ...params] = location.hash.slice(1).split('/').map(decodeURIComponent);
    return { name: name || this.cfg.start(), params };
  },
  refresh() { this.render(true); },
  // Tab khác vừa đổi dữ liệu. Đang gõ, hoặc form còn ô chưa lưu, thì chỉ thay các phần [data-live] (điểm, hạng), không vẽ lại cả trang kẻo mất chữ.
  sync() {
    const old = this.cfg.beforeSync?.();
    if (document.activeElement?.matches('input, textarea, select') || [...document.querySelectorAll(FIELDS)].some(edited) || document.querySelectorAll(FIELDS).length !== this._fields) {
      DB.load();
      const t = document.createElement('template');
      t.innerHTML = this.bodyHtml(this.current.sc, this.current.params);
      const fresh = t.content.querySelectorAll('[data-live]');
      document.querySelectorAll('#screen [data-live]').forEach((el, i) => { if (fresh[i]) el.innerHTML = fresh[i].innerHTML; });
    } else this.render(true);
    this.cfg.onSync?.(old); // phần nằm trong cửa sổ đang mở
  },
  bodyHtml(sc, params) { return sc.member && !this.cfg.isMember() ? this.cfg.lockHtml(sc.member) : sc.render(...params); },
  render(keepScroll) {
    DB.load();
    const { name, params } = this.parse();
    const redirect = this.cfg.guard(name);
    if (redirect && redirect !== name) { location.replace('#' + redirect); return; }
    const sc = this.cfg.screens[name] || this.cfg.screens[this.cfg.home];
    const prevBody = $('#screen .body');
    const top = keepScroll && prevBody ? prevBody.scrollTop : 0;
    this.current = { name, params, sc };
    const title = typeof sc.title === 'function' ? sc.title(...params) : sc.title;
    $('#screen').innerHTML =
      (sc.header === false ? '' : `<header class="hdr">${sc.back ? '<button class="ic back" onclick="App.back()" aria-label="Quay lại">‹</button>' : ''}<h1>${esc(title)}</h1><div class="hdr-act">${sc.actions ? sc.actions(...params) : ''}</div></header>`) +
      `<div class="body ${sc.cls || ''}">${this.bodyHtml(sc, params)}</div>`;
    $('#screen .body').scrollTop = top;
    const showTabs = sc.tabs !== false;
    $('#tabbar').hidden = !showTabs;
    if (showTabs) $('#tabbar').innerHTML = this.cfg.tabs.map((t) => `<button class="${sc.tab === t.tab ? 'on' : ''}" onclick="App.go('${t.route}')">${icon(t.icon)}<span>${t.label}</span>${t.badge ? `<i class="badge" ${t.badge() ? '' : 'hidden'}>${t.badge()}</i>` : ''}</button>`).join('');
    this.renderDesc(sc.desc);
    updateFades();
    if (sc.after && !(sc.member && !this.cfg.isMember())) sc.after(...params);
    this._fields = document.querySelectorAll(FIELDS).length; // dòng vừa thêm vào form (nguyên liệu, FAQ) cũng là chưa lưu
  },
  renderDesc(key) {
    const d = this.cfg.desc[key] || this.cfg.desc[this.cfg.flow[0].key];
    const flowKey = d.flow || key;
    $('#desc').innerHTML = `
      <div class="desc-head"><span class="kicker">Mô tả chức năng</span><h2>${d.title}</h2><p class="lead">${d.summary}</p></div>
      <section><h3>Yêu cầu chức năng</h3><ul class="reqs">${d.reqs.map((r) => `<li>${r}</li>`).join('')}</ul></section>
      ${d.tryit ? `<section><h3>Thử ngay trên điện thoại</h3><ol class="tryit">${d.tryit.map((r) => `<li>${r}</li>`).join('')}</ol></section>` : ''}
      <section class="flow"><h3>Sơ đồ chức năng (${this.cfg.flowSource})</h3><div class="flow-grid">${this.cfg.flow.map((f) => `<button class="${f.key === flowKey ? 'on' : ''}" onclick="App.go('${f.route}');document.body.classList.remove('show-desc')"><b>${f.no}</b>${f.name}</button>`).join('')}</div></section>`;
  },
  toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(this._t); this._t = setTimeout(() => t.classList.remove('on'), 2400);
  },
  modal(html) { $('#modal-root').innerHTML = `<div class="sheet-bg" onclick="App.close()"><div class="sheet" onclick="event.stopPropagation()"><div class="grab"></div>${html}</div></div>`; },
  close() { $('#modal-root').innerHTML = ''; },
  confirm(msg, onYes, yesLabel = 'Đồng ý') {
    this._yes = onYes;
    this.modal(`<p class="confirm-msg">${msg}</p><div class="row gap"><button class="btn ghost" onclick="App.close()">Hủy</button><button class="btn danger" onclick="App.close();App._yes()">${yesLabel}</button></div>`);
  },
  download(name, text, type = 'text/plain') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

// Thu nhỏ ảnh tải lên để không làm đầy bộ nhớ trình duyệt.
function resizeImage(file, max = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// Hàng chip, danh sách sản phẩm và banner cuộn ngang: trên máy tính kéo bằng chuột hoặc lăn chuột để cuộn.
// Lăn chuột và kéo thả đều chạy qua một hoạt ảnh chung nên cuộn êm, thả chuột thì hàng trôi tiếp theo đà rồi dừng dần.
const HSCROLL = '.chips:not(.wrap), .hscroll, .banners';
function updateFades(root = document) {
  root.querySelectorAll(HSCROLL).forEach(setFade);
}
function setFade(el) {
  el.classList.toggle('fade-r', el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  el.classList.toggle('fade-l', el.scrollLeft > 2);
}
const fadeQ = new Set();
document.addEventListener('scroll', (e) => {
  if (!e.target.matches?.(HSCROLL)) return;
  if (!fadeQ.size) requestAnimationFrame(() => { fadeQ.forEach(setFade); fadeQ.clear(); }); // gộp về 1 lần mỗi khung hình
  fadeQ.add(e.target);
}, true);
window.addEventListener('resize', () => updateFades());

const hanim = new Map(), hwheel = new Map();
const hsMax = (el) => el.scrollWidth - el.clientWidth;
const hsClamp = (el, x) => Math.max(0, Math.min(hsMax(el), x));
// Các điểm dừng của hàng có scroll-snap (banner căn giữa, thẻ sản phẩm căn trái).
function hsSnaps(el) {
  if (!el.matches('.hscroll, .banners')) return null; // hàng có scroll-snap trong CSS
  const box = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
  return [...el.children].map((c) => {
    const r = c.getBoundingClientRect(), left = r.left - box.left + el.scrollLeft;
    return hsClamp(el, getComputedStyle(c).scrollSnapAlign.includes('center') ? left + r.width / 2 - el.clientWidth / 2 : left - pad);
  });
}
const hsNearest = (snaps, x) => snaps.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
function hsStop(el) {
  const a = hanim.get(el);
  if (a) { cancelAnimationFrame(a.raf); hanim.delete(el); }
  el.classList.remove('hs-free');
  clearTimeout(hwheel.get(el)?.t); hwheel.delete(el);
}
function hsAnimate(el, target, free) {
  let a = hanim.get(el);
  if (!a) {
    a = { pos: el.scrollLeft, snaps: hsSnaps(el) };
    hanim.set(el, a);
    el.classList.add('hs-free'); // tắt snap của trình duyệt trong lúc tự cuộn, tránh giật
    const step = () => {
      const d = a.target - a.pos;
      if (Math.abs(d) < 0.5) {
        el.scrollLeft = a.target; hanim.delete(el);
        requestAnimationFrame(() => { if (!hanim.has(el) && !hwheel.has(el)) el.classList.remove('hs-free'); });
        return;
      }
      a.pos += d * 0.18;
      el.scrollLeft = a.pos;
      a.raf = requestAnimationFrame(step);
    };
    a.raf = requestAnimationFrame(step);
  }
  a.target = hsClamp(el, target);
  if (a.snaps && !free) a.target = hsNearest(a.snaps, a.target);
  return a;
}

document.addEventListener('wheel', (e) => {
  const el = e.target.closest(HSCROLL);
  if (!el || el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const a = hanim.get(el), from = a ? a.target : el.scrollLeft;
  const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientWidth : 1);
  if ((dy < 0 && from <= 0) || (dy > 0 && from >= hsMax(el) - 1)) return; // hết hàng thì để trang cuộn dọc tiếp
  e.preventDefault();
  // Cuộn theo đúng lượng lăn (bàn rê cảm ứng gửi nhiều nấc nhỏ), chỉ căn vào ô khi đã ngừng lăn.
  const { snaps } = hsAnimate(el, from + dy, true);
  if (!snaps) return;
  const w = hwheel.get(el) || { from };
  hwheel.set(el, w);
  clearTimeout(w.t);
  w.t = setTimeout(() => {
    hwheel.delete(el);
    const t = hanim.get(el)?.target ?? el.scrollLeft, moved = t - w.from;
    // lăn một chút thì về ô gần nhất, lăn rõ thì sang hẳn ô kế tiếp theo chiều lăn
    const s = Math.abs(moved) < 30 ? hsNearest(snaps, t)
      : moved > 0 ? snaps.find((x) => x >= t - 1) : [...snaps].reverse().find((x) => x <= t + 1);
    hsAnimate(el, s ?? t, true);
  }, 120);
}, { passive: false });

let hdrag = null;
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const el = e.target.closest(HSCROLL);
  if (!el || el.scrollWidth <= el.clientWidth) return;
  hsStop(el);
  hdrag = { el, x: e.clientX, left: el.scrollLeft, moved: false, pts: [{ x: e.clientX, t: e.timeStamp }] };
});
document.addEventListener('pointermove', (e) => {
  if (!hdrag) return;
  const dx = e.clientX - hdrag.x;
  if (!hdrag.moved && Math.abs(dx) > 6) { hdrag.moved = true; hdrag.el.classList.add('dragging'); }
  if (!hdrag.moved) return;
  hdrag.el.scrollLeft = hdrag.left - dx;
  hdrag.pts.push({ x: e.clientX, t: e.timeStamp });
  while (hdrag.pts.length > 2 && e.timeStamp - hdrag.pts[0].t > 100) hdrag.pts.shift(); // chỉ giữ 100ms cuối để tính đà
});
function endDrag(e) {
  if (!hdrag) return;
  const { el, moved, pts } = hdrag;
  hdrag = null;
  if (!moved) return;
  const p0 = pts[0], p1 = pts[pts.length - 1];
  const fresh = e.timeStamp - p1.t < 60; // dừng tay rồi mới thả thì không trôi
  const v = fresh && p1.t > p0.t ? (p1.x - p0.x) / (p1.t - p0.t) : 0; // px/ms
  hsAnimate(el, el.scrollLeft - v * 280);
  const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  el.addEventListener('click', stop, true); // kéo xong thì không tính là bấm
  setTimeout(() => { el.removeEventListener('click', stop, true); el.classList.remove('dragging'); }, 0);
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
