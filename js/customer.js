// Giao diện khách hàng (Bảng 6, Chapter 4)
const S = () => App.state;
const me = () => (S().user ? DB.customer(S().user) : null);
const P = (sku) => DB.product(sku);
const cartCount = () => Object.values(S().cart).reduce((s, i) => s + i.single + i.menu, 0);
const stars = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const giftCount = (it) => it.gifts?.length || 0; // số món đổi bằng điểm, đã tính trong it.single
const GIFT_VOUCHER_MIN = 1000000; // voucher đổi điểm chỉ dùng cho đơn từ mức này
// Voucher khách đang dùng được. Voucher đổi điểm (có owner) chỉ của người đã đổi và dùng một lần; đơn bị hủy thì dùng lại được.
const myVouchers = () => DB.data.vouchers.filter((v) => v.active && (!v.expires || v.expires >= todayIso()) && (!v.owner || (v.owner === S().user && !DB.data.orders.some((o) => o.voucher === v.code && !o.cancelled))));
const unitPrice = (p) => DB.flashPrice(p) || p.price;
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const todayIso = () => localDate();
const qtyLabel = (q, unit) => (unit === 'g' && q >= 1000 ? +(q / 1000).toFixed(2) + 'kg' : unit === 'ml' && q >= 1000 ? +(q / 1000).toFixed(2) + 'l' : Math.round(q * 10) / 10 + (unit === 'g' || unit === 'ml' ? unit : ' ' + unit));

function pcard(p) {
  const fp = DB.flashPrice(p);
  const tag = p.stock <= 0 ? '<span class="tag red ptag">Hết hàng</span>' : fp ? '<span class="tag acc ptag">Flash Sale</span>' : p.tags.includes('new') ? '<span class="tag blue ptag">Mới về</span>' : p.tags.includes('season') ? '<span class="tag ptag">Theo mùa</span>' : '';
  return `<div class="pcard" onclick="App.go('product/${p.sku}')">${tag}${pimg(p)}<div class="name">${esc(p.name)}</div><div class="small muted">${p.pack}${p.unit === 'g' || p.unit === 'ml' ? p.unit : ' ' + p.unit} · ${esc(p.label)}</div><div><span class="price">${fmt(unitPrice(p))}</span>${fp ? `<span class="strike">${fmt(p.price)}</span>` : ''}</div><button class="add" onclick="event.stopPropagation();C.add('${p.sku}')" aria-label="Thêm ${esc(p.name)} vào giỏ">+</button></div>`;
}
function rcard(r, extra = '') {
  return `<div class="meal" onclick="App.go('recipe/${r.id}')">${rimg(r, 'xs')}<div class="grow"><div class="nm">${esc(r.name)}</div><div class="small muted">${icon('clock', 'i')} ${r.time} phút · ${r.kcal} kcal · ${r.diets.map((d) => DIET[d]).slice(0, 2).join(', ')}</div>${extra}</div><span class="chev">›</span></div>`;
}

// Lời giải thích số tiền bị trừ khi một đợt giao bị hủy.
const cutNote = (d) => (!d.refund ? 'Organica đã hủy đợt giao này.' : `Organica đã hủy đợt giao này và trừ ${fmt(d.refund)} khỏi tổng tiền.`) + (d.refundDue ? ' Khoản này đang chờ hoàn cho bạn.' : '');

// ===== Thông báo: danh sách, tùy chọn bật tắt (chưa chọn gì là bật) và cách báo khi có tin mới =====
const Notif = {
  WAYS: [
    ['badge', 'Huy hiệu thông báo', 'Hiện số thông báo chưa xem trên biểu tượng chuông'],
    ['pop', 'Thông báo nổi', 'Hiện thông báo mới ở đầu màn hình'],
    ['sound', 'Âm thanh', 'Phát âm báo khi có thông báo mới'],
    ['vibrate', 'Rung', 'Chỉ có trên điện thoại hỗ trợ rung'],
  ],
  KINDS: [
    ['delivery', 'Trạng thái đơn & nhắc giao hàng'], ['promo', 'Khuyến mãi từ Organica'], ['voucher', 'Voucher sắp hết hạn'],
    ['weekly', 'Nhắc lên thực đơn tuần'], ['expiry', 'Nhắc hạn dùng thực phẩm tươi'], ['season', 'Sản phẩm theo mùa'],
  ],
  list() {
    const st = S(); const list = [];
    DB.data.campaigns.filter((c) => c.status === 'sent').forEach((c) => list.push(['promo', 'promo', c.title, c.body, c.time]));
    list.push(['weekly', 'calendar', 'Cuối tuần rồi, lên thực đơn tuần mới nhé!', 'AI đã sẵn sàng gợi ý thực đơn dựa trên hồ sơ gia đình.', 'Chủ nhật 18:00']);
    DB.data.orders.filter((o) => o.customer === st.user).forEach((o) => {
      const add = (t, b, time) => list.push(['delivery', 'truck', t, b, time]);
      if (o.cancelled) { if (o.staffCancelled) add(`Đơn ${o.id}: Đã hủy`, { refund_due: `Organica đã hủy đơn này và sẽ hoàn ${fmt(o.total)} cho bạn.`, refunded: `Organica đã hủy đơn này và đã hoàn ${fmt(o.total)} cho bạn.` }[DB.payStatus(o)] || 'Organica đã hủy đơn này.', hm(o.staffCancelled)); return; }
      o.deliveries.forEach((d) => {
        if (d.cancelled) add(`Đợt ${d.no} của đơn ${o.id}: Đã hủy`, cutNote(d), d.cancelledAt ? hm(d.cancelledAt) : dmy(d.date));
        else if (d.status !== 'delivered') add(`Đợt ${d.no} của đơn ${o.id}: ${ORDER_STATUS[d.status]}`, `Giao ${dmy(d.date)}, ${d.slot}. Bạn sẽ được nhắc trước 1 giờ.`, dmy(d.date));
      });
    });
    DB.data.orders.filter((o) => o.customer === st.user && o.deliveries.some((d) => d.status === 'delivered')).slice(0, 2).forEach((o) => { const p = o.items.map((i) => P(i.sku)).filter((x) => x.perish).sort((a, b) => a.exp - b.exp)[0]; if (p) list.push(['expiry', 'clock', `${p.name} nên dùng trong ${p.exp} ngày`, `Mua trong đơn ${o.id}. Gợi ý: ${DB.data.recipes.find((r) => r.ing.some((i) => i.sku === p.sku))?.name || 'nấu ngay hôm nay'}.`, 'Hôm nay']); });
    DB.data.products.filter((p) => p.tags.includes('season')).slice(0, 1).forEach((p) => list.push(['season', 'leaf', `Vừa thu hoạch: ${p.name}`, `Từ ${p.origin}.`, 'Hôm qua']));
    myVouchers().filter((v) => (new Date(v.expires) - Date.now()) / 864e5 < 3).forEach((v) => list.push(['voucher', 'ticket', `Voucher ${v.code} sắp hết hạn`, v.name + ' · HSD ' + dmy(v.expires), 'Hôm nay']));
    return list;
  },
  on: (k) => S().notifPrefs.all !== false && S().notifPrefs[k] !== false,
  id: ([k, , t, , time]) => [k, t, time].join('|'),
  shown() { return this.list().filter((n) => this.on(n[0])); },
  unread() { const seen = S().notifSeen; return this.on('badge') ? this.shown().filter((n) => !seen.includes(this.id(n))).length : 0; },
  seen() { S().notifSeen = this.list().map(this.id); App.save(); },
  set(k, v) {
    S().notifPrefs[k] = v; App.save();
    if (k === 'all') App.refresh();
    else if (v && this.WAYS.some((w) => w[0] === k)) this.alert(['', 'bell', 'Thông báo nổi đang bật', 'Thông báo mới sẽ hiện ở đây.'], [k]); // bật mục nào thì cho thử ngay mục đó
  },
  // Dữ liệu vừa đổi từ tab khác (nhân viên gửi tin, đổi trạng thái đơn): báo tin mới nhất chưa có trong danh sách cũ.
  check(old) { const n = this.shown().find((x) => !old.includes(this.id(x))); if (n) this.alert(n, ['pop', 'sound', 'vibrate']); },
  alert(n, ways) {
    if (ways.includes('pop') && this.on('pop')) this.pop(n);
    if (!navigator.userActivation?.hasBeenActive) return; // trình duyệt chặn âm thanh và rung khi khách chưa chạm vào trang
    if (ways.includes('sound') && this.on('sound')) this.beep();
    if (ways.includes('vibrate') && this.on('vibrate')) navigator.vibrate?.([120, 60, 120]);
  },
  pop([, e, t, b]) {
    const el = $('#notif-pop');
    el.innerHTML = `<span class="ico sm">${icon(e)}</span><span class="grow"><b>${esc(t)}</b><span>${esc(b)}</span></span>`;
    el.classList.add('on');
    clearTimeout(this._t);
    const hide = () => { clearTimeout(this._t); this._t = setTimeout(() => el.classList.remove('on'), 5000); };
    if (document.hidden) document.addEventListener('visibilitychange', hide, { once: true }); else hide(); // đang ở tab khác thì chờ khách quay lại
  },
  beep() {
    const a = this._a ||= new AudioContext(); a.resume();
    [880, 1175].forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .14;
      o.frequency.value = f; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .3);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + .3);
    });
  },
};

// ===== "AI" gợi ý thực đơn: bộ chấm điểm chạy trong trình duyệt =====
const ALIAS = [
  ['thit heo', 'TH02'], ['thit lon', 'TH02'], ['thit bo', 'TH06'], ['uc ga', 'TH01'], ['dui ga', 'TH08'], ['ca hoi', 'TH03'], ['ca basa', 'TH07'],
  ['ca chua', 'RAU03'], ['ca rot', 'RAU04'], ['bi do', 'RAU05'], ['bong cai', 'RAU06'], ['sup lo', 'RAU06'], ['khoai lang', 'RAU07'], ['khoai tay', 'RAU20'],
  ['hanh la', 'RAU08'], ['hanh tay', 'RAU12'], ['dau phu', 'RAU10'], ['dau hu', 'RAU10'], ['tau hu', 'RAU10'], ['cai ngot', 'RAU01'], ['cai thia', 'RAU17'],
  ['rau muong', 'RAU02'], ['mong toi', 'RAU22'], ['rau ngot', 'RAU21'], ['xa lach', 'RAU14'], ['dua leo', 'RAU13'], ['dua chuot', 'RAU13'], ['ot chuong', 'RAU16'],
  ['yen mach', 'KH02'], ['mi y', 'KH11'], ['soba', 'KH08'], ['gao lut', 'KH01'], ['sua hanh nhan', 'KH13'], ['mat ong', 'KH05'], ['hat chia', 'KH12'], ['hat dieu', 'KH06'],
  ['trung', 'TH04'], ['tom', 'TH05'], ['bo', 'TH06'], ['ga', 'TH08'], ['ca', 'TH07'], ['nam', 'RAU09'], ['toi', 'RAU11'], ['gung', 'RAU18'], ['bap', 'RAU15'], ['ngo', 'RAU15'],
  ['chuoi', 'TR01'], ['xoai', 'TR04'], ['chanh', 'RAU19'], ['gao', 'KH09'], ['bo sap', 'TR02'], ['qua bo', 'TR02'],
].sort((a, b) => b[0].length - a[0].length);

// Âm tiết dễ nhầm khi bỏ dấu ("tôi", "tối" thành tỏi; "bố" thành bò; "cả" thành cá; "năm" thành nấm):
// câu gõ có dấu thì từ đó phải viết đúng dấu mới tính là nguyên liệu.
const ACCENT = {
  bo: { 'bò': 'TH06', 'bơ': 'TR02' }, ca: { 'cá': 'TH07' }, ga: { 'gà': 'TH08' }, nam: { 'nấm': 'RAU09' }, tom: { 'tôm': 'TH05' },
  trung: { 'trứng': 'TH04' }, gao: { 'gạo': 'KH09' }, bap: { 'bắp': 'RAU15' }, ngo: { 'ngô': 'RAU15' }, chuoi: { 'chuối': 'TR01' }, xoai: { 'xoài': 'TR04' },
  gung: { 'gừng': 'RAU18' }, heo: { 'heo': 'TH02' },
};
// Câu gõ không dấu: đoán theo từ đứng trước (p) và sau (n).
const NOACC = {
  bo: (p, n) => !['toi', 'em', 'me', 'minh', 'bi', 'dang', 'va', 'cua', 'con', 'oi', 'an', 'nen'].includes(n) && !['me', 'ong', 'cua', 'cho', 'voi'].includes(p),
  ca: (p, n) => !['nha', 'gia', 'tuan', 'ngay', 'hai', 'ba', 'bua', 'lop', 'thang', 'tuoi'].includes(n),
  nam: (p, n) => !/^\d+$/.test(p || '') && !['nay', 'ngoai', 'tuoi', 'nguoi', 'moi', 'toi', 'sau', 'truoc'].includes(n),
};
// Gộp cách nói khác nhau về một từ khóa khi so câu hỏi với kho câu trả lời.
const SYN = [
  [/ (ba bau|me bau|mang thai|co thai|thai phu|thai ky|dang bau|bau bi|sau sinh|cho con bu|me bim) /g, 'bau'],
  [/ (tre em|tre nho|tre so sinh|em be|con nho|be con|tre|chau be|con toi|con minh|con nha|be) /g, 'be'],
  [/ (nguoi gia|nguoi lon tuoi|nguoi cao tuoi|cao tuoi|lon tuoi|ong ba|ong|ba noi|ba ngoai|bo me gia|cu gia|nguoi gia yeu) /g, 'nguoigia'],
  [/ (khong nen an|khong nen|nen tranh|can tranh|nen kieng|kieng an|kieng|tranh an|tranh) /g, 'nentranh'],
  [/ (giam can|an kieng|giam beo|giu dang|giam mo) /g, 'kieng'],
  [/ (tieu chay|di ngoai|dau bung) /g, 'tieuchay'],
  [/ (phai lam sao|lam sao|xu ly the nao|lam the nao|phai lam gi) /g, 'lamsao'],
  [/ (an chay|thuan chay|vegan|chay) /g, 'chay'],
  [/ (dai thao duong|duong huyet cao|tieu duong) /g, 'tieuduong'],
  [/ (cao huyet ap|tang huyet ap|huyet ap cao|huyet ap) /g, 'huyetap'],
  [/ (ship|giao hang|van chuyen|giao) /g, 'giaohang'],
  [/ (calories|kcal|calo) /g, 'calo'],
  [/ (bao lau|may ngay|bao nhieu ngay) /g, 'baolau'],
  [/ (khong chiu an|luoi an|bieng an|chan an|kem an|an uong kem|an kem|bo an) /g, 'biengan'],
];
const STOP = new Set(('co khong ko k hong duoc dc the la gi j va voi cho cua thi nen an minh toi em ban oi a nhe nha vay sao lam mot nhung cac nhieu rat hay hoac de khi bi o den tu trong ve nay do '
  + 'huu can phai nhu ra vao giup gium xin muon biet ai day dang se da roi qua lai nua luon chi moi uh u ah thoi sinh thai le phi vo chong nhi may gio roi').split(' '));

const HONEY = '<p><b>Không cho bé dưới 1 tuổi dùng mật ong, kể cả đã nấu chín, vì nguy cơ ngộ độc botulinum.</b></p>';
const hasHoney = (r) => DB.recipeText(r).includes(' mật ong ');

const AI = {
  rng(seed) { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; },
  // Tách câu thành từ (giữ dấu phẩy làm ranh giới vế câu). raw: có dấu, s: bỏ dấu.
  words(text) {
    const raw = String(text ?? '').toLowerCase().normalize('NFC').replace(/[.;!?\n–-]+/g, ' , ').replace(/,/g, ' , ').split(/[^\p{L}\p{N},]+/u).filter(Boolean);
    return { raw, s: raw.map(norm) };
  },
  // "toi" có thể là tôi (mình), tối (buổi tối) hoặc tỏi (gia vị). Gõ có dấu thì theo dấu; không dấu thì đoán theo từ đứng cạnh,
  // mặc định là "tôi" vì hay gặp nhất.
  toiSense(raw, s, i) {
    if (['tôi', 'tối', 'tỏi'].includes(raw[i])) return raw[i];
    if (s[i] !== 'toi' || raw[i] !== 'toi') return null;
    const p = s[i - 1]; const n = s[i + 1]; const n2 = s[i + 2]; const all = ' ' + s.join(' ') + ' ';
    if (['nay', 'qua', 'mai', 'hom'].includes(n) || ['bua', 'buoi', 'com', 'dem', 'chieu', 'ca'].includes(p)) return 'tối';
    if (['xao', 'phi', 'cu', 'tep', 'gia', 'mua', 'them', 'it', 'voi', 'bam', 'hanh', 'va', ','].includes(p) || ['ly', 'gia', 'bam', 'phi', 'tuoi', 'den', 'trang', 'co', 'duoc', 'nhieu', 'song', 'moi'].includes(n) && p !== undefined && !/^\d/.test(n2 || '') && p !== 'cho' && p !== 'cua'
      || (n === 'con' && n2 === 'hang') || (n === 'gia' || n === 'ly') || (p === 'con' && / tu lanh | co san | nha /.test(all) && !/^\d/.test(n || ''))) return 'tỏi';
    if (p === 'an' && (n === undefined || [',', 'cho', 'gi', 'nhe', 'thi', 'roi', 'xong', 'chua', 'som', 'muon', 'luc'].includes(n))) return 'tối';
    return 'tôi';
  },
  // Đọc nguyên liệu trong câu: have = đang có/muốn dùng, avoid = nằm sau "không, kiêng, dị ứng..."; neg đánh dấu từng từ thuộc vế phủ định.
  scan(text) {
    const { raw, s } = this.words(text);
    const acc = /[^\x00-\x7f]/.test(raw.join(''));
    const neg = []; let on = false;
    s.forEach((w, i) => {
      if ([',', 'nhung', 'ma', 'con', 'va con'].includes(w)) on = false;
      neg[i] = on;
      if (['khong', 'ko', 'k', 'kieng', 'tranh', 'ghet', 'chang'].includes(w) && !['biet', 'nho', 'chac', 'ro', 'sao', 'can', 'co'].includes(s[i + 1]) && i < s.length - 1) on = 'avoid';
      else if (w === 'ung' && s[i - 1] === 'di') on = 'avoid';
      else if (w === 'het' || (w === 'co' && s[i - 1] === 'khong')) on = 'none';
    });
    const have = []; const avoid = []; const used = [];
    for (const [a, sku0] of ALIAS) {
      const p = a.split(' ');
      for (let i = 0; i + p.length <= s.length; i++) {
        if (p.some((w, j) => s[i + j] !== w || used[i + j])) continue;
        let sku = sku0;
        if (p.length === 1 && ACCENT[a]) {
          if (acc) sku = ACCENT[a][raw[i]];
          else if (NOACC[a] && !NOACC[a](s[i - 1], s[i + 1])) sku = null;
        }
        if (a === 'toi' && this.toiSense(raw, s, i) !== 'tỏi') sku = null;
        if (!sku) continue;
        p.forEach((_, j) => (used[i + j] = 1));
        const l = neg[i] === 'avoid' ? avoid : neg[i] ? null : have;
        if (l && !l.includes(sku)) l.push(sku);
      }
    }
    return { have, avoid, raw, s, neg };
  },
  detectIngredients(text) { return this.scan(text).have; },
  parse(text, sc = this.scan(text)) {
    const pf = S().profile;
    const t = norm(text);
    const o = { days: S().plan?.days || 7, people: pf.people, diet: pf.diet, groups: [], avoidP: [], avoidA: [...pf.allergies], avoidS: [], budget: pf.budget, maxTime: 0, maxKcal: 0, meal: '', understood: [] };
    pf.members.forEach((m) => { if (m.age <= 3) o.groups.push('baby'); if (m.age >= 60) o.groups.push('elder'); });
    // "Nguyên liệu không thích / cần tránh" trong hồ sơ: hiểu như câu "không ăn ..."; từ không có trong bảng thì so với tên món, nguyên liệu, cách nấu.
    o.avoidT = [];
    (pf.avoid || '').split(/[,;.\n]| và /).map((x) => wordsOf(x).replace(/ (không|ko|ăn|thích|dị ứng|tránh|các|loại|sống|tươi|khô|chín)(?= )/g, '').trim()).filter(Boolean).forEach((w) => {
      const n = () => o.avoidP.length + o.avoidA.length + o.avoidS.length; const was = n();
      this.addAvoid(o, this.scan('không ăn ' + w));
      if (n() === was) o.avoidT.push({ 'rau mùi': 'ngò', 'ngò rí': 'ngò', 'mùi': 'ngò' }[w] || w);
    });
    o.understood = [];
    o.infant = pf.members.some((x) => x.age < 1) || this.infant(text);
    let m;
    if ((m = t.match(/(\d+)\s*(nguoi|thanh vien|mieng an|suat)/))) { o.people = +m[1]; o.understood.push(o.people + ' người'); }
    o.serv = o.people === pf.people ? this.servings(pf.members) : o.people;
    if ((m = t.match(/(\d+)\s*ngay/))) { o.days = Math.min(7, Math.max(3, +m[1])); o.understood.push(o.days + ' ngày'); }
    else if (/ca tuan|mot tuan|1 tuan|tuan nay|tuan toi/.test(t) && !/\/\s*tuan|moi tuan/.test(t)) o.days = 7;
    const diets = [[/an chay|\bchay\b|vegan/, 'veg'], [/giam can|an kieng|giam beo|giu dang|giam mo/, 'weightloss'], [/eat ?clean|healthy|lanh manh/, 'eatclean'], [/suc khoe|tieu duong|huyet ap|bo duong|mo mau|gout|it duong|khong duong/, 'health'], [/com nha|truyen thong/, 'home']];
    for (const [re, d] of diets) if (re.test(t)) { o.diet = d; o.understood.push('chế độ ' + DIET[d]); break; }
    const tg = [];
    if (/\bbe\b|con nho|an dam|tre em|tre nho|em be|[0-3]\s*tuoi|\d+\s*thang tuoi/.test(t)) tg.push('baby');
    if (/ong ba|nguoi gia|lon tuoi|cao tuoi|\bong\b|ba noi|ba ngoai|\b([6-9]\d)\s*tuoi/.test(t)) tg.push('elder');
    if (/\bbau\b|mang thai|co thai|sau sinh|cho con bu/.test(t)) tg.push('pregnant');
    if (/ban ron|van phong|nhanh|it thoi gian|duoi 30/.test(t)) { tg.push('busy'); o.maxTime = 30; o.understood.push('món nhanh'); }
    if ((m = t.match(/duoi (\d+)\s*phut/))) o.maxTime = +m[1];
    if (/it calo|it kcal|it beo|nhe bung|thanh dam|an nhe/.test(t)) { o.maxKcal = 300; o.understood.push('món ít calo'); }
    if ((m = t.match(/duoi (\d+)\s*(kcal|calo)/))) o.maxKcal = +m[1];
    const meal = sc.s.some((w, i) => w === 'toi' && this.toiSense(sc.raw, sc.s, i) === 'tối') ? 'D' : /bua trua|an trua|trua nay|buoi trua|com trua/.test(t) ? 'L' : /bua sang|an sang|sang nay|buoi sang|an dam sang/.test(t) ? 'B' : '';
    if (meal) { o.meal = meal; o.understood.push(MEAL[meal].toLowerCase()); }
    o.groups = [...new Set([...o.groups, ...tg])];
    if (tg.length) o.understood.push('ưu tiên ' + tg.map((g) => GROUP[g]).join(', '));
    this.addAvoid(o, sc);
    o.avoidP = [...new Set(o.avoidP)]; o.avoidA = [...new Set(o.avoidA)]; o.understood = [...new Set(o.understood)];
    if ((m = t.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr)\b/))) { o.budget = parseFloat(m[1].replace(',', '.')) * 1e6; o.understood.push('ngân sách ' + fmt(o.budget)); }
    else if ((m = t.match(/(\d{3,4})\s*(k|nghin|ngan)\b/))) { o.budget = +m[1] * 1000; o.understood.push('ngân sách ' + fmt(o.budget)); }
    return o;
  },
  // Ghi vào o những thứ cần tránh đọc được từ các từ thuộc vế phủ định của câu.
  addAvoid(o, sc) {
    const negTxt = ' ' + sc.s.filter((w, i) => sc.neg[i] === 'avoid').join(' ') + ' ';
    const AV = [[/ hai san /, ['tom', 'ca'], ['tôm', 'cá'], 'hải sản'], [/ thit (heo|lon) | heo | lon /, ['heo'], [], 'thịt heo'], [/ thit (?!(heo|lon|bo|ga|de|cuu|vit|trau|tho|ngan|ngong|mo) )/, ['heo', 'bo', 'ga'], [], 'thịt'], [/ thit ga | ga /, ['ga'], [], 'gà'], [/ thit bo | bo /, ['bo'], [], 'bò'], [/ tom /, ['tom'], ['tôm'], 'tôm'],
      [/ dau (nanh|phu|hu) | tau hu /, ['dau'], ['đậu nành'], 'đậu nành'], [/ dau phong | lac | hat /, [], ['hạt'], 'các loại hạt'], [/ gluten | bot mi | lua mi /, [], ['gluten'], 'gluten'], [/ trung /, ['trung'], ['trứng'], 'trứng']];
    for (const [re, ps, as, label] of AV) if (re.test(negTxt)) { o.avoidP.push(...ps); o.avoidA.push(...as); o.understood.push('không ' + label); }
    const PROT = { TH01: 'ga', TH08: 'ga', TH02: 'heo', TH03: 'ca', TH07: 'ca', TH05: 'tom', TH06: 'bo', TH04: 'trung' };
    sc.avoid.forEach((sku) => {
      if (/^TH0[37]$/.test(sku) && / ca (?!(hoi|basa) )/.test(negTxt)) { o.avoidP.push('ca'); o.avoidA.push('cá'); o.understood.push('không cá'); } // "không ăn cá" là mọi loại cá
      else if (PROT[sku] && !['TH03', 'TH07'].includes(sku)) o.avoidP.push(PROT[sku]); // đã ghi ở bảng trên
      else { o.avoidS.push(sku); o.understood.push('không ' + P(sku).name.toLowerCase()); }
    });
  },
  // Câu có nhắc bé dưới 1 tuổi không ("bé 6 tháng", "sơ sinh", "ăn dặm"); "bầu 6 tháng" thì không phải.
  infant(text) {
    const t = norm(text).replace(/\b(bau|mang thai|co thai)( be| duoc| den)* ?\w* thang\b( tuoi)?/g, ' ');
    return /so sinh|duoi (1|mot) tuoi|chua (day|duoc|toi|den) (1|mot|nam) (tuoi|nam)|nua tuoi/.test(t) || /ăn dặm/.test(String(text).toLowerCase().normalize('NFC'))
      || (/(^|\D)([1-9]|1[01]|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi) thang\b(?! (dau|giua|cuoi))/.test(t) && /\b(be|con|chau|tre|em be|nhoc|cu ti)\b|thang tuoi/.test(t));
  },
  // Ngân sách trong hồ sơ là cho cả tuần: chia đều 21 bữa và số người để ra mức tiền tối đa mỗi phần ăn.
  perServing(o) { return o.budget / (7 * 3 * (o.serv || o.people)); },
  // Khẩu phần theo tuổi, tính bằng suất người lớn: bé 0–3 tuổi ăn nửa suất, trẻ 4–11 tuổi 0,7 suất.
  portion(age) { return age <= 3 ? 0.5 : age <= 11 ? 0.7 : 1; },
  servings(members) { return members.reduce((s, m) => s + this.portion(m.age), 0); },
  // Gợi ý món: lọc cứng theo dị ứng, món cần tránh, bữa, calo, thời gian, nguyên liệu và ngân sách; xếp theo độ hợp với nhu cầu.
  suggest(o, f = {}, n = 3, skip = 0) {
    const target = this.perServing(o); const pantry = S().pantry;
    const meal = f.meal || o.meal; const kmax = f.kcalMax || o.maxKcal; const time = f.time || o.maxTime;
    let l = DB.data.recipes.filter((r) => this.allowed(r, o) && (!meal || r.meals.includes(meal)) && (!kmax || r.kcal < kmax) && (!f.kcalMin || r.kcal > f.kcalMin) && (!time || r.time <= time)
      && (!f.P?.length || f.P.includes(r.protein)) && (!f.sku?.length || r.ing.some((i) => f.sku.includes(i.sku))));
    const fit = (r) => (f.G || []).every((g) => r.groups.includes(g)) && (!f.D || r.diets.includes(f.D));
    if (l.some(fit)) l = l.filter(fit);
    const cheap = l.filter((r) => this.serveCost(r) <= target);
    const over = l.length > 0 && !cheap.length;
    if (!over) l = cheap;
    const score = (r) => o.groups.filter((g) => r.groups.includes(g)).length + (r.diets.includes(o.diet) ? 1 : 0) + r.ing.filter((i) => pantry.includes(i.sku)).length * 0.5
      + (f.sku ? r.ing.filter((i) => f.sku.includes(i.sku)).length : 0) - this.serveCost(r) / target / 2;
    l.sort((a, b) => score(b) - score(a));
    return { list: l.slice(skip, skip + n), more: l.length > skip + n, target, over, total: l.length };
  },
  // Kho câu trả lời: KB_TEXT + KB_FOOD (js/kb.js) và câu hỏi thường gặp nhân viên sửa trong DB.
  kbEntries() {
    if (this._kb && this._faq === DB.data.faq) return this._kb;
    const DEF = { baby: 'G=baby', elder: 'G=elder', pregnant: 'G=pregnant', diet: 'D=weightloss', veg: 'D=veg', health: 'D=health', busy: 'time<=25', family: '', shop: '-' };
    const FD = { baby: 'G=baby', pregnant: 'G=pregnant', elder: 'G=elder', diet: 'D=weightloss', health: 'D=health' };
    const list = KB_TEXT.trim().split('\n').map((l) => { const [g, q, a, f] = l.split('|'); return { g, q, a, f: f ?? DEF[g] }; });
    Object.entries(KB_FOOD).forEach(([sku, notes]) => { const p = P(sku); if (p) KB_FOOD_Q.forEach(([g, q], i) => list.push({ g, q: q.replace('{n}', p.name.replace(/ hữu cơ| sinh thái| phi lê/g, '')), a: notes[i], f: `sku=${sku} ${FD[g]}`, sku })); });
    DB.data.faq.forEach((x) => list.push({ g: 'shop', q: x.q, a: x.a, f: '-' }));
    list.forEach((e) => (e.v = this.vec(e.q)));
    const df = {}; list.forEach((e) => e.v.forEach((w) => (df[w] = (df[w] || 0) + 1)));
    this.idf = (w) => Math.log(1 + list.length / (df[w] || 0.5));
    list.forEach((e) => (e.n = Math.sqrt(e.v.reduce((s, w) => s + this.idf(w) ** 2, 0)) || 1));
    this._faq = DB.data.faq;
    return (this._kb = list);
  },
  // Câu → tập từ khóa (bỏ dấu, gộp từ đồng nghĩa, bỏ hư từ) cộng cặp từ liền nhau.
  vec(text) {
    const { raw, s } = this.words(String(text).replace(/cây/g, ' traicay '));
    const TOI = { 'tối': 'buoitoi', 'tỏi': 'cutoi', 'tôi': 'toi' };
    let t = ' ' + s.map((w, i) => (w === 'toi' ? TOI[this.toiSense(raw, s, i)] : w)).join(' ').replace(/[^a-z0-9 ]/g, ' ') + ' ';
    for (const [re, w] of SYN) t = t.replace(re, ' ' + w + ' ');
    const ws = t.split(/\s+/).filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w));
    return [...new Set([...ws, ...ws.slice(1).map((w, i) => ws[i] + '_' + w)])];
  },
  kbFind(text) {
    const list = this.kbEntries(); const q = this.vec(text);
    const qn = Math.sqrt(q.reduce((s, w) => s + this.idf(w) ** 2, 0)) || 1;
    const QG = { be: 'baby', nguoigia: 'elder', bau: 'pregnant', kieng: 'diet', chay: 'veg', tieuduong: 'health', huyetap: 'health' };
    const qg = q.map((w) => QG[w]).filter(Boolean);
    let best = null;
    for (const e of list) {
      const shared = e.v.filter((w) => q.includes(w)).reduce((s, w) => s + this.idf(w) ** 2, 0);
      if (!shared || (e.sku && !qg.includes(e.g))) continue;
      let sc = shared / (qn * e.n);
      if (qg.length && ['baby', 'elder', 'pregnant', 'diet', 'veg', 'health'].includes(e.g)) sc += qg.includes(e.g) ? 0.1 : -0.15;
      if (!best || sc > best.sc) best = { e, sc };
    }
    // Chỉ nói nhóm người mà không khớp câu nào ("ông tôi 80 tuổi ăn gì"): trả lời câu chung của nhóm đó.
    const GEN = { be: 'Bé 2 tuổi nên ăn gì cho đủ chất?', nguoigia: 'Người già nên ăn gì cho khỏe?', bau: 'Bà bầu nên ăn gì?', kieng: 'Ăn gì để giảm cân?', chay: 'Ăn chay có đủ chất không?', tieuduong: 'Người tiểu đường nên ăn gì?', huyetap: 'Người cao huyết áp nên ăn gì?' };
    const g = q.find((w) => GEN[w]);
    if (g && (!best || best.sc < 0.42 || (QG[best.e.g] === undefined && Object.values(QG).includes(best.e.g) && !qg.includes(best.e.g)))) best = { e: list.find((e) => e.q === GEN[g]), sc: 0.42 };
    return best;
  },
  // Đọc bộ lọc của một câu trả lời, ví dụ "G=baby kcal<300 sku=RAU05".
  filter(str) {
    const f = { G: [], P: [] };
    (str || '').split(/\s+/).filter(Boolean).forEach((x) => {
      let m;
      if ((m = x.match(/^G=(\w+)/))) f.G.push(m[1]);
      else if ((m = x.match(/^D=(\w+)/))) f.D = m[1];
      else if ((m = x.match(/^kcal<(\d+)/))) f.kcalMax = +m[1];
      else if ((m = x.match(/^kcal>(\d+)/))) f.kcalMin = +m[1];
      else if ((m = x.match(/^time<=(\d+)/))) f.time = +m[1];
      else if ((m = x.match(/^meal=([BLD])/))) f.meal = m[1];
      else if ((m = x.match(/^P=(\w+)/))) f.P.push(m[1]);
      else if ((m = x.match(/^noP=(\w+)/))) (f.noP || (f.noP = [])).push(m[1]);
      else if ((m = x.match(/^noA=(\S+)/))) (f.noA || (f.noA = [])).push(m[1].replace(/_/g, ' '));
      else if ((m = x.match(/^sku=(\w+)/))) (f.sku || (f.sku = [])).push(m[1]);
    });
    return f;
  },
  // Trả lời một câu của khách. fn: hàm gửi câu khi bấm gợi ý nhanh; key: chỗ nhớ ngữ cảnh của khung chat này.
  reply(text, fn = 'C.askAI', key = 'aiCtx') {
    const prev = S()[key]?.text || '';
    const html = this.answer(text, fn, key);
    const baby = this.infant(text) || this.infant(prev) || S().profile.members.some((m) => m.age < 1);
    return baby && /mat ong/.test(norm(text + ' ' + html)) && !html.includes(HONEY) ? HONEY + html : html;
  },
  answer(text, fn, key) {
    const st = S(); const ctx = st[key] || {}; const t = norm(text);
    const sc = this.scan(text); const o = this.parse(text, sc);
    const chip = (q) => `<button class="chip" onclick="${fn}(I18N.vi(this.textContent))">${q}</button>`;
    const chips = (l) => `<div class="chips mt wrap">${l.map(chip).join('')}</div>`;
    const done = (html, last, extra = {}) => { st[key] = { last, text, ...extra }; return html; };
    const cook = /an gi|nau gi|nau mon|mon gi|mon nao|lam mon|lam gi|che bien|goi y|nen an|an mon|an duoc mon/.test(t);
    const fridge = /tu lanh|co san|dang co|nha co|con lai|con du/.test(t) || sc.raw.includes('còn');
    const groupQ = /\bbe\b|tre|bau|mang thai|gia|lon tuoi|kieng|giam can|chay|tieu duong|huyet ap/.test(t);
    // 1. Chào hỏi, cảm ơn
    if (/^(xin )?chao\b|^hi\b|^hello|^alo\b/.test(t) && t.split(' ').length <= 4) return done(`<p>Chào bạn! Mình có thể gợi ý món theo hồ sơ gia đình, lên thực đơn tuần, tư vấn dinh dưỡng cho bé, người lớn tuổi, mẹ bầu, người ăn kiêng hay ăn chay.</p>${chips(['Tối nay ăn gì?', 'Lên thực đơn 7 ngày', 'Bà bầu nên ăn gì?'])}`, 'chat');
    if (/cam on|thank|tks\b/.test(t)) return done('<p>Không có gì ạ! Bạn cần gợi ý thêm cứ nhắn mình nhé.</p>', 'chat');
    // 2. Xin phương án khác cho câu trước
    if (/phuong an khac|goi y khac|mon khac|cai khac|doi mon khac/.test(t) && ctx.last) {
      if (ctx.last === 'suggest') return this.replySuggest(ctx.text, ctx.f, (ctx.skip || 0) + 3, fn, key);
      return this.replyPlan(ctx.text || text, fn, key);
    }
    // 3. Mua hàng: đơn, cửa hàng, voucher, giá
    if (/don hang|don cua|don minh|ma don|theo doi don|kiem tra don|don (dang|da) giao/.test(t)) {
      const od = DB.data.orders.filter((x) => x.customer === st.user).sort((a, b) => b.created.localeCompare(a.created))[0];
      if (!st.user) return done('<p>Bạn đăng nhập để mình tra cứu đơn hàng nhé.</p>', 'shop');
      if (!od) return done('<p>Bạn chưa có đơn hàng nào.</p>', 'shop');
      const s = DB.orderStatus(od);
      return done(`<p>Đơn gần nhất <b>${od.id}</b> (${hm(od.created)}): <b>${ORDER_STATUS[s]}</b>, ${fmt(od.total)}.</p><button class="btn sm soft mt" onclick="App.go('order/${od.id}')">Xem chi tiết đơn</button>`, 'shop');
    }
    if (/cua hang|chi nhanh|showroom|mua truc tiep|dia chi (organica|shop|cua)/.test(t)) {
      const city = /ha noi/.test(t) ? 'Hà Nội' : /ha long|quang ninh/.test(t) ? 'Hạ Long' : /hcm|sai gon|ho chi minh/.test(t) ? 'TP HCM' : '';
      const l = DB.data.stores.filter((x) => !city || x.city === city);
      return done(`<p>Cửa hàng Organica${city ? ' tại ' + city : ''}:</p><ul>${l.map((x) => `<li><b>${esc(x.name)}</b>: ${esc(x.addr)} (${x.hours}, ${x.phone})</li>`).join('')}</ul>`, 'shop');
    }
    if (/voucher|ma giam|khuyen mai|giam gia|uu dai|coupon/.test(t)) {
      const l = myVouchers();
      return done(l.length ? `<p>Voucher đang có:</p><ul>${l.map((v) => `<li><b>${v.code}</b>: ${esc(v.name)}${v.min ? ', đơn từ ' + fmt(v.min) : ''} (HSD ${dmy(v.expires)})</li>`).join('')}</ul><p class="small muted">Chọn voucher ở bước thanh toán.</p>` : '<p>Hiện chưa có voucher nào đang chạy.</p>', 'shop');
    }
    if (sc.have.length && /\bgia\b|bao nhieu tien|may tien|bao tien|con hang|het hang|xuat xu|bao quan|chung nhan|con khong|^mua\b|^(dat|order) /.test(t) && !cook) {
      return done(sc.have.slice(0, 3).map((sku) => { const p = P(sku); return `<p><a class="link" onclick="App.go('product/${sku}')"><b>${esc(p.name)}</b></a>: ${fmt(unitPrice(p))} / ${p.pack}${p.unit}, ${esc(p.label)}, xuất xứ ${esc(p.origin)}. ${p.stock > 0 ? 'Còn ' + p.stock + ' sản phẩm.' : 'Tạm hết hàng.'} Bảo quản: ${esc(p.storage)}.</p>`; }).join(''), 'shop');
    }
    if (!sc.have.length && /\bgia\b.*(bao nhieu|the nao|nhieu)|bao nhieu tien|may tien|co ban .* khong/.test(t)) return done(`<p>Mình chưa tìm thấy sản phẩm này ở Organica. Bạn thử gõ tên khác hoặc tìm ở mục Tìm kiếm nhé.</p><button class="btn sm soft mt" onclick="App.go('search')">Mở Tìm kiếm</button>`, 'shop');
    // Hỏi mật ong cho bé dưới 1 tuổi: cảnh báo, không gợi ý món
    if (/mat ong/.test(t) && !/thuc don/.test(t) && (this.infant(text) || (this.infant(ctx.text || '') && !/tuoi/.test(t)))) return done(HONEY + '<p>Từ 1 tuổi trở lên có thể dùng một lượng nhỏ. Để tạo vị ngọt cho món của bé, bạn dùng chuối chín, bí đỏ hoặc khoai lang nghiền.</p>', 'kb');
    // 4. Nấu từ đồ trong tủ lạnh
    if (sc.have.length && fridge && (cook || /\?$/.test(text.trim()) || sc.have.length >= 2 || /tu lanh/.test(t))) {
      st.pantry = [...new Set([...st.pantry, ...sc.have])];
      const res = this.fromPantry(o);
      return done(`<p>Đã thêm vào tủ lạnh của bạn: <b>${sc.have.map((s) => P(s).name).join(', ')}</b>.</p>` + (res.length ? `<p>Với những gì đang có, bạn nấu được:</p><ul>${res.slice(0, 5).map((x) => `<li><a class="link" onclick="App.go('recipe/${x.r.id}')">${rimg(x.r, 'xxs')} ${esc(x.r.name)}</a> · ${x.missing.length ? 'thiếu ' + x.missing.map((i) => P(i.sku).name).join(', ') : '<b>đủ nguyên liệu</b>'}</li>`).join('')}</ul><button class="btn sm soft mt" onclick="App.go('fridge')">Mở Tủ lạnh của tôi</button>` : '<p>Chưa tìm được món phù hợp. Bạn thêm vài nguyên liệu nữa nhé.</p>'), 'fridge');
    }
    // 5. Lên thực đơn nhiều ngày
    const kinds = ['người', 'ngày', 'chế độ', 'ngân sách', 'không ', 'ưu tiên'].filter((k) => o.understood.some((u) => u.startsWith(k))).length;
    if (/(len|lap|tao|xep|lam|goi y) (cho .{0,20})?thuc don|thuc don (tuan|\d+ ngay|cho ca nha|ca nha|cho nha)|\d+\s*ngay|ca tuan|mot tuan|1 tuan|ke hoach an/.test(t) || (kinds >= 2 && !/\?$/.test(text.trim()))
      || (/thuc don/.test(t) && (kinds >= 1 || /cho (toi|minh|em|nha|gia dinh)/.test(t)) && !/thang|an dam/.test(t))) {
      const h = this.kbFind(text);
      return this.replyPlan(text, fn, key, h && h.sc >= 0.6 && h.e.g !== 'shop' ? `<p>${esc(h.e.a)}</p>` : '');
    }
    // 6. Câu ngắn bổ sung điều kiện cho câu trước ("không ăn cá", "3 người"): làm lại câu trước với điều kiện mới
    if (['plan', 'suggest'].includes(ctx.last) && o.understood.length && !cook && !/\?|duoc khong|co nen|nen an|lam sao|la gi|tai sao|vi sao/.test(text + ' ' + t)) {
      const both = ctx.text + ' , ' + text;
      return ctx.last === 'plan' ? this.replyPlan(both, fn, key) : this.replySuggest(both, ctx.f, 0, fn, key);
    }
    if (o.understood.length && /^(khong|ko|kieng|minh|toi|em|nha|chi|di ung)/.test(t) && !/\?|duoc khong|co nen|lam sao|la gi/.test(text + ' ' + t)) return this.replySuggest(text, {}, 0, fn, key);
    if (sc.have.length && cook && !groupQ) return this.replySuggest(text, { sku: sc.have, G: [], P: [] }, 0, fn, key);
    // 7. Câu hỏi tư vấn có trong kho câu trả lời
    const hit = this.kbFind(text);
    if (hit && hit.sc >= 0.42) {
      const e = hit.e; let html = `<p>${esc(e.a)}</p>`;
      if (e.sku) { const p = P(e.sku); html = `<p><b>${esc(p.name)}</b>: ${esc(e.a)}</p><p class="small muted">${fmt(unitPrice(p))} / ${p.pack}${p.unit} · ${esc(p.label)}</p>`; }
      if (['health', 'pregnant'].includes(e.g) || (e.g === 'elder' && /benh|tieu duong|huyet ap|gout|than|gan|tim/.test(norm(e.q)))) html += '<p class="small muted">Thông tin tham khảo, không thay cho tư vấn của bác sĩ.</p>';
      if (e.f === '-') return done(html, 'kb');
      const f = this.filter(e.f);
      if (o.meal && !f.meal) f.meal = o.meal;
      return this.replySuggest(text, f, 0, fn, key, html);
    }
    // 8. Hỏi món ăn chung chung
    if (cook || sc.have.length) return this.replySuggest(text, sc.have.length ? { sku: sc.have, G: [], P: [] } : {}, 0, fn, key);
    // 9. Chưa hiểu: hỏi lại
    return done(`<p>Mình chưa hiểu rõ ý bạn. Bạn muốn mình giúp việc nào?</p>${chips(['Gợi ý món cho bữa tối', 'Lên thực đơn 7 ngày', 'Tủ lạnh còn trứng, cà chua – nấu gì?', 'Bé 1 tuổi ăn gì?'])}${fn === 'C.botAsk' ? '<p class="small muted">Hoặc gọi hotline 1900 6868 để gặp nhân viên tư vấn.</p>' : ''}`, 'unknown');
  },
  replySuggest(text, f = {}, skip = 0, fn = 'C.askAI', key = 'aiCtx', head = '') {
    const o = this.parse(text); const st = S();
    if (f.D === 'veg') o.diet = 'veg';
    if (f.noP) o.avoidP = [...o.avoidP, ...f.noP];
    if (f.noA) o.avoidA = [...o.avoidA, ...f.noA];
    const r = this.suggest(o, f, 3, skip);
    st[key] = { last: 'suggest', text, f, skip };
    let html = head;
    if (!head && o.understood.length) html += `<p>Mình hiểu là: <b>${o.understood.join(', ')}</b>.</p>`;
    if (!r.list.length) return html + (skip ? '<p>Mình đã gợi ý hết các món phù hợp rồi. Bạn thử nới điều kiện hoặc lên thực đơn tuần nhé.</p>' : '<p>Chưa có món nào trong thư viện khớp với điều kiện này và dị ứng trong hồ sơ. Bạn thử bỏ bớt điều kiện nhé.</p>');
    html += `<p>${r.over ? `Không có món phù hợp nào dưới ${fmt(r.target)}/người/bữa (ngân sách ${fmt(o.budget)}/tuần), đây là các món rẻ nhất:` : `Món gợi ý cho nhà bạn, mỗi phần dưới ${fmt(r.target)}/người theo ngân sách ${fmt(o.budget)}/tuần:`}</p>`;
    html += `<ul>${r.list.map((x) => `<li><a class="link" onclick="App.go('recipe/${x.id}')">${rimg(x, 'xxs')} ${esc(x.name)}</a> · ${x.kcal} kcal · ${x.time} phút · ~${fmt(this.serveCost(x))}/người</li>`).join('')}</ul>`;
    return html + (r.more ? `<div class="chips mt wrap"><button class="chip" onclick="${fn}('Gợi ý khác')">Gợi ý khác</button></div>` : '');
  },
  replyPlan(text, fn = 'C.askAI', key = 'aiCtx', head = '') {
    const st = S(); const o = this.parse(text);
    st.plan = this.plan(o, Date.now() % 100000);
    st[key] = { last: 'plan', text };
    return head + `<p>${o.understood.length ? 'Mình hiểu là: <b>' + o.understood.join(', ') + '</b>. ' : ''}Đây là thực đơn <b>${st.plan.days} ngày</b> cho <b>${st.plan.people} người</b> (${st.plan.items.length} bữa). Vì sao chọn như vậy:</p><ul>${st.plan.notes.map((n) => `<li>${n}</li>`).join('')}</ul><div class="row gap mt"><button class="btn sm" onclick="App.go('planner')">Xem thực đơn</button><button class="btn sm soft" onclick="${fn}('Gợi ý phương án khác')">Gợi ý khác</button></div>`;
  },
  allowed(r, o) {
    if (DB.allergens(r).some((a) => o.avoidA.some((x) => ` ${a.toLowerCase().normalize('NFC')} `.includes(` ${x} `)))) return false; // nhân viên có thể gõ "Tôm", "tôm sú"
    if (o.avoidP.includes(r.protein)) return false;
    if (o.avoidS?.length && r.ing.some((i) => o.avoidS.includes(i.sku))) return false;
    if (o.infant && hasHoney(r)) return false;
    if (o.avoidT?.length) { const t = DB.recipeText(r); if (o.avoidT.some((w) => (/^[\x00-\x7f]*$/.test(w) ? norm(t) : t).includes(` ${w} `))) return false; } // gõ không dấu thì so không dấu
    if (o.diet === 'veg' && !['chay', 'dau', 'trung'].includes(r.protein)) return false;
    return true;
  },
  serveCost(r) { return r.ing.reduce((s, i) => { const p = P(i.sku); return s + (p ? (i.qty / p.pack) * p.price : 0); }, 0); },
  score(r, o, items, d, meal, used, rnd) {
    const rec = (i) => DB.recipe(i.rid);
    const pantry = S().pantry;
    let s = rnd() * 2.2;
    if (r.diets.includes(o.diet)) s += 5; // hồ sơ gia đình nặng hơn các tiêu chí phụ
    o.groups.forEach((g) => { if (r.groups.includes(g)) s += 3; });
    if (o.maxTime && r.time > o.maxTime) s -= 3;
    const hit = r.ing.filter((i) => pantry.includes(i.sku)).length;
    if (hit) s += (2.5 * hit) / r.ing.length + (d < 3 ? 1 : 0.3); // đồ có sẵn trong tủ nên dùng sớm
    const shared = r.ing.filter((i) => used[i.sku] && P(i.sku)?.perish).length;
    s += Math.min(shared, 2) * 1.2;
    const sameDay = items.filter((i) => i.day === d).map(rec);
    if (r.protein !== 'chay' && sameDay.some((x) => x.protein === r.protein)) s -= 3;
    if (sameDay.some((x) => x.method === r.method)) s -= 1;
    const prev = items.find((i) => i.day === d - 1 && i.meal === meal);
    if (prev && rec(prev).protein === r.protein) s -= 1.5;
    s -= items.filter((i) => rec(i).protein === r.protein).length * 0.35;
    if (o.budget) { const target = this.perServing(o); const c = this.serveCost(r); if (c > target) s -= Math.min(6, (c / target - 1) * 3.5); }
    if (r.ing.some((i) => P(i.sku)?.stock <= 0 && !(P(i.sku).alt || []).some((a) => P(a)?.stock > 0))) s -= 2;
    return s;
  },
  plan(o, seed) {
    const rnd = this.rng(seed);
    const recs = DB.data.recipes.filter((r) => this.allowed(r, o));
    const items = []; const used = {};
    for (let d = 0; d < o.days; d++) {
      for (const meal of ['B', 'L', 'D']) {
        let cands = recs.filter((r) => r.meals.includes(meal) && !items.some((i) => i.rid === r.id));
        if (!cands.length) cands = recs.filter((r) => r.meals.includes(meal));
        const dm = cands.filter((r) => r.diets.includes(o.diet));
        if (dm.length) cands = dm; // còn món đúng chế độ ăn trong hồ sơ thì chỉ chọn trong số đó
        const cheap = o.budget ? cands.filter((r) => this.serveCost(r) <= this.perServing(o)) : [];
        if (cheap.length) cands = cheap; // còn món trong ngân sách thì chỉ chọn trong số đó
        if (!cands.length) continue;
        const best = cands.map((r) => [this.score(r, o, items, d, meal, used, rnd), r]).sort((a, b) => b[0] - a[0])[0][1];
        items.push({ day: d, meal, rid: best.id });
        best.ing.forEach((i) => (used[i.sku] = (used[i.sku] || 0) + 1));
      }
    }
    const plan = { days: o.days, people: o.people, start: addDays(todayIso(), 1), items, seed, opts: o, skip: [], pf: this.pfSig(), serv: o.serv || o.people };
    if (o.budget) this.fitBudget(plan, recs, o.budget * o.days / 7);
    plan.notes = this.explain(plan, o, recs.length);
    return plan;
  },
  // Dấu vân tay hồ sơ gia đình lúc tạo thực đơn: hồ sơ đổi thì thực đơn phải theo.
  pfSig() { const p = S().profile; return JSON.stringify([2, p.people, p.members.map((m) => m.age), p.diet, p.allergies, p.budget, p.avoid]); },
  // Hồ sơ đã đổi sau khi tạo thực đơn: lấy lại số người, chế độ ăn, dị ứng, ngân sách, nhóm tuổi từ hồ sơ; giữ số ngày, món cần tránh khác và seed.
  syncPlan() {
    const pl = S().plan; if (!pl || pl.pf === this.pfSig()) return;
    const b = this.parse('');
    const o = { ...pl.opts, people: b.people, serv: b.serv, diet: b.diet, budget: b.budget, avoidA: b.avoidA, avoidS: b.avoidS, avoidT: b.avoidT, infant: b.infant || pl.opts.infant, groups: [...new Set([...b.groups, ...pl.opts.groups.filter((g) => g !== 'baby' && g !== 'elder')])], understood: [] };
    S().plan = { ...this.plan(o, pl.seed), skip: pl.skip || [] }; App.save();
  },
  cost(plan) { return this.cart(plan).filter((x) => !x.skipped).reduce((s, x) => s + x.cost, 0); },
  // Tiền mua thật tính theo gói nguyên (mật ong, dầu ô liu... dùng ít nhưng phải mua cả chai), nên sau khi xếp món
  // vẫn có thể vượt ngân sách: đổi dần món làm tổng tiền giảm nhiều nhất cho tới khi vừa ngân sách.
  // Ưu tiên đổi sang món hợp hồ sơ không kém món cũ (chế độ ăn, nhóm tuổi); chỉ khi hết cách mới nới điều kiện này.
  fit(r, o) { return (r.diets.includes(o.diet) ? 2 : 0) + o.groups.filter((g) => r.groups.includes(g)).length; },
  fitBudget(plan, recs, budget, strict = true) {
    const o = plan.opts;
    for (let k = 0, cur = this.cost(plan); k < 40 && cur > budget; k++) {
      let best = null;
      plan.items.forEach((it, i) => recs.forEach((r) => {
        if (r.id === it.rid || !r.meals.includes(it.meal) || plan.items.filter((x) => x.rid === r.id).length >= 2) return;
        if (strict && this.fit(r, o) < this.fit(DB.recipe(it.rid), o)) return;
        const old = it.rid; it.rid = r.id; const c = this.cost(plan); it.rid = old;
        if (c < cur && (!best || c < best.c)) best = { i, rid: r.id, c };
      }));
      if (!best) { if (strict) this.fitBudget(plan, recs, budget, false); return; }
      plan.items[best.i].rid = best.rid; cur = best.c;
    }
  },
  explain(plan, o, allowedCount) {
    const notes = [];
    const recs = plan.items.map((i) => DB.recipe(i.rid));
    const pf = S().profile;
    if (plan.people === pf.people) notes.push(`Theo hồ sơ gia đình: ${pf.members.map((m) => `${esc(m.role)} ${m.age} tuổi`).join(', ')}, tính khẩu phần bằng ${String(+(plan.serv || plan.people).toFixed(1)).replace('.', ',')} suất người lớn (bé dưới 4 tuổi nửa suất, trẻ 4–11 tuổi 0,7 suất). Chế độ ${DIET[o.diet]}: ${recs.filter((r) => r.diets.includes(o.diet)).length}/${recs.length} món.`);
    const uses = {};
    recs.forEach((r) => r.ing.forEach((i) => (uses[i.sku] = (uses[i.sku] || 0) + 1)));
    const pantryUsed = S().pantry.filter((s) => uses[s]);
    if (pantryUsed.length) notes.push(`Dùng nguyên liệu bạn đang có: ${pantryUsed.map((s) => `${P(s).name} (${uses[s]} món)`).join(', ')}. Các món này được xếp vào những ngày đầu để dùng khi còn tươi.`);
    const zw = Object.entries(uses).filter(([s, n]) => n >= 3 && P(s)?.perish && !S().pantry.includes(s)).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (zw.length) notes.push(`Zero-Waste: ${zw.map(([s, n]) => `${P(s).name} dùng chung cho ${n} món`).join(', ')}, nên mua một lần là vừa đủ.`);
    const pc = {};
    recs.forEach((r) => (pc[r.protein] = (pc[r.protein] || 0) + 1));
    notes.push(`Đa dạng: ${new Set(recs.map((r) => r.id)).size} món khác nhau, xoay vòng đạm ${Object.entries(pc).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${PROTEIN[k]} ${n}`).join(', ')}; cách chế biến gồm ${[...new Set(recs.map((r) => r.method))].slice(0, 6).join(', ')}.`);
    if (o.groups.length) notes.push(`Phù hợp ${o.groups.map((g) => `${GROUP[g].toLowerCase()} (${recs.filter((r) => r.groups.includes(g)).length} món)`).join(', ')}.`);
    if (o.avoidA.length || o.avoidP.length || o.avoidS?.length || o.avoidT?.length || o.infant) notes.push(`Đã loại các món có ${[...new Set([...o.avoidA, ...o.avoidP.map((p) => PROTEIN[p]), ...(o.avoidS || []).map((x) => P(x).name.toLowerCase()), ...(o.avoidT || []).map(esc), ...(o.infant ? ['mật ong (nhà có bé dưới 1 tuổi)'] : [])])].join(', ')} (còn ${allowedCount} món phù hợp để chọn).`);
    const cost = this.cart(plan).filter((x) => !x.skipped).reduce((s, x) => s + x.cost, 0);
    notes.push(`Chi phí nguyên liệu ước tính ${fmt(cost)} cho ${plan.people} người${o.budget ? `, ${cost <= o.budget ? 'nằm trong' : 'vượt'} ngân sách ${fmt(o.budget)}` : ''}.`);
    const subs = this.cart(plan).filter((x) => x.from);
    if (subs.length) notes.push(`Hết hàng tạm thời: ${subs.map((x) => `${P(x.from).name} → thay bằng ${P(x.sku).name}`).join('; ')} (dinh dưỡng tương đương).`);
    return notes;
  },
  // Thêm thực đơn vào giỏ: đổi định lượng công thức thành số gói thật của Organica
  cart(plan) {
    const need = {};
    plan.items.forEach((it) => DB.recipe(it.rid).ing.forEach((i) => {
      const n = need[i.sku] || (need[i.sku] = { qty: 0, firstDay: it.day, dishes: 0 });
      n.qty += i.qty * (plan.serv || plan.people); n.dishes++; n.firstDay = Math.min(n.firstDay, it.day);
    }));
    return Object.entries(need).map(([sku, n]) => {
      let p = P(sku); let from = null;
      if (p.stock <= 0) { const alt = (p.alt || []).map(P).find((a) => a && a.stock > 0); if (alt) { from = sku; p = alt; } }
      const packs = Math.ceil(n.qty / p.pack);
      const skipped = S().pantry.includes(sku) ? 'pantry' : (plan.skip || []).includes(sku) ? 'home' : p.stock <= 0 ? 'oos' : '';
      return { sku: p.sku, from, need: n.qty, packs, cost: packs * unitPrice(p), firstDay: n.firstDay, dishes: n.dishes, skipped };
    }).sort((a, b) => (P(b.sku).perish - P(a.sku).perish) || a.firstDay - b.firstDay);
  },
  fromPantry(o) {
    const pantry = S().pantry;
    return DB.data.recipes.filter((r) => this.allowed(r, o)).map((r) => {
      const have = r.ing.filter((i) => pantry.includes(i.sku));
      const missing = r.ing.filter((i) => !pantry.includes(i.sku));
      return { r, have, missing };
    }).filter((x) => x.have.length && x.missing.length <= 2).sort((a, b) => a.missing.length - b.missing.length || b.have.length - a.have.length).slice(0, 8);
  },
};

// ===== Hành động =====
const C = {
  aiBusy: false, fridgeShown: false, pay: null, timer: null, recipePeople: null,
  need(what) {
    if (S().user) return true;
    App.modal(`<h3>Cần đăng nhập</h3><p>Khách vãng lai chỉ xem được sản phẩm, công thức và blog. Đăng nhập để ${what}.</p><div class="col"><button class="btn" onclick="App.close();App.go('login')">Đăng nhập</button><button class="btn ghost" onclick="App.close();App.go('register')">Tạo tài khoản</button></div>`);
    return false;
  },
  // Đổi người dùng trên máy này: cất dữ liệu riêng của người cũ, lấy lại của người mới. Khách vãng lai có ngăn riêng (guest).
  use(id) {
    const st = S(); const from = st.user || 'guest'; const to = id || 'guest';
    if (from !== to) {
      const plan = from === 'guest' ? st.plan : null;
      st.saved[from] = Object.fromEntries(PERSONAL.map((k) => [k, k === 'plan' && plan ? null : st[k]]));
      Object.assign(st, structuredClone({ ...blankUser(id), ...st.saved[to] })); delete st.saved[to];
      if (plan) st.plan = plan; // thực đơn vừa tạo lúc chưa đăng nhập theo khách vào tài khoản; AI.syncPlan tính lại theo hồ sơ của tài khoản
    }
    st.user = id; App.cleanCart();
  },
  login(id = 'C001') {
    C.use(id); S().guest = false; S().lastUser = id;
    const c = DB.customer(id);
    App.save(); App.close();
    App.toast('Xin chào ' + (c?.name || ''));
    App.go(S().profile.done ? 'home' : 'onboarding');
  },
  social(name) {
    if (!DB.customer('C001')?.phone) { App.toast('Hãy đăng nhập bằng số điện thoại và mật khẩu'); return; } // shortcut: nút mẫu, luôn vào tài khoản mẫu, khi có máy chủ thì nối đăng nhập thật
    App.modal(`<div class="center"><div class="faceid" style="border-color:${name === 'Google' ? '#4285f4' : '#1877f2'}">${name === 'Google' ? 'G' : 'f'}</div><p>Đang kết nối tài khoản ${name}...</p></div>`);
    setTimeout(() => C.login(), 1200);
  },
  ptile: (s, on) => `<button class="ptile${on ? ' on' : ''}" onclick="C.togglePantry('${s}')" aria-pressed="${on}">${pimg(P(s))}<span class="nm">${esc(P(s).name)}</span></button>`,
  faceId() {
    const id = S().lastUser || 'C001'; // mở lại tài khoản dùng gần nhất trên máy này
    if (!DB.customer(id)?.phone || S().saved[id]?.bio === false) { App.toast('Hãy đăng nhập bằng số điện thoại và mật khẩu'); return; }
    App.modal('<div class="center"><div class="faceid">🙂</div><p>Đang quét Face ID / Touch ID...</p></div>');
    setTimeout(() => C.login(id), 1300);
  },
  guest() { C.use(null); S().guest = true; App.save(); App.go('home'); },
  logout() { C.use(null); S().guest = false; App.save(); App.go('welcome'); },
  async doLogin() {
    const ph = $('#lg-phone').value.trim(); const pw = $('#lg-pass').value;
    if (!/^0\d{9}$/.test(ph) || pw.length < 6) { $('#lg-err').textContent = 'Số điện thoại gồm 10 số và mật khẩu ít nhất 6 ký tự.'; return; }
    const c = byPhone(ph);
    if (!c) { $('#lg-err').textContent = 'Số điện thoại này chưa có tài khoản.'; return; }
    if (!(await checkPass(c, pw))) { $('#lg-err').textContent = 'Mật khẩu không đúng. Bấm "Quên mật khẩu?" để đặt lại.'; return; }
    C.login(c.id);
  },
  async doRegister() {
    const v = (id) => $('#' + id).value.trim();
    const errs = [];
    if (v('rg-name').length < 2) errs.push('Nhập họ tên.');
    if (!/^0\d{9}$/.test(v('rg-phone'))) errs.push('Số điện thoại phải gồm 10 số, bắt đầu bằng 0.');
    if (byPhone(v('rg-phone'))) errs.push('Số điện thoại này đã có tài khoản. Bạn hãy đăng nhập.');
    if ($('#rg-pass').value.length < 6) errs.push('Mật khẩu ít nhất 6 ký tự.');
    if ($('#rg-pass').value !== $('#rg-pass2').value) errs.push('Hai lần nhập mật khẩu không khớp.');
    if (!$('#rg-agree').checked) errs.push('Bạn cần đồng ý điều khoản.');
    if (errs.length) { $('#rg-err').innerHTML = errs.join('<br>'); return; }
    S().pending = { name: v('rg-name'), phone: v('rg-phone'), pass: await hashPass(v('rg-phone'), $('#rg-pass').value) };
    App.save(); App.go('otp/register');
  },
  otpInput(el, i) {
    el.value = el.value.replace(/\D/g, '').slice(-1);
    if (el.value && el.nextElementSibling) el.nextElementSibling.focus();
    const code = [...document.querySelectorAll('.otp input')].map((x) => x.value).join('');
    if (code.length === 6) C.otpDone?.(code);
  },
  otpBack(e, el) { if (e.key === 'Backspace' && !el.value && el.previousElementSibling) el.previousElementSibling.focus(); },
  sendOtp() { setTimeout(() => App.toast('SMS từ Organica: mã OTP của bạn là 123456'), 600); },
  verifyOtp(purpose, code) {
    if (code !== '123456') { $('#otp-err').textContent = 'Mã OTP không đúng, thử lại.'; document.querySelectorAll('.otp input').forEach((x) => (x.value = '')); document.querySelector('.otp input').focus(); return; }
    if (purpose === 'register') {
      if (!S().pending || byPhone(S().pending.phone)) { S().pending = null; App.save(); App.toast('Số điện thoại này đã có tài khoản. Bạn hãy đăng nhập.'); App.go('login'); return; }
      const id = 'C' + String(DB.data.customers.length + 1).padStart(3, '0');
      DB.data.customers.push({ id, name: S().pending.name, phone: S().pending.phone, pass: S().pending.pass, email: '', points: 0, lifetime: 0, joined: todayIso(), family: null });
      DB.save();
      S().pending = null; delete S().saved[id];
      C.login(id);
    } else { C.resetOk = S().resetPhone; App.go('newpass'); }
  },
  async saveNewPass() {
    const c = C.resetOk && byPhone(C.resetOk); if (!c) { App.go('forgot'); return; }
    if ($('#np1').value.length < 6 || $('#np1').value !== $('#np2').value) { $('#np-err').textContent = 'Mật khẩu ít nhất 6 ký tự và hai lần nhập phải khớp.'; return; }
    c.pass = await hashPass(c.phone, $('#np1').value); C.resetOk = null; DB.save();
    App.toast('Đã đặt lại mật khẩu'); App.go('login');
  },

  // Hồ sơ gia đình
  // Mỗi thay đổi hồ sơ lưu ngay và chép sang hồ sơ khách (nhân viên thấy liền); thực đơn tự theo ở lần mở kế tiếp (AI.syncPlan).
  pfSave() {
    const pf = S().profile; const c = me();
    if (c) { c.family = { people: pf.people, members: pf.members, diet: pf.diet, allergies: pf.allergies, avoid: pf.avoid, budget: pf.budget }; DB.save(); }
    App.save();
  },
  pf(k, v) { S().profile[k] = v; C.pfSave(); App.refresh(); },
  // Thanh trượt ngân sách theo thang log: 100.000đ ở đầu, 100.000.000đ ở cuối, khoảng 1–5 triệu vẫn dễ kéo.
  budVal(pos) { const v = 1e5 * 1000 ** (pos / 1000); const st = v < 1e6 ? 1e4 : v < 1e7 ? 1e5 : 1e6; return Math.round(v / st) * st; },
  budPos(v) { return Math.round((1000 * Math.log(v / 1e5)) / Math.log(1000)); },
  // Ô số tiền: gõ tới đâu nhãn và thanh trượt theo tới đó. Lưu ngay nhưng không vẽ lại trang, để không mất cú bấm "Lưu hồ sơ".
  budSet(v, from) {
    const ok = v >= 1e5 && v <= 1e8;
    $('#pf-bud-lbl').textContent = fmt(v || 0);
    $('#pf-bud-err').hidden = ok || from !== 'typing';
    if (from !== 'slider') $('#pf-bud-range').value = C.budPos(Math.max(1e5, Math.min(1e8, v || 1e5)));
    if (from !== 'typing') $('#pf-bud').value = v.toLocaleString('vi-VN');
    if (ok) { S().profile.budget = v; C.pfSave(); }
  },
  // Rời ô: số ngoài khoảng thì kẹp lại, ô trống thì giữ ngân sách cũ.
  budNum(raw) { return +raw.replace(/\D/g, ''); }, // bỏ dấu chấm ngăn cách: "1.800.000" là 1800000
  budCommit(raw) { const v = C.budNum(raw); C.budSet(v ? Math.max(1e5, Math.min(1e8, v)) : S().profile.budget, 'commit'); },
  pfPeople(d) {
    const pf = S().profile;
    pf.people = Math.max(1, Math.min(10, pf.people + d));
    while (pf.members.length < pf.people) pf.members.push({ role: 'Thành viên', age: 30 });
    pf.members.length = pf.people;
    C.pfSave(); App.refresh();
  },
  pfMember(i, k, v) { S().profile.members[i][k] = k === 'age' ? +v : v; C.pfSave(); },
  pfAllergy(a) { const l = S().profile.allergies; l.includes(a) ? l.splice(l.indexOf(a), 1) : l.push(a); C.pfSave(); App.refresh(); },
  saveProfile() {
    const pf = S().profile;
    pf.avoid = $('#pf-avoid').value; pf.done = true; C.budCommit($('#pf-bud').value);
    C.pfSave(); App.toast('Đã lưu hồ sơ gia đình'); App.go('home');
  },

  // Giỏ hàng
  add(sku, n = 1, silent) {
    if (!C.need('mua hàng')) return;
    const p = P(sku);
    if (p.stock <= 0) { if (!silent) App.toast(`${p.name} tạm hết hàng`); return 1; }
    const it = S().cart[sku] || (S().cart[sku] = { single: 0, menu: 0, firstDay: 0 });
    it.single += n; const cut = C.cap(sku); App.save();
    if (!silent) { App.toast(cut ? `${p.name}: chỉ còn ${p.stock} sản phẩm trong kho` : `Đã thêm ${p.name} vào giỏ`); App.refresh(); }
    return cut;
  },
  // Không cho đặt quá tồn kho: cắt phần mua lẻ trước, rồi phần từ thực đơn, cuối cùng mới tới món đổi điểm (nằm trong single). Trả 1 nếu đã phải cắt.
  cap(sku) {
    const it = S().cart[sku]; if (!it) return 0;
    let over = it.single + it.menu - Math.max(0, P(sku).stock); if (over <= 0) return 0;
    const s = Math.min(it.single - giftCount(it), over); it.single -= s; over -= s;
    const m = Math.min(it.menu, over); it.menu -= m; it.single -= over - m;
    C.returnGifts(it);
    if (it.single + it.menu <= 0) delete S().cart[sku];
    return 1;
  },
  // Món đổi điểm bị bỏ khỏi giỏ thì trả lại điểm. Trả về số điểm đã trả.
  returnGifts(it) {
    const out = (it.gifts || []).splice(it.single); if (!out.length) return 0;
    DB.refundGifts(out, GIFT_BACK); DB.save();
    return out.reduce((s, g) => s + g.cost, 0);
  },
  capAll() {
    const n = Object.keys(S().cart).reduce((k, sku) => k + C.cap(sku), 0);
    if (n) { App.save(); App.toast(`${n} sản phẩm đã giảm số lượng về mức tồn kho`); }
    return n;
  },
  qty(sku, d) {
    const it = S().cart[sku]; if (!it) return;
    const p = P(sku);
    if (d > 0 && it.single + it.menu >= p.stock) { C.cap(sku); App.save(); App.toast(`${p.name}: chỉ còn ${Math.max(0, p.stock)} sản phẩm trong kho`); App.refresh(); return; }
    if (d > 0) it.single++; else if (it.single > giftCount(it)) it.single--; else if (it.menu > 0) it.menu--; else it.single--;
    const back = C.returnGifts(it); if (back) App.toast(`Đã trả lại ${back} điểm`);
    if (it.single + it.menu <= 0) delete S().cart[sku];
    App.save(); App.refresh();
  },
  setDeliveries(k) {
    const days = S().plan?.days || 7;
    const offs = k === 1 ? [1] : k === 2 ? [1, Math.ceil(days / 2) + 1] : [1, Math.ceil(days / 3) + 1, Math.ceil((2 * days) / 3) + 1];
    S().delivery = { k, list: offs.map((o, i) => ({ date: addDays(todayIso(), o), slot: S().delivery.list[i]?.slot || DB.data.settings.slots[1] })), split: k === S().delivery.k ? S().delivery.split : undefined };
    App.save(); App.refresh();
  },
  setDel(i, k, v) { S().delivery.list[i][k] = v; App.save(); },
  // Số lượng của một sản phẩm ở từng đợt. Khách chưa tự chia thì cả số lượng vào đợt theo lịch nấu.
  alloc(sku) {
    const dl = S().delivery; const it = S().cart[sku]; const n = it ? it.single + it.menu : 0;
    const a = Array(dl.k).fill(0); const c = dl.split?.[sku];
    if (!c) { a[C.deliveryOf(sku)] = n; return a; }
    c.slice(0, dl.k).forEach((q, i) => (a[i] = Math.max(0, q | 0)));
    let diff = n - a.reduce((x, q) => x + q, 0); // giỏ đổi số lượng sau khi chia: thêm vào đợt 1, bớt từ đợt cuối
    if (diff > 0) a[0] += diff;
    for (let i = dl.k - 1; diff < 0 && i >= 0; i--) { const t = Math.min(a[i], -diff); a[i] -= t; diff += t; }
    return a;
  },
  // + ở đợt i lấy 1 từ đợt khác đang nhiều nhất; − ở đợt i trả 1 về đợt 1 (hoặc đợt 2 nếu i là đợt 1). Tổng luôn giữ nguyên.
  moveQty(sku, i, d) {
    const a = C.alloc(sku);
    if (d > 0) { const j = a.map((q, x) => x).filter((x) => x !== i && a[x] > 0).sort((x, y) => a[y] - a[x])[0]; if (j == null) return; a[j]--; a[i]++; }
    else { if (!a[i]) return; a[i]--; a[i === 0 ? 1 : 0]++; }
    (S().delivery.split || (S().delivery.split = {}))[sku] = a;
    App.save(); App.refresh();
  },
  resetSplit() { delete S().delivery.split; App.save(); App.refresh(); },
  toggleSplit() { S().delivery.edit = !S().delivery.edit; App.save(); App.refresh(); },
  deliveryOf(sku) {
    const it = S().cart[sku]; const k = S().delivery.k;
    if (!P(sku).perish || k === 1 || !it.menu) return 0;
    return Math.min(k - 1, Math.floor(((it.firstDay || 0) * k) / (S().plan?.days || 7)));
  },
  draft() {
    const st = DB.data.settings;
    const items = Object.entries(S().cart).map(([sku, it]) => ({ sku, qty: it.single + it.menu, free: giftCount(it), price: unitPrice(P(sku)), menu: it.menu }));
    const subtotal = items.reduce((s, i) => s + DB.lineTotal(i), 0);
    const k = S().delivery.k;
    let ship = (subtotal >= st.freeMin ? 0 : st.baseShip) + (k - 1) * st.chillFee;
    const isMenu = items.some((i) => i.menu);
    const v = myVouchers().find((x) => x.code === S().voucher);
    let discount = 0; let vErr = S().voucher && !v ? 'Voucher đã hết hạn hoặc không còn dùng được' : '';
    if (v) {
      const tier = DB.tier(me()?.lifetime || 0).name;
      if (subtotal < v.min) vErr = `Cần đơn từ ${fmt(v.min)}`;
      else if (v.rule === 'menu' && !isMenu) vErr = 'Chỉ áp dụng cho đơn theo thực đơn tuần';
      else if (v.rule === 'vip' && !['Gold', 'Diamond'].includes(tier)) vErr = 'Chỉ dành cho hạng Gold trở lên';
      else if (v.rule === 'first' && DB.data.orders.some((o) => o.customer === S().user)) vErr = 'Chỉ áp dụng cho đơn đầu tiên';
      else if (v.type === 'percent') discount = Math.min(v.max, (subtotal * v.value) / 100);
      else if (v.type === 'amount') discount = Math.min(v.value, subtotal + ship);
      else { discount = Math.min(ship, v.max); }
    }
    const pts = me()?.points || 0; const rv = DB.data.membership.redeemValue;
    const before = subtotal + ship - discount;
    const pointsUsed = S().usePoints ? Math.min(pts, Math.floor((before * 0.5) / rv)) : 0;
    const total = Math.max(0, before - pointsUsed * rv);
    return { items, subtotal, ship, discount, vErr, voucher: v, pointsUsed, pointsValue: pointsUsed * rv, total, isMenu, earn: Math.floor(total / DB.data.membership.perAmount) };
  },
  checkout() {
    if (!C.need('đặt hàng')) return;
    if (C.capAll()) { App.refresh(); if (!cartCount()) return; }
    if (!cartCount()) { App.toast('Giỏ hàng đang trống'); return; }
    App.go('checkout');
  },
  pickVoucher() {
    const d = C.draft();
    App.modal(`<h3>Chọn voucher</h3>${myVouchers().map((v) => `<div class="card tap row gap" onclick="S().voucher='${v.code}';App.save();App.close();App.refresh()"><span class="tag acc">${v.code}</span><div class="grow"><div class="strong small">${esc(v.name)}</div><div class="small muted">HSD ${dmy(v.expires)}${v.min ? ' · đơn từ ' + fmt(v.min) : ''}</div></div>${S().voucher === v.code ? '✓' : ''}</div>`).join('')}<button class="btn ghost mt" onclick="S().voucher='';App.save();App.close();App.refresh()">Không dùng voucher</button>${d.vErr ? `<p class="err-msg">${d.vErr}</p>` : ''}`);
  },
  saveCheckoutFields() {
    S().vat = $('#vat-on')?.checked ? { company: $('#vat-co')?.value || '', tax: $('#vat-tax')?.value || '', email: $('#vat-mail')?.value || '' } : null;
    S().note = $('#co-note')?.value || '';
    App.save();
  },
  startPay() {
    C.saveCheckoutFields();
    if (!S().addresses.length) { App.toast('Hãy thêm địa chỉ giao hàng'); C.addrModal(); return; }
    const v = S().vat;
    if (v && (!v.company || !/^\d{10}(\d{3})?$/.test(v.tax) || !/\S+@\S+\.\S+/.test(v.email))) { App.toast('Kiểm tra lại thông tin hóa đơn VAT (MST 10 hoặc 13 số)'); return; }
    if (S().delivery.list.some((x) => x.date < todayIso())) { C.setDeliveries(S().delivery.k); }
    if (C.capAll()) { App.go(cartCount() ? 'checkout' : 'cart'); return; } // tồn kho đổi trong lúc khách đang ở trang thanh toán
    C.pay = { method: S().payMethod, step: 'start', tries: 0, code: 'OG' + String(10302 + DB.data.orders.length).slice(-5) };
    App.go('pay/' + S().payMethod);
  },
  payStep(step) {
    if (step === 'confirm' && C.draft().total >= DB.data.settings.otpLimit && C.pay.step !== 'otp' && C.pay.method !== 'card') step = 'otp';
    if (step === 'confirm') { C.placeOrder(); return; }
    C.pay.step = step;
    if (step === 'otp') C.sendOtp();
    App.refresh();
  },
  payOtp(code) {
    if (code === '123456') { C.placeOrder(); return; }
    C.pay.tries++;
    if (C.pay.tries >= 3) { C.payFail('Nhập sai OTP quá 3 lần'); return; }
    $('#otp-err').textContent = `Mã OTP không đúng. Còn ${3 - C.pay.tries} lần thử.`;
    document.querySelectorAll('.otp input').forEach((x) => (x.value = '')); document.querySelector('.otp input').focus();
  },
  payFail(reason) {
    if (!C.pay || C.pay.step === 'done') return;
    C.pay.step = 'done';
    const d = C.draft();
    (DB.data.failedTx || (DB.data.failedTx = [])).push({ t: new Date().toISOString(), code: C.pay.code, method: C.pay.method, amount: d.total, customer: S().user, reason });
    DB.save();
    App.go('result/' + C.pay.code + '/fail/' + encodeURIComponent(reason));
  },
  bankWait() { C.pay.step = 'waiting'; App.refresh(); setTimeout(() => { if (C.pay?.step === 'waiting') C.placeOrder(); }, 2600); },
  walletOpen() { C.pay.step = 'redirect'; App.refresh(); setTimeout(() => { if (C.pay?.step === 'redirect') { C.pay.step = 'wallet'; App.refresh(); } }, 1400); },
  placeOrder() {
    if (C.pay?.step === 'done') return;
    const d = C.draft(); const c = me(); const st = S();
    const id = C.pay.code; C.pay.step = 'done';
    const groups = st.delivery.list.map((x, i) => { const qty = {}; d.items.forEach((it) => { const q = C.alloc(it.sku)[i]; if (q) qty[it.sku] = q; }); return { no: i + 1, date: x.date, slot: x.slot, status: 'pending', cancelled: false, skus: Object.keys(qty), qty }; }).filter((g) => g.skus.length);
    const recipes = d.isMenu && st.plan ? [...new Set(st.plan.items.map((i) => i.rid))] : [];
    const order = {
      id, customer: st.user, name: c.name, phone: c.phone, address: st.addresses[0].text, created: new Date().toISOString(),
      items: d.items.map(({ sku, qty, free, price }) => ({ sku, qty, free, price })), gifts: Object.values(st.cart).flatMap((it) => it.gifts || []), recipes, type: d.isMenu ? 'menu' : 'single',
      subtotal: d.subtotal, ship: d.ship, discount: d.discount + d.pointsValue, voucher: d.vErr ? '' : d.voucher?.code || '', pointsUsed: d.pointsUsed, earn: d.earn, total: d.total, note: st.note,
      pay: { method: C.pay.method, status: C.pay.method === 'cod' ? 'cod_pending' : 'paid', txn: C.pay.method.toUpperCase().slice(0, 2) + Date.now().toString().slice(-8), reconciled: false, gatewayAmount: d.total },
      vat: st.vat ? { ...st.vat, sent: false } : null, deliveries: groups.length ? groups : [{ no: 1, date: st.delivery.list[0].date, slot: st.delivery.list[0].slot, status: 'pending', cancelled: false }],
      rating: null, returnReq: null, cancelled: false, log: [],
    };
    DB.data.orders.unshift(order);
    d.items.forEach((it) => { const p = P(it.sku); p.stock = Math.max(0, p.stock - it.qty); });
    DB.addPoints(c, -d.pointsUsed, `Dùng điểm cho đơn ${id}`);
    DB.addPoints(c, d.earn, `Đơn ${id}`);
    DB.save();
    st.cart = {}; st.voucher = ''; st.usePoints = false;
    App.save();
    App.go('result/' + id + '/ok');
  },

  // Mã vạch tích điểm phóng to để nhân viên quét ở quầy
  memberCode() {
    const c = me();
    App.modal(`<div class="center"><h3>Mã vạch tích điểm</h3><div class="chips wrap mt" id="mc-level" style="justify-content:center">${levelTags(c)}</div><div class="barcode-big">${barcodeSvg(c.phone)}<b>${c.phone.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3')}</b></div><p class="small muted" style="padding:0 60px">Đưa mã này cho nhân viên quét khi thanh toán tại cửa hàng để tích điểm.</p><button class="btn mt" onclick="App.close();App.go('loyalty')">Thành viên & ưu đãi</button></div>`);
  },

  // Thực đơn & AI
  askAI(text) {
    text = (text ?? $('#ai-input')?.value ?? '').trim();
    if (!text || C.aiBusy) return;
    const st = S();
    st.chat.push({ role: 'me', html: esc(text) });
    C.aiBusy = true; App.save(); App.refresh();
    const html = AI.reply(text, 'C.askAI', 'aiCtx');
    setTimeout(() => {
      C.aiBusy = false;
      st.chat.push({ role: 'ai', html });
      App.save(); App.refresh();
    }, st.aiCtx?.last === 'plan' ? 2300 : 900);
  },
  quickPlan() { const o = AI.parse(''); S().plan = AI.plan(o, Date.now() % 100000); App.save(); App.toast('AI đã tạo thực đơn mới'); App.refresh(); },
  planDays(n) { const o = { ...(S().plan?.opts || AI.parse('')), days: n }; S().plan = AI.plan(o, Date.now() % 100000); App.save(); App.refresh(); },
  regen() { const o = S().plan.opts; S().plan = AI.plan(o, Date.now() % 100000); App.save(); App.toast('Đã tạo phương án khác'); App.refresh(); },
  swapOptions(idx) {
    const pl = S().plan; const it = pl.items[idx]; const cur = DB.recipe(it.rid);
    const used = pl.items.map((i) => i.rid);
    const opts = DB.data.recipes.filter((r) => r.meals.includes(it.meal) && !used.includes(r.id) && AI.allowed(r, pl.opts))
      .map((r) => [Math.abs(r.kcal - cur.kcal) + (r.protein === cur.protein ? 40 : 0) - r.ing.filter((i) => S().pantry.includes(i.sku)).length * 30, r]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((x) => x[1]);
    App.modal(`<h3>Đổi "${esc(cur.name)}"</h3><p class="small muted">AI gợi ý món có năng lượng tương đương (${cur.kcal} kcal), khác loại đạm để đa dạng hơn.</p>${opts.map((r) => `<div class="meal" onclick="C.swap(${idx},'${r.id}')">${rimg(r, 'xs')}<div class="grow"><div class="nm">${esc(r.name)}</div><div class="small muted">${r.kcal} kcal · ${r.time} phút · đạm ${PROTEIN[r.protein]}</div></div><span class="tag">Chọn</span></div>`).join('')}`);
  },
  swap(idx, rid) { const pl = S().plan; pl.items[idx].rid = rid; pl.notes = AI.explain(pl, pl.opts, DB.data.recipes.length); App.save(); App.close(); App.toast('Đã đổi món'); App.refresh(); },
  toggleSkip(sku) { const s = S().plan.skip; s.includes(sku) ? s.splice(s.indexOf(sku), 1) : s.push(sku); App.save(); App.refresh(); },
  planToCart() {
    if (!C.need('lưu thực đơn và mua nguyên liệu')) return;
    const rows = AI.cart(S().plan).filter((x) => !x.skipped);
    Object.values(S().cart).forEach((it) => (it.menu = 0));
    rows.forEach((x) => { const it = S().cart[x.sku] || (S().cart[x.sku] = { single: 0, menu: 0, firstDay: 0 }); it.menu = x.packs; it.firstDay = x.firstDay; });
    Object.keys(S().cart).forEach((k) => { if (!S().cart[k].single && !S().cart[k].menu) delete S().cart[k]; });
    if (S().delivery.k === 1) C.setDeliveries(2);
    App.save(); if (!C.capAll()) App.toast(`Đã thêm ${rows.length} sản phẩm vào giỏ`); App.go('cart');
  },
  togglePantry(sku) { const l = S().pantry; l.includes(sku) ? l.splice(l.indexOf(sku), 1) : l.push(sku); C.fridgeShown = false; App.save(); App.refresh(); },
  // Tìm trong toàn bộ sản phẩm cửa hàng theo tên (không dấu), cộng thêm nguyên liệu AI nhận ra trong câu.
  pantryMatches(text) {
    const q = norm(text).trim(); if (!q) return [];
    const byName = DB.data.products.filter((p) => norm(p.name).includes(q)).map((p) => p.sku);
    return [...new Set([...byName, ...AI.detectIngredients(text)])].filter((s) => !S().pantry.includes(s));
  },
  pantrySearch() {
    const v = $('#pantry-in').value; const m = C.pantryMatches(v);
    $('#pantry-res').innerHTML = !v.trim() ? '' : `<div class="sec-title"><h3>Kết quả tìm kiếm (${m.length})</h3></div>` + (m.length ? `<div class="ptiles">${m.slice(0, 30).map((s) => C.ptile(s, false)).join('')}</div>` : '<span class="small muted">Không tìm thấy sản phẩm nào khớp.</span>');
  },
  addPantryText() {
    const v = $('#pantry-in').value; let f = AI.detectIngredients(v);
    if (!f.length) {
      const m = C.pantryMatches(v);
      if (m.length > 1) { App.toast('Bấm vào sản phẩm trong kết quả tìm kiếm để thêm'); return; }
      f = m;
    }
    if (!f.length) { App.toast('Không nhận ra nguyên liệu. Thử: trứng, cà chua, thịt heo...'); return; }
    S().pantry = [...new Set([...S().pantry, ...f])]; C.fridgeShown = false; App.save(); App.refresh();
  },
  fridgeAI() { C.fridgeShown = 'busy'; App.refresh(); setTimeout(() => { C.fridgeShown = true; App.refresh(); }, 1800); },
  buyMissing(rid) {
    if (!C.need('mua hàng')) return;
    const r = DB.recipe(rid);
    const cut = r.ing.filter((i) => !S().pantry.includes(i.sku)).filter((i) => C.add(i.sku, Math.ceil((i.qty * S().profile.people) / P(i.sku).pack), true)).length;
    App.toast(cut ? `${cut} sản phẩm đã giảm số lượng về mức tồn kho` : 'Đã thêm nguyên liệu còn thiếu vào giỏ'); App.refresh();
  },
  buyRecipe(rid) {
    if (!C.need('mua hàng')) return;
    const n = C.recipePeople || S().profile.people;
    const cut = DB.recipe(rid).ing.filter((i) => C.add(i.sku, Math.ceil((i.qty * n) / P(i.sku).pack), true)).length;
    App.toast(cut ? `${cut} sản phẩm đã giảm số lượng về mức tồn kho` : 'Đã thêm nguyên liệu vào giỏ'); App.refresh();
  },
  favRecipe(id) { if (!C.need('lưu món yêu thích')) return; const l = S().favRecipes; l.includes(id) ? l.splice(l.indexOf(id), 1) : l.push(id); App.save(); App.refresh(); },
  favProduct(sku) { if (!C.need('lưu sản phẩm yêu thích')) return; const l = S().favProducts; l.includes(sku) ? l.splice(l.indexOf(sku), 1) : l.push(sku); App.save(); App.refresh(); },
  addToPlan(rid) {
    if (!S().plan) { App.toast('Hãy tạo thực đơn tuần trước'); return; }
    const r = DB.recipe(rid); const pl = S().plan;
    App.modal(`<h3>Thêm "${esc(r.name)}" vào thực đơn</h3><p class="small muted">Chọn bữa muốn thay:</p>${pl.items.map((it, i) => (r.meals.includes(it.meal) ? `<div class="li tap" onclick="C.swap(${i},'${rid}')"><div class="grow"><div class="t">${dmy(addDays(pl.start, it.day))} · ${MEAL[it.meal]}</div><div class="s">Đang là: ${esc(DB.recipe(it.rid).name)}</div></div><span class="chev">›</span></div>` : '')).join('')}`);
  },
  startTimer(min) { C.timer = Date.now() + min * 60000; App.refresh(); },
  timerDone() { C.timer = null; App.toast('⏰ Hết giờ! Chuyển sang bước tiếp theo nhé.'); App.refresh(); },

  // Đơn hàng
  reorder(id) { const cut = DB.order(id).items.filter((i) => C.add(i.sku, i.qty, true)).length; App.toast(cut ? `${cut} sản phẩm đã giảm số lượng về mức tồn kho` : 'Đã thêm lại các sản phẩm vào giỏ'); App.go('cart'); },
  cancelOrder(id) {
    App.confirm('Hủy đơn này? Tiền đã thanh toán sẽ được hoàn về phương thức ban đầu.', () => {
      const o = DB.order(id); o.cancelled = true; o.deliveries.forEach((d) => (d.cancelled = true));
      DB.restock(o);
      DB.undoPoints(o);
      DB.save(); App.toast('Đã hủy đơn'); App.refresh();
    }, 'Hủy đơn');
  },
  rate(id) {
    App.modal(`<h3>Đánh giá đơn ${id}</h3><p class="small muted">Chất lượng sản phẩm và dịch vụ giao hàng</p><div class="row gap" id="rate-stars" style="font-size:32px;color:var(--gold)">${[1, 2, 3, 4, 5].map((n) => `<span style="cursor:pointer" onclick="C._stars=${n};document.querySelectorAll('#rate-stars span').forEach((s,i)=>s.textContent=i<${n}?'★':'☆')">☆</span>`).join('')}</div><textarea id="rate-text" class="input mt" rows="3" placeholder="Chia sẻ cảm nhận của bạn"></textarea><button class="btn mt" onclick="C.saveRate('${id}')">Gửi đánh giá</button>`);
  },
  saveRate(id) {
    if (!C._stars) { App.toast('Chọn số sao'); return; }
    const o = DB.order(id); o.rating = { stars: C._stars, text: $('#rate-text').value };
    DB.data.reviews.unshift({ id: 'V' + Date.now(), sku: null, customer: o.name, stars: C._stars, text: $('#rate-text').value || '(không có nội dung)', reply: '', hidden: false });
    DB.addPoints(me(), 20, `Đánh giá đơn ${id}`);
    DB.save(); C._stars = 0; App.close(); App.toast('Cảm ơn bạn đã đánh giá! +20 điểm'); App.refresh();
  },
  async returnPhoto(input) {
    const f = input.files[0]; if (!f) return;
    C._photo = await resizeImage(f, 600);
    $('#ret-prev').innerHTML = `<img src="${C._photo}" style="width:100%;border-radius:12px">`;
  },
  submitReturn(id) {
    const items = [...document.querySelectorAll('.ret-item:checked')].map((x) => x.value);
    if (!items.length) { App.toast('Chọn sản phẩm cần đổi trả'); return; }
    if (!C._photo) { App.toast('Vui lòng đính kèm ảnh sản phẩm bị hư hỏng'); return; }
    const o = DB.order(id);
    const reason = $('#ret-reason').value + ($('#ret-desc').value ? ': ' + $('#ret-desc').value : '');
    o.returnReq = { items, reason, photo: C._photo, status: 'new', refundTo: $('#ret-to').value };
    DB.data.tickets.unshift({ id: 'T' + (600 + DB.data.tickets.length), customer: o.customer, orderId: id, type: 'return', subject: 'Đổi trả: ' + items.map((s) => P(s).name).join(', '), msg: reason, photo: C._photo, priority: 'high', status: 'new', created: todayIso() });
    if (!DB.save()) return;
    C._photo = null; App.toast('Đã gửi yêu cầu. CSKH sẽ phản hồi trong 2 giờ.'); App.go('order/' + id);
  },

  // Thành viên
  redeem(kind, cost, label) {
    if (kind === 'voucher') label += ` cho đơn từ ${fmt(GIFT_VOUCHER_MIN)}`;
    const enough = () => {
      if (me().points < cost) { App.toast('Bạn chưa đủ điểm'); return false; }
      const it = S().cart[kind];
      if (kind !== 'voucher' && P(kind).stock <= (it ? it.single + it.menu : 0)) { App.toast(`${P(kind).name} tạm hết hàng`); return false; }
      return true;
    };
    if (!enough()) return;
    App.confirm(`Dùng ${cost} điểm để đổi ${label}?`, () => {
      if (!enough()) return; // điểm có thể vừa đổi ở tab khác trong lúc chờ xác nhận
      DB.addPoints(me(), -cost, 'Đổi ' + label);
      if (kind === 'voucher') { DB.ownVoucher(S().user, 'DOI', { name: label, value: 50000, min: GIFT_VOUCHER_MIN, expires: addDays(todayIso(), 30) }); }
      else { C.add(kind, 1, true); (S().cart[kind].gifts ||= []).push({ cost, by: S().user }); }
      DB.save(); App.save();
      App.toast('Đổi điểm thành công'); App.refresh();
    });
  },

  // Tìm kiếm
  searchInput(v) { S().q = v; App.save(); $('#sr-results').innerHTML = screens.search.results(); $('#sr-suggest').innerHTML = screens.search.suggest(); updateFades(); },
  setFilter(k, v) { const f = S().filters; f[k] = f[k] === v ? '' : v; App.save(); C.openFilters(); $('#sr-results').innerHTML = screens.search.results(); },
  clearFilters() { S().filters = {}; App.save(); C.openFilters(); $('#sr-results').innerHTML = screens.search.results(); },
  clearSearch() { $('#sr-in').value = ''; C.searchInput(''); $('#sr-in').focus(); },
  openFilters() {
    const f = S().filters; const n = screens.search.list().length;
    const ch = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" onclick="C.setFilter('${k}','${v}')">${l}</button>`;
    const sec = (t, html) => `<div class="small strong mt">${t}</div><div class="chips wrap mt">${html}</div>`;
    App.modal(`<h3>Bộ lọc</h3>
      ${sec('Danh mục', Object.entries(CAT).map(([k, l]) => ch('cat', k, l)).join(''))}
      ${sec('Sắp xếp theo giá', ch('sort', 'asc', 'Giá thấp → cao') + ch('sort', 'desc', 'Giá cao → thấp'))}
      ${sec('Chứng nhận Organic', ['USDA Organic', 'EU Organic', 'Canh tác hữu cơ', 'Thu hái tự nhiên', 'Đặc sản vùng cao'].map((l) => ch('label', l, l)).join(''))}
      ${sec('Nông trại', ch('origin', 'lt', 'Nông trại Long Thành') + ch('origin', 'hn', 'Nông trại Hà Nội') + ch('origin', 'lk', 'Nông trại liên kết') + ch('origin', 'nk', 'Nhập khẩu'))}
      ${sec('Tình trạng', ch('stock', '1', 'Còn hàng'))}
      <div class="row gap mt2 sheet-foot"><button class="btn ghost grow" onclick="C.clearFilters()">Xóa bộ lọc</button><button class="btn grow" onclick="App.close()">Xem ${n} sản phẩm</button></div>`);
  },
  voice() {
    App.modal(`<div class="center"><div class="faceid" style="border-radius:50%">${icon('mic')}</div><p>Đang nghe... Hãy nói tên sản phẩm</p></div>`);
    setTimeout(() => { App.close(); S().q = 'cà chua'; App.save(); App.go('search'); App.toast('Đã nhận: "cà chua"'); }, 1600);
  },
  scan() {
    App.modal(`<div class="center"><div style="color:var(--pri);width:220px;height:150px;margin:10px auto;border:3px solid var(--pri);border-radius:16px;display:grid;place-items:center;font-size:48px;position:relative;overflow:hidden"><span style="width:84px">${icon('scan')}</span><i style="position:absolute;left:0;right:0;height:3px;background:var(--acc);animation:scan 1s infinite alternate"></i></div><style>@keyframes scan{from{top:10%}to{top:90%}}</style><p>Đưa mã vạch / QR vào khung</p></div>`);
    setTimeout(() => { App.close(); App.go('product/RAU05'); App.toast('Đã quét: Bí đỏ hồ lô'); }, 1700);
  },

  // Hỗ trợ
  botAsk(text) {
    text = (text ?? $('#bot-in').value).trim(); if (!text) return;
    const st = S(); st.bot.push({ role: 'me', html: esc(text) });
    st.bot.push({ role: 'ai', html: AI.reply(text, 'C.botAsk', 'botCtx') }); App.save(); App.refresh();
  },
  addrModal() { App.modal('<h3>Thêm địa chỉ</h3><div class="field"><label>Tên gợi nhớ</label><input id="ad-label" class="input" placeholder="Nhà, Công ty..."></div><div class="field"><label>Địa chỉ</label><textarea id="ad-text" class="input" rows="2"></textarea></div><button class="btn" onclick="C.addAddress()">Lưu</button>'); },
  passModal() { App.modal('<h3>Đổi mật khẩu</h3><div class="field"><label>Mật khẩu hiện tại</label><input id="pw0" type="password" class="input"></div><div class="field"><label>Mật khẩu mới</label><input id="pw1" type="password" class="input"></div><button class="btn" onclick="C.savePass()">Lưu</button>'); },
  async savePass() {
    const pw = $('#pw1').value; const c = me();
    if (!(await checkPass(c, $('#pw0').value))) { App.toast('Mật khẩu hiện tại không đúng'); return; }
    if (pw.length < 6) { App.toast('Mật khẩu mới ít nhất 6 ký tự'); return; }
    c.pass = await hashPass(c.phone, pw); DB.save(); App.close(); App.toast('Đã đổi mật khẩu');
  },
  addAddress() {
    const v = $('#ad-text').value.trim(); if (v.length < 8) { App.toast('Nhập địa chỉ đầy đủ'); return; }
    S().addresses.push({ label: $('#ad-label').value || 'Khác', text: v }); App.save(); App.close(); App.refresh();
  },
  defaultAddress(i) { const a = S().addresses.splice(i, 1)[0]; S().addresses.unshift(a); App.save(); App.refresh(); },
  deleteAccount() {
    App.confirm('Xóa vĩnh viễn tài khoản và dữ liệu cá nhân? Thao tác này không thể hoàn tác.', () => {
      // Giữ lại mã khách để đơn cũ và kế toán còn tra được, xóa thông tin cá nhân và số điện thoại để đăng ký lại được.
      const id = S().user; Object.assign(me(), { name: 'Khách đã xóa tài khoản', phone: '', email: '', pass: '-', family: null }); DB.save();
      C.use(null); S().guest = false; delete S().saved[id]; S().lastUser = null; App.save(); App.go('welcome'); App.toast('Đã xóa tài khoản');
    }, 'Xóa tài khoản');
  },
  tick() {
    document.querySelectorAll('[data-end]').forEach((el) => {
      const left = Math.max(0, +el.dataset.end - Date.now());
      const s = Math.ceil(left / 1000);
      el.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (!left && !el.dataset.fired) { el.dataset.fired = 1; const fn = el.dataset.onend; if (fn) C[fn](el.dataset.arg); }
    });
  },
};
setInterval(C.tick, 1000);

// Mã QR minh họa (vẽ từ mã đơn, cố định cho mỗi đơn)
// Mã vạch Code 128 bộ C (mỗi ký hiệu chứa 2 chữ số), máy quét ở quầy đọc được. Chuỗi phải có số chữ số chẵn, như SĐT 10 số.
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const levelTags = (c) => `<span class="tag gold">Hạng ${DB.tier(c.lifetime).name}</span><span class="tag">${c.points.toLocaleString('vi-VN')} điểm</span>`;
function barcodeSvg(digits) {
  const codes = [105, ...digits.match(/\d\d/g).map(Number)];
  codes.push(codes.reduce((sum, c, i) => sum + c * (i || 1), 0) % 103, 106);
  let x = 0; let d = '';
  [...codes.map((c) => C128[c]).join('')].forEach((w, i) => { if (i % 2 === 0) d += `M${x} 0h${w}v1h-${w}z`; x += +w; });
  // Mỗi ký hiệu có 6 vạch nên vị trí chẵn luôn là vạch đen.
  return `<svg class="barcode" viewBox="0 0 ${x} 1" preserveAspectRatio="none" role="img" aria-label="Mã vạch tích điểm"><path d="${d}"/></svg>`;
}
function qrSvg(text) {
  const n = 25; const rnd = AI.rng([...text].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));
  let cells = '';
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#111"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) continue;
    if (rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><g fill="#111">${cells}</g>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
}
const otpBoxes = (handler) => `<div class="otp">${[0, 1, 2, 3, 4, 5].map((i) => `<input inputmode="numeric" maxlength="1" aria-label="Số OTP thứ ${i + 1}" oninput="C.otpInput(this,${i})" onkeydown="C.otpBack(event,this)">`).join('')}</div><p class="err-msg center" id="otp-err"></p>`;

// ===== Mô tả chức năng (bảng bên phải) =====
const DESC = {
  c1: { group: 'Nhóm 1 · Bảng 6', title: 'Đăng ký và đăng nhập', summary: 'Khách tạo tài khoản bằng số điện thoại, xác thực OTP và đăng nhập nhanh bằng mạng xã hội hoặc sinh trắc học. Quyền sử dụng khác nhau theo loại tài khoản.', reqs: ['Đăng ký với họ tên, số điện thoại và mật khẩu nhập hai lần', 'Xác thực số điện thoại bằng mã OTP qua SMS; quên mật khẩu cũng qua OTP', 'Đăng nhập bằng Google, Facebook, Face ID / Touch ID', 'Khách vãng lai: xem sản phẩm, công thức, blog nhưng không mua hay lưu thực đơn', 'Thành viên: mua hàng, tạo thực đơn, tích điểm, dùng voucher. Thành viên VIP: ưu đãi riêng'], tryit: ['Bấm "Tạo tài khoản", nhập thông tin, mã OTP là 123456', 'Hoặc thử "Xem với tư cách khách" rồi bấm thêm vào giỏ để thấy giới hạn quyền', 'Đăng nhập nhanh bằng Face ID để vào tài khoản mẫu'] },
  c2: { group: 'Nhóm 2 · Bảng 6', title: 'Hồ sơ gia đình và cá nhân hóa', summary: 'Thông tin hộ gia đình là đầu vào cho AI gợi ý thực đơn và sản phẩm.', reqs: ['Số người trong nhà và tuổi từng thành viên', 'Chế độ ăn: cơm nhà, Eat Clean, giảm cân, ăn chay, cải thiện sức khỏe', 'Dị ứng và nguyên liệu cần tránh', 'Ngân sách thực phẩm ước tính mỗi tuần', 'Cập nhật hồ sơ bất cứ lúc nào'], tryit: ['Thêm một thành viên 2 tuổi: AI sẽ ưu tiên món cho bé', 'Chọn dị ứng "tôm" rồi tạo thực đơn: món có tôm bị loại'] },
  c3: { group: 'Nhóm 3 · Bảng 6', title: 'Trang chủ', summary: 'Điểm bắt đầu: khuyến mãi, hàng theo mùa, hàng mới nhập và lối tắt lên thực đơn tuần.', reqs: ['Mã vạch tích điểm, hạng thành viên và số điểm ở đầu trang', 'Banner khuyến mãi, rau củ theo mùa, hàng mới nhập khẩu', 'Lối tắt "Lên thực đơn tuần này" (Smart Meal Planner)', 'Danh mục hơn 1.000 SKU: rau củ quả, thịt, hải sản và trứng, đồ khô và gia vị hữu cơ, mỹ phẩm và chăm sóc nhà cửa', 'Gợi ý mua lại sản phẩm đã mua và món hợp với hồ sơ gia đình'], tryit: ['Bấm mã vạch để phóng to cho nhân viên quét', 'Bấm thẻ "Lên thực đơn tuần này" để mở Trợ lý AI', 'Vuốt banner, bấm danh mục để xem sản phẩm'] },
  blog: { flow: 'c3', group: 'Nhóm 3 · Bảng 6', title: 'Organica News và Nutrition Blogs', summary: 'Khách đọc blog của website organica.vn ngay trong app.', reqs: ['Hai nút ở cuối trang chủ: Organica News (tin tức) và Nutrition Blogs (ăn hữu cơ); khách vãng lai cũng xem được', 'Mỗi mục lấy 50 bài mới nhất trực tiếp từ organica.vn nên bài mới tự xuất hiện', 'Nút ↗ mở trang blog gốc bằng trình duyệt'], tryit: ['Bấm một bài viết để đọc ngay trong khung điện thoại', 'Bấm ‹ để quay lại'] },
  c4: { group: 'Nhóm 4 · Bảng 6', title: 'Thực đơn tuần thông minh', summary: 'AI tạo thực đơn 3 đến 7 ngày, 3 bữa mỗi ngày theo hồ sơ gia đình, ưu tiên món dùng chung nguyên liệu và đồ có sẵn trong tủ.', reqs: ['Thực đơn 3–7 ngày, sáng, trưa, tối, dựa trên hồ sơ gia đình', 'Zero-Waste: ưu tiên các món dùng chung nguyên liệu trong tuần', 'Đổi món sang món có dinh dưỡng tương đương; bỏ nguyên liệu đã có ở nhà', 'Hết hàng thì gợi ý sản phẩm thay thế có dinh dưỡng tương tự', 'Thêm vào giỏ hàng: khớp nguyên liệu với SKU Organica, tính số lượng, cho vào giỏ bằng một nút', 'Bấm vào món để xem công thức và cách nấu'], tryit: ['Đổi số ngày (3–7) để AI tạo lại', 'Bấm nút mũi tên vòng cạnh một món để đổi món', 'Bấm "Thêm vào giỏ hàng" để xem số gói cần mua'] },
  ai: { flow: 'c4', group: 'Nhóm 4 · Bảng 6', title: 'Trợ lý AI gợi ý thực đơn', summary: 'Khách mô tả nhu cầu bằng lời, AI đọc hồ sơ gia đình, tủ lạnh và kho món để tạo thực đơn đa dạng, kèm giải thích vì sao chọn.', reqs: ['Hiểu yêu cầu tự nhiên: số người, số ngày, chế độ ăn, đối tượng (bé, người lớn tuổi, mẹ bầu), món cần tránh, ngân sách', 'Nhận diện nguyên liệu có sẵn trong câu ("tủ lạnh còn trứng, cà chua") và ưu tiên dùng', 'Tránh lặp món, xoay vòng loại đạm và cách chế biến; nút "Gợi ý khác" ra phương án mới', 'Giải thích: Zero-Waste, đồ có sẵn, phù hợp đối tượng, chi phí so với ngân sách', 'Hơn 500 câu tư vấn dinh dưỡng cho trẻ em, người lớn tuổi, mẹ bầu, người ăn kiêng, ăn chay và người có bệnh mạn tính, kèm món gợi ý phù hợp', 'Món gợi ý và thực đơn nằm trong ngân sách tuần ở Hồ sơ gia đình; hiểu câu phủ định ("không ăn cá") và nhớ câu trước', 'Mô phỏng: bộ chấm điểm chạy ngay trên trình duyệt, không cần máy chủ'], tryit: ['Bấm một gợi ý nhanh bên dưới khung chat', 'Gõ: "Con 2 tuổi, không ăn hải sản, 5 ngày"', 'Gõ: "Tủ lạnh còn trứng, cà chua, thịt heo, nấu gì?"', 'Gõ: "Bà bầu ăn cá hồi được không?"', 'Gõ: "Tối nay ăn gì?" rồi "không ăn cá"'] },
  fridge: { flow: 'c4', group: 'Nhóm 4 · Bảng 6', title: 'Nấu từ nguyên liệu có sẵn', summary: 'Khách đánh dấu những gì đang có trong tủ lạnh, AI gợi ý món làm được ngay hoặc chỉ thiếu 1–2 nguyên liệu. Nguyên liệu có sẵn được trừ ra khi thêm thực đơn vào giỏ hàng.', reqs: ['Chọn nhanh hoặc gõ tên nguyên liệu đang có', 'Gợi ý món dùng được nhiều nhất đồ có sẵn', 'Hiện nguyên liệu còn thiếu và thêm vào giỏ bằng một nút', 'Thực đơn tuần ưu tiên dùng đồ có sẵn trong những ngày đầu'], tryit: ['Chọn thêm "Bí đỏ", "Nấm đùi gà"', 'Bấm "AI gợi ý món"'] },
  plan2cart: { flow: 'c4', group: 'Nhóm 4 · Bảng 6', title: 'Thêm vào giỏ hàng', summary: 'Từ thực đơn đã chọn, app cộng dồn định lượng của mọi món theo số người, quy đổi ra số gói thực tế và cho vào giỏ trong một thao tác.', reqs: ['Cộng dồn nguyên liệu lặp lại giữa các món', 'Quy đổi gram/ml sang gói, bó, hộp theo quy cách sản phẩm', 'Bỏ qua nguyên liệu có sẵn trong tủ; khách có thể bỏ thêm món đã có ở nhà', 'Sản phẩm hết hàng được thay bằng SKU có dinh dưỡng tương đương', 'Giữ thông tin xuất xứ và chứng nhận khi xem lại giỏ'], tryit: ['Bấm "Đã có" ở một dòng để loại khỏi giỏ', 'Bấm nút xanh để chuyển sang giỏ hàng'] },
  cook: { flow: 'c5', group: 'Nhóm 5 · Bảng 6', title: 'Hôm nay nấu gì & chế độ nấu từng bước', summary: 'Khách xem các món của ngày theo thực đơn và nấu theo từng bước, chữ to, có hẹn giờ cho bước cần chờ.', reqs: ['Danh sách món theo bữa của ngày được chọn', 'Định lượng nguyên liệu nhân theo số người', 'Mỗi bước một màn hình, có thanh tiến độ', 'Hẹn giờ tự động với bước có thời gian'], tryit: ['Bấm "Bắt đầu nấu" ở một món', 'Ở bước có thời gian, bấm "Hẹn giờ"'] },
  c5: { group: 'Nhóm 5 · Bảng 6', title: 'Thư viện công thức và dinh dưỡng', summary: 'Công thức dùng nguyên liệu Organica, có hướng dẫn nấu nhanh và thông tin dinh dưỡng.', reqs: ['Lọc theo đối tượng: mẹ bầu, bé ăn dặm, người lớn tuổi, dân văn phòng bận rộn', 'Lọc theo thời gian nấu: dưới 15 hoặc 30 phút', 'Ảnh, calo, định lượng nguyên liệu và các bước nấu', 'Lưu món yêu thích, thêm vào thực đơn, mua nguyên liệu cùng lúc'], tryit: ['Lọc "Bé ăn dặm" và "Dưới 30 phút"', 'Mở một món, đổi số phần ăn, bấm "Mua nguyên liệu"'] },
  c6: { group: 'Nhóm 6 · Bảng 6', title: 'Tìm kiếm, bộ lọc và thông tin sản phẩm', summary: 'Tìm trong hơn 1.000 SKU bằng từ khóa, giọng nói hoặc quét mã, lọc theo chứng nhận và xuất xứ.', reqs: ['Tìm theo từ khóa có gợi ý, nhập bằng giọng nói, quét mã vạch / QR', 'Lọc theo chứng nhận: USDA Organic, EU Organic, canh tác hữu cơ, thu hái tự nhiên, đặc sản vùng cao', 'Lọc theo xuất xứ (Long Thành, Hà Nội, nông trại liên kết, nhập khẩu), giá và tồn kho', 'Chi tiết: xuất xứ, chứng nhận, hạn dùng, bảo quản, đánh giá thật, công thức dùng sản phẩm'], tryit: ['Gõ "ca" để thấy gợi ý', 'Bấm 🎙️ hoặc mã vạch để thử tìm bằng giọng nói / quét mã'] },
  c7: { group: 'Nhóm 7 · Bảng 6', title: 'Giỏ hàng thông minh và chia đợt giao', summary: 'Giỏ gộp hàng mua lẻ với nguyên liệu từ thực đơn và cho chia đơn tuần thành nhiều đợt giao theo lịch nấu.', reqs: ['Gộp số lượng nguyên liệu lặp lại, phân biệt hàng tươi và hàng khô', 'Hiển thị tồn kho hiện tại', 'Chia đơn tuần thành 2–3 đợt giao, ví dụ thứ Hai và thứ Năm', 'Chọn khung giờ cho từng đợt; hàng tươi tự xếp theo ngày nấu', 'Áp voucher và điểm thưởng khi thanh toán'], tryit: ['Chọn 2 hoặc 3 đợt giao và xem hàng tươi được chia theo ngày nấu', 'Đổi ngày và khung giờ từng đợt'] },
  c8: { group: 'Nhóm 8 · Bảng 6', title: 'Thanh toán', summary: 'Các phương thức phổ biến tại Việt Nam, xuất hóa đơn VAT, OTP cho đơn giá trị cao.', reqs: ['Thanh toán khi nhận hàng (COD)', 'Ví điện tử MoMo, ZaloPay, VNPay, ShopeePay', 'Chuyển khoản ngân hàng qua VietQR, thẻ quốc tế Visa / Mastercard / JCB', 'Hóa đơn VAT điện tử (tên công ty, mã số thuế, email)', 'Xác thực OTP cho đơn từ 2.000.000đ', 'Áp voucher và dùng điểm thưởng'], tryit: ['Chọn một phương thức rồi bấm Thanh toán', 'Thử trường hợp lỗi: bấm Hủy trong ví, hoặc nhập sai OTP 3 lần'] },
  pay: { flow: 'c8', group: 'Nhóm 8 · Bảng 6', title: 'Màn hình thanh toán', summary: 'Mỗi phương thức mô phỏng đúng trải nghiệm thường gặp: chuyển sang ví, quét VietQR, nhập thẻ và OTP.', reqs: ['Ví điện tử: chuyển sang ví, xác nhận hoặc hủy, có đếm ngược thời gian', 'VietQR: mã QR, số tài khoản, nội dung chuyển khoản theo mã đơn, chờ ngân hàng xác nhận', 'Thẻ: số thẻ thử nghiệm điền sẵn, xác thực OTP, app không lưu thông tin thẻ', 'Thành công: mã đơn, điểm được cộng; thất bại: chọn lại phương thức'], tryit: ['Mã OTP là 123456', 'Bấm "Hủy giao dịch" để xem màn hình thất bại'] },
  c9: { group: 'Nhóm 9 · Bảng 6', title: 'Đơn hàng và theo dõi GPS', summary: 'Theo dõi trạng thái từng đợt giao, vị trí tài xế, mua lại, đánh giá và yêu cầu đổi trả có ảnh.', reqs: ['Trạng thái: chờ xác nhận, đang soạn hàng, đang giao, đã giao', 'Tiến độ riêng cho từng đợt giao; theo dõi GPS', 'Mua lại đơn cũ, đánh giá sản phẩm và giao hàng', 'Yêu cầu đổi trả / hoàn tiền kèm ảnh khi thực phẩm tươi bị hư', 'Xem cách nấu các món trong đơn'], tryit: ['Mở đơn đang giao, bấm "Theo dõi GPS"', 'Mở đơn đã giao, gửi yêu cầu đổi trả kèm ảnh'] },
  c10: { group: 'Nhóm 10 · Bảng 6', title: 'Thành viên, khuyến mãi và cộng đồng', summary: 'Tích điểm theo đơn, lên hạng, đổi quà và săn Flash Sale hàng tươi mỗi ngày.', reqs: ['Tích điểm mỗi đơn; hạng Member, Silver, Gold, Diamond', 'Xem lịch sử điểm, đổi điểm lấy voucher hoặc sản phẩm hữu cơ', 'Ví voucher', 'Flash Sale hàng tươi mỗi ngày để giảm tồn hàng dễ hỏng'], tryit: ['Đổi 500 điểm lấy voucher 50.000đ cho đơn từ 1.000.000đ', 'Mở tab Flash Sale xem đếm ngược'] },
  c11: { group: 'Nhóm 11 · Bảng 6', title: 'Thông báo thông minh', summary: 'Nhắc lên thực đơn, nhắc giao hàng, nhắc hạn dùng và tin khuyến mãi.', reqs: ['Cuối tuần nhắc lên thực đơn tuần sau', 'Cập nhật trạng thái đơn và nhắc trước mỗi đợt giao', 'Nhắc hạn dùng dựa trên thời hạn bảo quản của hàng tươi vừa mua', 'Thông báo hàng theo mùa và voucher sắp hết hạn'], tryit: ['Bấm biểu tượng cài đặt ở góc trên để tắt / bật thông báo', 'Chiến dịch nhân viên gửi bên giao diện nhân viên cũng hiện ở đây'] },
  c12: { group: 'Nhóm 12 · Bảng 6', title: 'Tài khoản, cửa hàng và hỗ trợ', summary: 'Quản lý hồ sơ, địa chỉ, yêu thích, danh sách cửa hàng và các kênh hỗ trợ.', reqs: ['Hồ sơ, địa chỉ giao hàng, sản phẩm và công thức yêu thích', 'Cửa hàng tại TP HCM, Hà Nội, Hạ Long với giờ mở cửa và số điện thoại', 'Live chat, chatbot AI về sản phẩm và dinh dưỡng, hotline, Zalo OA, FAQ đổi trả', 'Đổi mật khẩu, cài đặt thông báo, chọn tiếng Việt / English, xóa tài khoản'], tryit: ['Mở "Hỗ trợ" và hỏi chatbot: "giá bí đỏ"', 'Vào Cài đặt để thử đổi ngôn ngữ'] },
};
const FLOW = [
  ['c1', 'welcome', 'Đăng ký, đăng nhập'], ['c2', 'onboarding', 'Hồ sơ gia đình'], ['c3', 'home', 'Trang chủ'], ['c4', 'ai', 'Thực đơn tuần AI'],
  ['c5', 'recipes', 'Công thức & cách nấu'], ['c6', 'search', 'Tìm kiếm & sản phẩm'], ['c7', 'cart', 'Giỏ hàng & chia đợt giao'], ['c8', 'checkout', 'Thanh toán'],
  ['c9', 'orders', 'Đơn hàng & GPS'], ['c10', 'loyalty', 'Thành viên & khuyến mãi'], ['c11', 'notifications', 'Thông báo'], ['c12', 'account', 'Tài khoản & hỗ trợ'],
].map(([key, route, name], i) => ({ key, route, name, no: i + 1 }));

// ===== Blog organica.vn =====
// organica.vn không cho nhúng cả trang (CSP frame-ancestors 'self') nhưng cho đọc nguồn Atom từ web khác, nên app tự dựng danh sách và trang đọc.
const makeBlog = (id, title, ic) => ({
  id, title, ic,
  URL: 'https://organica.vn/blogs/' + id,
  posts: null, // 50 bài mới nhất, tải một lần mỗi lần mở app
  failed: false,
  busy: false,
  link(slug) { return `<a class="ic" href="${this.URL}${slug ? '/' + esc(encodeURIComponent(slug)) : ''}" target="_blank" rel="noopener" aria-label="Mở bằng trình duyệt" title="Mở bằng trình duyệt">↗</a>`; },
  status() {
    if (this.posts) return '';
    return this.failed
      ? `<div class="lock-note"><span class="ico big">${icon('offline')}</span><p>Không tải được blog. Kiểm tra mạng rồi thử lại.</p><button class="btn" onclick="BLOGS['${this.id}'].failed=false;App.refresh()">Thử lại</button></div>`
      : `<div class="lock-note" role="status"><span class="ico big">${icon('news')}</span><p>Đang tải blog...</p></div>`;
  },
  async load() {
    if (this.posts || this.failed || this.busy) return;
    this.busy = true;
    try {
      const res = await fetch(this.URL + '.atom', { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(res.status);
      this.posts = this.parse(await res.text());
    } catch (e) { this.failed = true; }
    this.busy = false;
    if (['blog', 'post'].includes(App.current.name)) App.refresh();
  },
  parse(xml) {
    const posts = [...new DOMParser().parseFromString(xml.trim(), 'text/xml').querySelectorAll('entry')].map((e) => {
      const text = (tag) => e.querySelector(tag)?.textContent || '';
      const img = e.querySelector('link[type^="image"]')?.getAttribute('href') || '';
      return { slug: text('id').match(/[\w-]+$/)?.[0], title: text('title'), date: new Date(text('updated')).toLocaleDateString('vi-VN'), img: img.startsWith('https://') ? img : '', html: text('content') };
    }).filter((p) => p.slug && p.title);
    if (!posts.length) throw new Error('Nguồn blog trống');
    return posts;
  },
  // Nội dung lấy từ ngoài nên chạy trong iframe sandbox không có script; link mở ở tab mới.
  page: (p) => `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><base href="https://organica.vn/" target="_blank"><style>
    body{margin:0;padding:4px 16px 28px;font:15px/1.6 'Be Vietnam Pro',system-ui,sans-serif;color:#1f2a20;overflow-wrap:break-word}
    *{max-width:100%!important;box-sizing:border-box}h1.t{font-size:21px;line-height:1.35;margin:8px 0 4px}h1,h2,h3{line-height:1.35}h2{font-size:18px}h3{font-size:16px}
    .d{color:#667066;font-size:12px;margin-bottom:12px}img{height:auto!important;border-radius:12px}table{display:block;overflow-x:auto;border-collapse:collapse}td{border:1px solid #ddd;padding:6px}a{color:#2c7a3f}</style></head>
    <body><h1 class="t">${esc(p.title)}</h1><div class="d">${p.date}</div>${p.html}</body></html>`,
});
const BLOGS = { news: makeBlog('news', 'Organica News', 'news'), 'an-huu-co': makeBlog('an-huu-co', 'Nutrition Blogs', 'bowl') };
const blogOf = (id) => BLOGS[id] || BLOGS.news;

// ===== Các màn hình =====
// Dữ liệu riêng của từng tài khoản trong S(); phần còn lại (ngôn ngữ, ô tìm kiếm...) là của máy.
const PERSONAL = ['profile', 'cart', 'pantry', 'plan', 'chat', 'bot', 'aiCtx', 'botCtx', 'favRecipes', 'favProducts', 'pointsHist', 'notifPrefs', 'notifSeen', 'delivery', 'addresses', 'voucher', 'usePoints', 'vat', 'note', 'payMethod', 'bio', 'q', 'filters', 'rf'];
// Dữ liệu ban đầu: tài khoản mẫu C001 và khách vãng lai dùng bộ mẫu, tài khoản khác bắt đầu trống, lấy hồ sơ gia đình và địa chỉ của đơn gần nhất đã lưu ở cửa hàng.
function blankUser(id) {
  const base = Object.fromEntries(PERSONAL.map((k) => [k, App.cfg.defaults[k] ?? null]));
  if (!id || id === 'C001') return base;
  const family = DB.customer(id)?.family; const at = DB.data.orders.filter((o) => o.customer === id).sort((a, b) => b.created.localeCompare(a.created))[0]?.address;
  return { ...base, pantry: [], favRecipes: [], favProducts: [], pointsHist: [], addresses: at ? [{ label: 'Nhà', text: at }] : [],
    profile: { people: 1, members: [{ role: 'Tôi', age: 30 }], diet: 'home', allergies: [], avoid: '', budget: 600000, ...family, done: !!family } };
}
const byPhone = (ph) => DB.data.customers.find((c) => c.phone && c.phone === ph);
const DEMO_PASS = 'organica123'; // mật khẩu chung của các tài khoản mẫu
// shortcut: không có máy chủ nên mật khẩu chỉ được băm và kiểm tra trong trình duyệt, có máy chủ thì chuyển phần này sang đó
async function hashPass(phone, pw) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(phone + ':' + pw));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const checkPass = async (c, pw) => (c.pass ? c.pass === await hashPass(c.phone, pw) : SEED.customers.some((x) => x.id === c.id) && pw === DEMO_PASS);
const myOrder = (id) => { const o = DB.order(id); return o && o.customer === S().user ? o : null; }; // đơn của người khác coi như không có
const memberOnly = (what) => `<div class="lock-note"><span class="ico big">${icon('lock')}</span><p>Đăng nhập để ${what}.</p><button class="btn" onclick="App.go('login')">Đăng nhập</button></div>`;

const screens = {
  welcome: {
    header: false, tabs: false, desc: 'c1',
    render: () => `<div class="welcome">
      <img class="brand-logo" src="assets/brand/logo.png" alt="Organica">
      <h2>Ăn sạch dễ hơn mỗi tuần</h2>
      <p class="tagline">Lên thực đơn với AI, mua đúng lượng cần dùng, giao tươi theo lịch nấu của bạn.</p>
      <div class="col"><button class="btn" onclick="App.go('login')">Đăng nhập</button><button class="btn ghost" onclick="App.go('register')">Tạo tài khoản</button></div>
      <div class="or">hoặc tiếp tục với</div>
      <div class="social"><button onclick="C.social('Google')"><b style="color:#4285f4">G</b>Google</button><button onclick="C.social('Facebook')"><b style="color:#1877f2">f</b>Facebook</button><button onclick="C.faceId()"><b>🙂</b>Face ID</button></div>
      <button class="link center mt2" style="align-self:center" onclick="C.guest()">Xem với tư cách khách →</button>
      ${S().user ? `<p class="small muted center mt">Bạn đang đăng nhập với tài khoản ${esc(me()?.name)}. <a class="link" onclick="App.go('home')">Về trang chủ</a></p>` : ''}
    </div>`,
  },
  login: {
    title: 'Đăng nhập', back: true, tabs: false, desc: 'c1',
    render: () => `<p class="muted">Chào mừng bạn quay lại Organica.</p>
      <div class="field"><label>Số điện thoại</label><input id="lg-phone" class="input" inputmode="tel" value="0901234567"></div>
      <div class="field"><label>Mật khẩu</label><input id="lg-pass" class="input" type="password" value="organica123"></div>
      <p class="err-msg" id="lg-err"></p>
      <button class="btn" onclick="C.doLogin()">Đăng nhập</button>
      <div class="row between mt"><a class="link" onclick="App.go('forgot')">Quên mật khẩu?</a><a class="link" onclick="App.go('register')">Tạo tài khoản</a></div>
      <div class="or">hoặc</div>
      <div class="social"><button onclick="C.social('Google')"><b style="color:#4285f4">G</b>Google</button><button onclick="C.social('Facebook')"><b style="color:#1877f2">f</b>Facebook</button><button onclick="C.faceId()"><b>🙂</b>Face ID</button></div>`,
  },
  register: {
    title: 'Tạo tài khoản', back: true, tabs: false, desc: 'c1',
    render: () => `<div class="field"><label>Họ và tên</label><input id="rg-name" class="input" placeholder="Nguyễn Văn A"></div>
      <div class="field"><label>Số điện thoại</label><input id="rg-phone" class="input" inputmode="tel" placeholder="09xxxxxxxx"></div>
      <div class="field"><label>Mật khẩu</label><input id="rg-pass" class="input" type="password" placeholder="Ít nhất 6 ký tự"></div>
      <div class="field"><label>Nhập lại mật khẩu</label><input id="rg-pass2" class="input" type="password"></div>
      <label class="row gap small"><input type="checkbox" id="rg-agree"> Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật</label>
      <p class="err-msg" id="rg-err"></p>
      <button class="btn mt" onclick="C.doRegister()">Tiếp tục – Gửi mã OTP</button>
      <div class="card mt small"><b>Quyền theo loại tài khoản</b><div class="li"><span class="tag gray">Khách</span><span class="grow">Xem sản phẩm, công thức, blog</span></div><div class="li"><span class="tag">Thành viên</span><span class="grow">Mua hàng, tạo thực đơn, tích điểm, voucher</span></div><div class="li"><span class="tag gold">VIP</span><span class="grow">Đã xác minh, nhận ưu đãi riêng</span></div></div>`,
  },
  otp: {
    title: 'Xác thực OTP', back: true, tabs: false, desc: 'c1',
    render: (purpose) => { C.otpDone = (code) => C.verifyOtp(purpose, code); return `<p class="center mt2">Mã gồm 6 số đã được gửi tới<br><b>${esc(purpose === 'register' ? S().pending?.phone : S().resetPhone || '')}</b></p>${otpBoxes()}<p class="center small muted">Gửi lại mã sau <span class="countdown" data-end="${Date.now() + 30000}">00:30</span></p><button class="btn ghost mt" onclick="C.sendOtp();App.refresh()">Gửi lại mã</button>`; },
    after: () => { C.sendOtp(); setTimeout(() => document.querySelector('.otp input')?.focus(), 50); },
  },
  forgot: {
    title: 'Quên mật khẩu', back: true, tabs: false, desc: 'c1',
    render: () => `<p class="muted">Nhập số điện thoại đã đăng ký, chúng tôi sẽ gửi mã OTP để đặt lại mật khẩu.</p><div class="field"><label>Số điện thoại</label><input id="fg-phone" class="input" inputmode="tel" value="0901234567"></div><button class="btn" onclick="if(!/^0\\d{9}$/.test($('#fg-phone').value)){App.toast('Số điện thoại không hợp lệ');return}if(!byPhone($('#fg-phone').value)){App.toast('Số điện thoại này chưa có tài khoản.');return}S().resetPhone=$('#fg-phone').value;App.save();App.go('otp/forgot')">Gửi mã OTP</button>`,
  },
  newpass: {
    title: 'Đặt mật khẩu mới', back: true, tabs: false, desc: 'c1',
    render: () => `<div class="field"><label>Mật khẩu mới</label><input id="np1" class="input" type="password"></div><div class="field"><label>Nhập lại</label><input id="np2" class="input" type="password"></div><p class="err-msg" id="np-err"></p><button class="btn" onclick="C.saveNewPass()">Lưu mật khẩu</button>`,
  },
  onboarding: {
    title: 'Hồ sơ gia đình', back: true, tab: 'account', desc: 'c2', member: true,
    render: () => {
      const pf = S().profile;
      return `<p class="muted small">AI dùng thông tin này để gợi ý thực đơn và sản phẩm phù hợp.</p>
      <div class="card"><div class="row between"><b>Số người trong nhà</b><div class="qty"><button onclick="C.pfPeople(-1)">−</button><span>${pf.people}</span><button onclick="C.pfPeople(1)">+</button></div></div>
      ${pf.members.map((m, i) => `<div class="row gap mt"><input class="input" style="flex:1.4" value="${esc(m.role)}" onchange="C.pfMember(${i},'role',this.value)" aria-label="Vai trò"><input class="input" style="flex:1" type="number" min="0" max="110" value="${m.age}" onchange="C.pfMember(${i},'age',this.value)" aria-label="Tuổi"><span class="small muted">tuổi</span></div>`).join('')}</div>
      <div class="sec-title"><h3>Chế độ ăn</h3></div><div class="chips wrap">${Object.entries(DIET).map(([k, v]) => `<button class="chip ${pf.diet === k ? 'on' : ''}" onclick="C.pf('diet','${k}')">${v}</button>`).join('')}</div>
      <div class="sec-title"><h3>Dị ứng</h3></div><div class="chips wrap">${['tôm', 'cá', 'trứng', 'đậu nành', 'gluten', 'hạt'].map((a) => `<button class="chip ${pf.allergies.includes(a) ? 'on' : ''}" onclick="C.pfAllergy('${a}')">${a}</button>`).join('')}</div>
      <div class="field mt"><label>Nguyên liệu không thích / cần tránh</label><input id="pf-avoid" class="input" value="${esc(pf.avoid)}" onchange="S().profile.avoid = this.value; C.pfSave()" placeholder="Ví dụ: hành sống, rau mùi"></div>
      <div class="card"><div class="row between"><b>Ngân sách mỗi tuần</b><b class="price" id="pf-bud-lbl">${fmt(pf.budget)}</b></div>
        <input id="pf-bud-range" type="range" min="0" max="1000" step="1" value="${C.budPos(pf.budget)}" style="width:100%;accent-color:var(--pri)" oninput="C.budSet(C.budVal(+this.value), 'slider')" aria-label="Ngân sách">
        <div class="row gap mt"><input id="pf-bud" class="input" inputmode="numeric" value="${pf.budget.toLocaleString('vi-VN')}" oninput="C.budSet(C.budNum(this.value), 'typing')" onchange="C.budCommit(this.value)" aria-label="Nhập ngân sách"><span class="small muted" style="white-space:nowrap">đ / tuần</span></div>
        <div class="small muted">Từ 100.000đ đến 100.000.000đ. Kéo thanh hoặc gõ số tiền.</div><p class="err-msg" id="pf-bud-err" hidden>Ngân sách phải từ 100.000đ đến 100.000.000đ.</p></div>
      <button class="btn mt2" onclick="C.saveProfile()">Lưu hồ sơ</button>`;
    },
  },
  home: {
    header: false, tab: 'home', desc: 'c3',
    render: () => {
      const c = me(); const d = DB.data; const pf = S().profile;
      const bought = [...new Set(d.orders.filter((o) => o.customer === S().user).flatMap((o) => o.items.map((i) => i.sku)))].filter((s) => !P(s)?.removed).slice(0, 8);
      const fo = AI.parse('');
      const forFamily = d.recipes.filter((r) => r.diets.includes(pf.diet) && AI.allowed(r, fo)).slice(0, 6);
      AI.syncPlan(); const plan = S().plan;
      return `<div class="row between" style="padding-top:8px">${c ? `<button class="card member-card" onclick="C.memberCode()"><span class="row gap">${barcodeSvg(c.phone)}<span class="lv"><b>Hạng ${DB.tier(c.lifetime).name}</b><span>${c.points.toLocaleString('vi-VN')} điểm</span></span></span><span class="row between"><span class="hi"><span>Xin chào</span> <b>${esc(c.name.split(' ').pop())}</b></span><span class="link">Phóng to ›</span></span></button>` : '<div><div class="small muted">Xin chào, khách</div><b style="font-size:19px">Organica</b></div>'}<div class="row gap"><button class="ic" onclick="App.go('notifications')" aria-label="Thông báo">${icon('bell')}${Notif.unread() ? `<i class="badge">${Notif.unread()}</i>` : ''}</button></div></div>
      <div class="search mt" onclick="App.go('search')">${icon('search')}<input placeholder="Tìm trong 1.000+ sản phẩm hữu cơ" readonly><button class="ic" onclick="event.stopPropagation();C.voice()" aria-label="Tìm bằng giọng nói">${icon('mic')}</button><button class="ic" onclick="event.stopPropagation();C.scan()" aria-label="Quét mã">${icon('scan')}</button></div>
      <div class="banners mt">${d.banners.filter((b) => b.active).map((b) => `<div class="banner${b.img ? ' pic' : ''}" style="background:${b.color}" onclick="App.go('${b.skus ? 'banner/' + b.id : 'search'}')">${b.img ? `<img src="${esc(b.img)}" alt="${esc(b.title)}">` : `<div class="grow"><h3>${esc(b.title)}</h3><p>${esc(b.sub)}</p></div><span class="big">${icon('leaf')}</span>`}</div>`).join('')}</div>
      <div class="cta mt" onclick="App.go('ai')"><span class="ico">${icon('spark')}</span><div class="grow"><b>Lên thực đơn tuần này</b><span>AI gợi ý theo hồ sơ gia đình và đồ có sẵn trong tủ</span></div><span class="chev">›</span></div>
      ${plan ? `<div class="card tap mt row gap" onclick="App.go('today')"><span class="ico">${icon('chef')}</span><div class="grow"><b>Hôm nay nấu gì?</b><div class="small muted">${plan.items.filter((i) => i.day === 0).map((i) => DB.recipe(i.rid).name).join(' · ')}</div></div><span class="chev">›</span></div>` : ''}
      <div class="sec-title"><h3>Danh mục</h3></div>
      <div class="cats hscroll">${Object.entries(CAT).map(([k, v]) => `<button onclick="App.go('category/${k}')"><span>${{ veg: '🥬', meat: '🥩', dry: '🌾', care: '🧴' }[k]}<img src="assets/categories/${k}.jpg" alt="" onerror="this.remove()"></span>${v}</button>`).join('')}</div>
      <div class="sec-title"><h3><span class="ico xs hot">${icon('bolt')}</span>Flash Sale hàng tươi</h3><span class="ends"><span>Kết thúc sau</span><b class="countdown" data-end="${new Date().setHours(22, 0, 0, 0)}">--:--</b></span></div>
      <div class="hscroll">${d.flash.items.map((f) => pcard(P(f.sku))).join('')}</div>
      <div class="sec-title"><h3><span class="ico xs">${icon('leaf')}</span>Theo mùa</h3><a onclick="App.go('category/veg')">Xem tất cả</a></div>
      <div class="hscroll">${d.products.filter((p) => p.tags.includes('season')).map(pcard).join('')}</div>
      <div class="sec-title"><h3><span class="ico xs">${icon('plane')}</span>Hàng mới nhập</h3></div>
      <div class="hscroll">${d.products.filter((p) => p.tags.includes('new')).map(pcard).join('')}</div>
      ${bought.length ? `<div class="sec-title"><h3>Mua lại</h3><a onclick="App.go('orders')">Đơn hàng</a></div><div class="hscroll">${bought.map((s) => pcard(P(s))).join('')}</div>` : ''}
      <div class="sec-title"><h3>Hợp với gia đình bạn · ${DIET[pf.diet]}</h3><a onclick="App.go('recipes')">Công thức</a></div>
      ${forFamily.slice(0, 3).map((r) => rcard(r)).join('')}
      <div class="blogs mt">${Object.values(BLOGS).map((b) => `<button class="card" onclick="App.go('blog/${b.id}')"><span class="ico">${icon(b.ic)}</span>${b.title}</button>`).join('')}</div>`;
    },
  },
  category: {
    title: (cat) => CAT[cat], back: true, tab: 'home', desc: 'c3',
    render: (cat) => `<div class="pgrid">${DB.data.products.filter((p) => p.cat === cat).map(pcard).join('')}</div>`,
  },
  banner: {
    title: (id) => esc(DB.data.banners.find((b) => b.id === id)?.title || 'Sản phẩm'), back: true, tab: 'home', desc: 'c3',
    render: (id) => {
      const b = DB.data.banners.find((x) => x.id === id);
      const list = (b?.skus || []).map(P).filter((p) => p && !p.removed);
      return `${b?.sub ? `<p class="small muted">${esc(b.sub)}</p>` : ''}<div class="pgrid">${list.map(pcard).join('')}</div>`;
    },
  },
  ai: {
    title: 'Trợ lý thực đơn AI', back: true, tab: 'menu', desc: 'ai', cls: 'chatbody',
    actions: () => `<button class="ic" onclick="App.go('fridge')" aria-label="Tủ lạnh của tôi">${icon('fridge')}</button><button class="ic" onclick="App.go('planner')" aria-label="Thực đơn">${icon('calendar')}</button>`,
    render: () => {
      const st = S(); const pf = st.profile;
      const quick = ['Nhà 4 người, ăn healthy, dưới 1,5 triệu/tuần', 'Con 2 tuổi, không ăn hải sản, 5 ngày', 'Ăn chay 3 ngày, món nhanh dưới 30 phút', 'Tủ lạnh còn trứng, cà chua, thịt heo – nấu gì?', 'Nhà có ông bà, nấu bổ dưỡng 7 ngày'];
      return `<div class="chat">
        <div class="bubble ai"><div class="ai-head">${icon('spark', 'i')} Organica AI</div>Chào bạn! Mình đã đọc hồ sơ gia đình: <b>${pf.people} người</b>, chế độ <b>${DIET[pf.diet]}</b>${pf.allergies.length ? `, dị ứng <b>${pf.allergies.join(', ')}</b>` : ''}, ngân sách <b>${fmt(pf.budget)}/tuần</b>. Tủ lạnh đang có <b>${st.pantry.length}</b> nguyên liệu. Bạn muốn thực đơn thế nào?</div>
        ${st.chat.map((m) => `<div class="bubble ${m.role}">${m.role === 'ai' ? `<div class="ai-head">${icon('spark', 'i')} Organica AI</div>` : ''}${m.html}</div>`).join('')}
        ${C.aiBusy ? `<div class="bubble ai"><div class="ai-head">${icon('spark', 'i')} Organica AI</div><div class="typing"><i></i><i></i><i></i></div><div class="thinking">${['Đọc hồ sơ gia đình và dị ứng...', 'Kiểm tra nguyên liệu có sẵn trong tủ lạnh...', `Chấm điểm ${DB.data.recipes.length} món theo dinh dưỡng, độ đa dạng, ngân sách...`, 'Ghép món dùng chung nguyên liệu (Zero-Waste)...'].map((x, i) => `<div style="animation-delay:${i * 0.5}s">• ${x}</div>`).join('')}</div></div>` : ''}
      </div>
      <div class="chips mt2 wrap">${quick.map((q) => `<button class="chip" onclick="C.askAI(I18N.vi(this.textContent))">${q}</button>`).join('')}</div>
      ${st.chat.length ? '<button class="link mt" onclick="S().chat=[];S().aiCtx=null;App.save();App.refresh()">Xóa cuộc trò chuyện</button>' : ''}`;
    },
    after: () => {
      const b = $('#screen .body'); b.scrollTop = b.scrollHeight;
      $('#screen').insertAdjacentHTML('beforeend', `<div class="composer"><input id="ai-input" placeholder="Mô tả nhu cầu, ví dụ: 3 người, ăn chay, 5 ngày" onkeydown="if(event.key==='Enter')C.askAI()"><button onclick="C.askAI()" aria-label="Gửi">➤</button></div>`);
    },
  },
  planner: {
    title: 'Thực đơn tuần', tab: 'menu', desc: 'c4',
    actions: () => `<button class="ic" onclick="App.go('fridge')" aria-label="Tủ lạnh của tôi">${icon('fridge')}</button><button class="ic" onclick="App.go('ai')" aria-label="Trợ lý AI">${icon('spark')}</button>`,
    render: () => {
      AI.syncPlan(); const pl = S().plan;
      if (!pl) return `<div class="center mt2"><span class="ico big">${icon('calendar')}</span><h3 class="mt">Chưa có thực đơn tuần</h3><p class="muted">Để AI lên thực đơn 3–7 ngày cho cả nhà, dựa trên hồ sơ gia đình và đồ có sẵn.</p></div><div class="col mt2"><button class="btn" onclick="App.go('ai')">${icon('spark', 'i')} Trò chuyện với Trợ lý AI</button><button class="btn soft" onclick="C.quickPlan()">${icon('bolt', 'i')} Tạo nhanh theo hồ sơ gia đình</button><button class="btn ghost" onclick="App.go('fridge')">${icon('fridge', 'i')} Nấu từ nguyên liệu có sẵn</button></div>`;
      const rows = AI.cart(pl); const cost = rows.filter((x) => !x.skipped).reduce((s, x) => s + x.cost, 0);
      return `<div class="card"><div class="row between"><div><b>${pl.days} ngày · ${pl.people} người</b><div class="small muted">Từ ${dmy(pl.start)} · ${pl.items.length} bữa</div></div><div style="text-align:right"><div class="small muted">Ước tính</div><b class="price">${fmt(cost)}</b></div></div>
        <div class="chips mt">${[3, 4, 5, 6, 7].map((n) => `<button class="chip ${pl.days === n ? 'on' : ''}" onclick="C.planDays(${n})">${n} ngày</button>`).join('')}</div></div>
      <details class="note-box mt"><summary><b>${icon('spark', 'i')} Vì sao AI chọn thực đơn này?</b></summary><ul>${pl.notes.map((n) => `<li>${n}</li>`).join('')}</ul></details>
      <div class="row gap mt"><button class="btn sm soft grow" onclick="C.regen()">${icon('refresh', 'i')} Gợi ý khác</button><button class="btn sm ghost grow" onclick="App.go('today')">${icon('chef', 'i')} Hôm nay nấu gì</button></div>
      <div class="mt">${[...Array(pl.days).keys()].map((d) => `<div class="day"><h4>${d === 0 ? 'Ngày mai · ' : ''}${dmy(addDays(pl.start, d))}</h4>${pl.items.map((it, idx) => (it.day !== d ? '' : (() => { const r = DB.recipe(it.rid); const hasP = r.ing.some((i) => S().pantry.includes(i.sku)); const gs = pl.opts.groups.filter((g) => r.groups.includes(g)); return `<div class="meal" onclick="App.go('recipe/${r.id}')">${rimg(r, 'xs')}<div class="grow"><div class="lbl">${MEAL[it.meal]}${hasP ? ' · <span style="color:var(--pri)">dùng đồ có sẵn</span>' : ''}${gs.length ? ` · <span style="color:var(--sun)">hợp ${gs.map((g) => GROUP[g].toLowerCase()).join(', ')}</span>` : ''}</div><div class="nm">${esc(r.name)}</div><div class="small muted">${r.time} phút · ${r.kcal} kcal</div></div><button class="swap" onclick="event.stopPropagation();C.swapOptions(${idx})" aria-label="Đổi món">${icon('refresh', 'i')}</button></div>`; })())).join('')}</div>`).join('')}</div>
      <div class="sticky-foot"><button class="btn acc" onclick="App.go('plantocart')">${icon('cart', 'i')} Thêm vào giỏ hàng · ${rows.filter((x) => !x.skipped).length} sản phẩm</button></div>`;
    },
  },
  plantocart: {
    title: 'Thêm vào giỏ hàng', back: true, tab: 'menu', desc: 'plan2cart',
    render: () => {
      AI.syncPlan(); const pl = S().plan; if (!pl) return '<p>Chưa có thực đơn.</p>';
      const rows = AI.cart(pl); const buy = rows.filter((x) => !x.skipped);
      const row = (x) => { const p = P(x.sku); return `<div class="li">${pimg(p, 'sm')}<div class="grow"><div class="t">${esc(p.name)} <span class="cert">${esc(p.label)}</span></div><div class="s">Cần ${qtyLabel(x.need, P(x.from || x.sku).unit)} cho ${x.dishes} món → <b>${x.packs} × ${p.pack}${p.unit === 'g' || p.unit === 'ml' ? p.unit : ' ' + p.unit}</b></div>${x.from ? `<div class="s" style="color:var(--sun)">${esc(P(x.from).name)} hết hàng → thay bằng sản phẩm tương đương</div>` : ''}<div class="s">${esc(p.origin)} · còn ${p.stock}</div></div>${x.skipped === 'pantry' ? '<span class="tag">Có sẵn</span>' : `<div style="text-align:right"><div class="strong small">${x.skipped ? '' : fmt(x.cost)}</div><button class="btn xs ${x.skipped ? 'soft' : 'ghost'}" onclick="C.toggleSkip('${x.from || x.sku}')">${x.skipped ? 'Mua lại' : 'Đã có'}</button></div>`}</div>`; };
      return `<div class="note-box">AI đã cộng dồn nguyên liệu của <b>${pl.items.length} bữa</b> cho <b>${pl.people} người</b> và quy đổi ra số gói thật. Bấm "Đã có" để bỏ món bạn có sẵn ở nhà.</div>
        <div class="card mt"><div class="sec-title" style="margin-top:0"><h3>Hàng tươi</h3></div>${buy.filter((x) => P(x.sku).perish).map(row).join('') || '<p class="small muted">Không có</p>'}</div>
        <div class="card"><div class="sec-title" style="margin-top:0"><h3>Đồ khô & gia vị</h3></div>${buy.filter((x) => !P(x.sku).perish).map(row).join('') || '<p class="small muted">Không có</p>'}</div>
        ${rows.some((x) => x.skipped) ? `<div class="card"><div class="sec-title" style="margin-top:0"><h3>Không mua (đã có)</h3></div>${rows.filter((x) => x.skipped).map(row).join('')}</div>` : ''}
        <div class="sticky-foot"><button class="btn acc" onclick="C.planToCart()">Thêm ${buy.length} sản phẩm vào giỏ · ${fmt(buy.reduce((s, x) => s + x.cost, 0))}</button></div>`;
    },
  },
  fridge: {
    title: 'Tủ lạnh của tôi', back: true, tab: 'menu', desc: 'fridge',
    render: () => {
      const pantry = S().pantry; const common = ['TH04', 'RAU03', 'TH02', 'TH08', 'TH01', 'TH07', 'TH05', 'RAU10', 'RAU05', 'RAU04', 'RAU09', 'RAU01', 'RAU12', 'RAU11', 'RAU18', 'RAU20', 'RAU07', 'RAU15', 'KH09', 'KH11'];
      const res = C.fridgeShown === true ? AI.fromPantry({ ...AI.parse(''), avoidP: [] }) : [];
      return `<p class="small muted">Đánh dấu những gì đang có. AI sẽ gợi ý món nấu được ngay, và trừ chúng ra khi thêm thực đơn vào giỏ hàng.</p>
        <div class="search"><input id="pantry-in" placeholder="Tìm sản phẩm: trứng, cá hồi, nấm..." oninput="C.pantrySearch()" onkeydown="if(event.key==='Enter')C.addPantryText()"><button class="btn xs" onclick="C.addPantryText()">Thêm</button></div>
        <div id="pantry-res"></div>
        <div class="sec-title"><h3>Đang có (${pantry.length})</h3>${pantry.length ? '<a onclick="S().pantry=[];C.fridgeShown=false;App.save();App.refresh()">Xóa hết</a>' : ''}</div>
        ${pantry.length ? `<div class="ptiles">${pantry.map((s) => C.ptile(s, true)).join('')}</div>` : '<span class="small muted">Chưa có gì. Bấm vào ảnh bên dưới để thêm.</span>'}
        <div class="sec-title"><h3>Chọn nhanh</h3></div>
        <div class="ptiles">${common.filter((s) => !pantry.includes(s)).map((s) => C.ptile(s, false)).join('')}</div>
        <button class="btn mt2" onclick="C.fridgeAI()" ${pantry.length ? '' : 'disabled'}>${icon('spark', 'i')} AI gợi ý món từ đồ có sẵn</button>
        ${C.fridgeShown === 'busy' ? '<div class="bubble ai mt"><div class="typing"><i></i><i></i><i></i></div><div class="thinking"><div>• Ghép nguyên liệu có sẵn với 40 công thức...</div><div style="animation-delay:.6s">• Ưu tiên món thiếu ít nguyên liệu nhất...</div></div></div>' : ''}
        ${C.fridgeShown === true ? `<div class="sec-title"><h3>Nấu được với đồ có sẵn</h3></div>${res.length ? res.map((x) => `<div class="card"><div class="row gap" onclick="App.go('recipe/${x.r.id}')" style="cursor:pointer">${rimg(x.r, 'sm')}<div class="grow"><b>${esc(x.r.name)}</b><div class="small muted">${x.r.time} phút · ${x.r.kcal} kcal · có sẵn ${x.have.length}/${x.r.ing.length}</div></div><span class="chev">›</span></div>${x.missing.length ? `<div class="row between mt"><span class="small">Thiếu: <b>${x.missing.map((i) => P(i.sku).name).join(', ')}</b></span><button class="btn xs" onclick="C.buyMissing('${x.r.id}')">+ Giỏ</button></div>` : '<div class="tag mt">Đủ nguyên liệu, nấu được ngay</div>'}</div>`).join('') : '<p class="muted">Chưa tìm được món. Thêm vài nguyên liệu chính (thịt, cá, trứng, đậu) nhé.</p>'}<button class="btn soft mt" onclick="C.quickPlan();App.go('planner')">${icon('calendar', 'i')} Lên thực đơn tuần ưu tiên đồ có sẵn</button>` : ''}`;
    },
  },
  today: {
    title: 'Hôm nay nấu gì', back: true, tab: 'menu', desc: 'cook',
    render: (dStr) => {
      AI.syncPlan(); const pl = S().plan;
      if (!pl) return `<p class="muted">Bạn chưa có thực đơn. <a class="link" onclick="App.go('ai')">Tạo với AI</a></p>`;
      const d = dStr !== undefined ? +dStr : Math.max(0, Math.min(pl.days - 1, Math.round((new Date(todayIso() + 'T00:00:00Z') - new Date(pl.start + 'T00:00:00Z')) / 864e5)));
      return `<div class="chips">${[...Array(pl.days).keys()].map((i) => `<button class="chip ${i === d ? 'on' : ''}" onclick="App.go('today/${i}')">${dmy(addDays(pl.start, i))}</button>`).join('')}</div>
        ${pl.items.filter((i) => i.day === d).map((it) => { const r = DB.recipe(it.rid); return `<div class="card mt"><div class="small muted strong">${MEAL[it.meal]}</div><div class="mt" onclick="App.go('recipe/${r.id}')" style="cursor:pointer">${rimg(r, 'wide')}<div class="mt"><b style="font-size:16px">${esc(r.name)}</b><div class="small muted">⏱ ${r.time} phút · ${r.kcal} kcal · ${r.steps.length} bước</div><div class="small muted">${r.ing.map((i) => P(i.sku).name).join(', ')}</div></div></div><div class="row gap mt"><button class="btn sm ghost grow" onclick="App.go('recipe/${r.id}')">Xem công thức</button><button class="btn sm grow" onclick="C.timer=null;App.go('cook/${r.id}/0')">▶ Bắt đầu nấu</button></div></div>`; }).join('')}`;
    },
  },
  cook: {
    title: (rid) => DB.recipe(rid).name, back: true, tabs: false, desc: 'cook',
    render: (rid, iStr) => {
      const r = DB.recipe(rid); const i = +iStr || 0; const n = S().profile.people; const step = r.steps[i];
      const mins = step.match(/\((\d+) phút\)/);
      return `${rimg(r, 'wide mt')}<div class="progress mt"><i style="width:${((i + 1) / r.steps.length) * 100}%"></i></div>
        <div class="row between mt small muted"><span>Bước ${i + 1}/${r.steps.length}</span><span>${n} phần ăn</span></div>
        ${i === 0 ? `<div class="card mt"><b>Chuẩn bị nguyên liệu</b>${r.ing.map((x) => `<div class="li">${pimg(P(x.sku), 'sm')}<span class="grow">${esc(P(x.sku).name)}</span><b>${qtyLabel(x.qty * n, P(x.sku).unit)}</b></div>`).join('')}</div>` : ''}
        <p class="cook-step">${esc(step)}</p>
        ${mins ? (C.timer ? `<div class="card center"><div class="small muted">Đang hẹn giờ</div><div class="timer" data-end="${C.timer}" data-onend="timerDone">--:--</div><button class="btn xs ghost" onclick="C.timer=null;App.refresh()">Dừng</button></div>` : `<button class="btn soft" onclick="C.startTimer(${mins[1]})">⏱ Hẹn giờ ${mins[1]} phút</button>`) : ''}
        <div class="row gap mt2"><button class="btn ghost" ${i === 0 ? 'disabled' : ''} onclick="C.timer=null;App.go('cook/${rid}/${i - 1}')">‹ Trước</button>${i < r.steps.length - 1 ? `<button class="btn" onclick="C.timer=null;App.go('cook/${rid}/${i + 1}')">Tiếp ›</button>` : `<button class="btn acc" onclick="C.timer=null;App.toast('🎉 Hoàn thành! Chúc cả nhà ngon miệng');App.go('today')">Hoàn thành</button>`}</div>`;
    },
  },
  recipes: {
    title: 'Công thức', back: true, tab: 'menu', desc: 'c5',
    render: () => {
      const f = S().rf;
      const list = DB.data.recipes.filter((r) => (!f.g || r.groups.includes(f.g)) && (!f.t || r.time <= f.t) && (!f.fav || S().favRecipes.includes(r.id)) && (!f.q || norm(r.name).includes(norm(f.q))));
      const chip = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" onclick="S().rf.${k}=S().rf.${k}===${JSON.stringify(v).replace(/"/g, "'")}?'':${JSON.stringify(v).replace(/"/g, "'")};App.save();App.refresh()">${l}</button>`;
      return `<div class="search">${icon('search')}<input placeholder="Tìm món" value="${esc(f.q || '')}" onchange="S().rf.q=this.value;App.save();App.refresh()"></div>
        <div class="chips mt">${Object.entries(GROUP).map(([k, v]) => chip('g', k, v)).join('')}</div>
        <div class="chips mt">${chip('t', 15, '⏱ Dưới 15 phút')}${chip('t', 30, '⏱ Dưới 30 phút')}<button class="chip ${f.fav ? 'on' : ''}" onclick="S().rf.fav=!S().rf.fav;App.save();App.refresh()">♥ Yêu thích</button></div>
        <p class="small muted mt">${list.length} công thức</p>${list.map((r) => rcard(r, r.groups.length ? `<div class="row gap wrap" style="margin-top:3px">${r.groups.map((g) => `<span class="tag">${GROUP[g]}</span>`).join('')}</div>` : '')).join('')}`;
    },
  },
  recipe: {
    title: 'Công thức', back: true, tab: 'menu', desc: 'c5', cls: 'flush',
    actions: (rid) => `<button class="ic" onclick="C.favRecipe('${rid}')" aria-label="Yêu thích">${S().favRecipes.includes(rid) ? '❤️' : '🤍'}</button>`,
    render: (rid) => {
      const r = DB.recipe(rid); const n = C.recipePeople || S().profile.people;
      return `${rimg(r, 'hero')}<div style="padding:16px">
        <h2 style="font-size:22px">${esc(r.name)}</h2>
        <div class="row gap wrap mt"><span class="tag">⏱ ${r.time} phút</span><span class="tag acc">🔥 ${r.kcal} kcal/phần</span>${r.diets.map((d) => `<span class="tag gray">${DIET[d]}</span>`).join('')}${r.groups.map((g) => `<span class="tag blue">${GROUP[g]}</span>`).join('')}${DB.allergens(r).map((a) => `<span class="tag red">Có ${a}</span>`).join('')}${hasHoney(r) ? '<span class="tag red">Không dùng cho bé dưới 1 tuổi</span>' : ''}</div>
        <div class="row between mt2"><h3 style="font-size:16px">Nguyên liệu</h3><div class="qty"><button onclick="C.recipePeople=Math.max(1,${n}-1);App.refresh()">−</button><span>${n}</span><button onclick="C.recipePeople=${n}+1;App.refresh()">+</button></div></div>
        <div class="card mt">${r.ing.map((x) => { const p = P(x.sku); return `<div class="li tap" onclick="App.go('product/${p.sku}')">${pimg(p, 'sm')}<div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${esc(p.label)} · ${esc(p.origin)}</div></div>${S().pantry.includes(p.sku) ? '<span class="tag">Có sẵn</span>' : ''}<b class="small">${qtyLabel(x.qty * n, p.unit)}</b></div>`; }).join('')}</div>
        <div class="row gap mt"><button class="btn soft" onclick="C.buyRecipe('${r.id}')">${icon('cart', 'i')} Mua nguyên liệu</button><button class="btn ghost" onclick="C.addToPlan('${r.id}')">${icon('calendar', 'i')} Thêm vào thực đơn</button></div>
        <h3 class="mt2" style="font-size:16px">Cách nấu</h3>
        <ol style="padding-left:20px">${r.steps.map((s) => `<li style="margin:8px 0">${esc(s)}</li>`).join('')}</ol>
        <button class="btn mt" onclick="C.timer=null;App.go('cook/${r.id}/0')">▶ Bắt đầu nấu từng bước</button></div>`;
    },
  },
  search: {
    title: 'Tìm kiếm', tab: 'search', desc: 'c6',
    suggest() {
      const q = norm(S().q);
      if (!q) return `<div class="small muted">Tìm gần đây</div><div class="chips wrap mt">${['bí đỏ', 'cá hồi', 'yến mạch', 'rau ăn lá'].map((x) => `<button class="chip" onclick="$('#sr-in').value='${x}';C.searchInput('${x}')">${x}</button>`).join('')}</div>`;
      const m = DB.data.products.filter((p) => norm(p.name).includes(q)).slice(0, 4);
      return m.length ? m.map((p) => `<div class="li tap" onclick="App.go('product/${p.sku}')"><span>${icon('search')}</span><span class="grow">${esc(p.name)}</span></div>`).join('') : '';
    },
    list() {
      const q = norm(S().q); const f = S().filters;
      const ORIGIN = { lt: 'Long Thành', hn: 'Organica Hà Nội', lk: 'liên kết', nk: 'Nhập khẩu' };
      let list = DB.data.products.filter((p) => (!q || norm(p.name + ' ' + p.origin + ' ' + p.label).includes(q)) && (!f.label || p.label === f.label) && (!f.origin || p.origin.includes(ORIGIN[f.origin])) && (!f.stock || p.stock > 0) && (!f.cat || p.cat === f.cat));
      if (f.sort === 'asc') list.sort((a, b) => unitPrice(a) - unitPrice(b)); if (f.sort === 'desc') list.sort((a, b) => unitPrice(b) - unitPrice(a));
      return list;
    },
    results() {
      const list = this.list(); const nf = Object.values(S().filters).filter(Boolean).length;
      return `<div class="row between"><span class="small muted">${list.length} sản phẩm</span><button class="btn sm ${nf ? '' : 'ghost'}" onclick="C.openFilters()">⚙️ Bộ lọc${nf ? ` (${nf})` : ''}</button></div><div class="pgrid mt">${list.map(pcard).join('')}</div>`;
    },
    render() {
      return `<div class="search">${icon('search')}<input id="sr-in" placeholder="Rau, thịt, gia vị, mỹ phẩm..." value="${esc(S().q)}" oninput="C.searchInput(this.value)"><button class="clear" onclick="C.clearSearch()" aria-label="Xóa nội dung tìm kiếm">✕</button><button class="ic" onclick="C.voice()" aria-label="Tìm bằng giọng nói">${icon('mic')}</button><button class="ic" onclick="C.scan()" aria-label="Quét mã vạch">${icon('scan')}</button></div>
        <div id="sr-suggest" class="mt">${this.suggest()}</div>
        <div id="sr-results" class="mt">${this.results()}</div>`;
    },
  },
  product: {
    title: '', back: true, tab: 'search', desc: 'c6', cls: 'flush',
    actions: (sku) => `<button class="ic" onclick="C.favProduct('${sku}')" aria-label="Yêu thích">${S().favProducts.includes(sku) ? '❤️' : '🤍'}</button><button class="ic" onclick="App.go('cart')" aria-label="Giỏ hàng">${icon('cart')}</button>`,
    render: (sku) => {
      const p = P(sku); const fp = DB.flashPrice(p);
      const recs = DB.data.recipes.filter((r) => r.ing.some((i) => i.sku === sku));
      const revs = DB.data.reviews.filter((v) => v.sku === sku && !v.hidden);
      const rating = revs.length ? +(revs.reduce((s, v) => s + v.stars, 0) / revs.length).toFixed(1) : p.rating || 5; // điểm theo đánh giá thật đang hiện
      const alt = (p.alt || []).map(P).filter((a) => a && a.stock > 0);
      return `${pimg(p, 'hero')}<div style="padding:16px">
        <div class="row gap wrap"><span class="cert">${esc(p.label)}</span>${p.cert ? `<span class="small muted">Số CN: ${esc(p.cert)}</span>` : ''}</div>
        <h2 style="font-size:21px;margin-top:8px">${esc(p.name)}</h2>
        <div class="small" style="color:var(--gold)">${stars(rating)} <span class="muted">${rating} · ${revs.length} đánh giá</span></div>
        <div class="mt"><span class="price" style="font-size:22px">${fmt(unitPrice(p))}</span>${fp ? `<span class="strike">${fmt(p.price)}</span> <span class="tag acc">Flash Sale</span>` : ''}<span class="muted small"> / ${p.pack}${p.unit === 'g' || p.unit === 'ml' ? p.unit : ' ' + p.unit}</span></div>
        <div class="card mt">${[['📍 Xuất xứ', p.origin], ['🏷️ Chứng nhận', p.label], ['📦 Tồn kho', p.stock > 0 ? `Còn ${p.stock}` : '<span style="color:var(--red)">Tạm hết hàng</span>'], ['📅 Hạn dùng', p.perish ? `${p.exp} ngày kể từ ngày giao` : `${Math.round(p.exp / 30)} tháng`], ['❄️ Bảo quản', p.storage]].map(([k, v]) => `<div class="li"><span class="small muted" style="width:96px">${k}</span><span class="grow small">${v}</span></div>`).join('')}</div>
        ${p.stock <= 0 && alt.length ? `<div class="note-box mt"><b>Gợi ý thay thế có dinh dưỡng tương tự</b>${alt.map((a) => `<div class="li tap" onclick="App.go('product/${a.sku}')">${pimg(a, 'xs')}<span class="grow">${esc(a.name)}</span><b class="small">${fmt(a.price)}</b></div>`).join('')}</div>` : ''}
        ${recs.length ? `<div class="sec-title"><h3>Món ngon với ${esc(p.name)}</h3></div>${recs.slice(0, 4).map((r) => rcard(r)).join('')}` : ''}
        <div class="sec-title"><h3>Đánh giá của khách</h3></div>${revs.length ? revs.map((v) => `<div class="card"><div class="row between"><b class="small">${esc(v.customer)}</b><span style="color:var(--gold)">${stars(v.stars)}</span></div><p class="small" style="margin:6px 0 0">${esc(v.text)}</p>${v.reply ? `<p class="small muted" style="margin:6px 0 0">↳ Organica: ${esc(v.reply)}</p>` : ''}</div>`).join('') : '<p class="small muted">Chưa có đánh giá</p>'}
        <div class="sticky-foot" style="margin:16px -16px -16px"><button class="btn" ${p.stock <= 0 ? 'disabled' : ''} onclick="C.add('${p.sku}')">${p.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ · ' + fmt(unitPrice(p))}</button></div></div>`;
    },
  },
  cart: {
    title: 'Giỏ hàng', tab: 'cart', desc: 'c7', member: 'xem giỏ hàng và đặt mua',
    render: () => {
      const st = S(); const keys = Object.keys(st.cart);
      if (!keys.length) return `<div class="center mt2"><span class="ico big">${icon('cart')}</span><h3 class="mt">Giỏ hàng trống</h3><p class="muted">Lên thực đơn tuần rồi thêm vào giỏ hàng để mua đủ nguyên liệu trong một chạm.</p><button class="btn mt" onclick="App.go('ai')">${icon('spark', 'i')} Lên thực đơn với AI</button></div>`;
      const d = C.draft();
      const row = (sku) => { const p = P(sku); const it = st.cart[sku]; const g = giftCount(it); const src = it.menu && it.single > g ? 'Thực đơn + mua lẻ' : it.menu ? 'Từ thực đơn' : 'Mua lẻ'; return `<div class="li">${pimg(p, 'sm')}<div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${it.single + it.menu > g ? `<span class="tag ${it.menu ? '' : 'gray'}">${src}</span> ` : ''}${g ? `<span class="tag acc">Quà đổi điểm ×${g}</span> ` : ''}${p.stock < it.single + it.menu ? `<span style="color:var(--red)">chỉ còn ${p.stock}</span>` : `còn ${p.stock}`}</div><div class="strong small mt" style="margin-top:4px">${fmt(unitPrice(p) * (it.single + it.menu - g))}</div></div><div class="qty"><button onclick="C.qty('${sku}',-1)" aria-label="Bớt">−</button><span>${it.single + it.menu}</span><button onclick="C.qty('${sku}',1)" aria-label="Thêm">+</button></div></div>`; };
      const fresh = keys.filter((k) => P(k).perish); const dry = keys.filter((k) => !P(k).perish);
      const dl = st.delivery;
      return `${fresh.length ? `<div class="card"><div class="row between"><b>🥬 Hàng tươi (${fresh.length})</b><span class="small muted">giao lạnh</span></div>${fresh.map(row).join('')}</div>` : ''}
        ${dry.length ? `<div class="card"><b>🌾 Hàng khô & đồ dùng (${dry.length})</b>${dry.map(row).join('')}</div>` : ''}
        ${st.plan && d.isMenu ? `<button class="link mt" onclick="App.go('today')">${icon('chef', 'i')} Xem cách nấu các món trong thực đơn</button>` : ''}
        <div class="card mt"><b>🚚 Chia đợt giao theo lịch nấu</b><div class="chips mt">${[1, 2, 3].map((k) => `<button class="chip ${dl.k === k ? 'on' : ''}" onclick="C.setDeliveries(${k})">${k} đợt</button>`).join('')}</div>
          ${dl.list.map((x, i) => { const skus = keys.filter((k) => C.alloc(k)[i] > 0); return `<div class="card" style="box-shadow:none;border:1px solid var(--line);margin-top:10px"><div class="row between"><b>Đợt ${i + 1}</b><span class="small muted">${skus.length} sản phẩm</span></div><div class="row gap mt"><select class="input" onchange="C.setDel(${i},'date',this.value);App.refresh()">${[...Array(8).keys()].slice(1).map((o) => { const v = addDays(todayIso(), o); return `<option value="${v}" ${v === x.date ? 'selected' : ''}>${dmy(v)}</option>`; }).join('')}</select><select class="input" onchange="C.setDel(${i},'slot',this.value)">${DB.data.settings.slots.map((s) => `<option ${s === x.slot ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="small muted mt">${skus.map((k) => { const q = C.alloc(k)[i]; return P(k).name + (q > 1 || q < C.alloc(k).reduce((a, b) => a + b, 0) ? ' ×' + q : ''); }).join(', ') || 'Chưa có sản phẩm'}</div></div>`; }).join('')}
          ${dl.k > 1 ? `<p class="small muted mt">${dl.split ? 'Bạn đã tự chia sản phẩm cho từng đợt.' : 'Hàng tươi được xếp vào đợt gần ngày nấu nhất.'} Mỗi đợt sau tính phí giao lạnh ${fmt(DB.data.settings.chillFee)}.</p>
          <div class="row gap mt"><button class="btn sm ${dl.edit ? '' : 'ghost'}" onclick="C.toggleSplit()">${dl.edit ? 'Xong' : '✏️ Tự chia sản phẩm cho từng đợt'}</button>${dl.split ? `<button class="link" onclick="C.resetSplit()">Chia lại theo lịch nấu</button>` : ''}</div>
          ${dl.edit ? `<p class="small muted mt">Bấm + ở một đợt để chuyển 1 món từ đợt khác sang, bấm − để trả về đợt khác. Tổng số lượng không đổi.</p>${keys.map((k) => { const a = C.alloc(k); return `<div class="split-row"><div class="row gap">${pimg(P(k), 'xs')}<span class="grow small strong">${esc(P(k).name)}</span><span class="small muted nowrap">Tổng ${a.reduce((x, q) => x + q, 0)}</span></div><div class="split-qty">${a.map((q, i) => `<div><span class="small muted">Đợt ${i + 1}</span><div class="qty"><button onclick="C.moveQty('${k}',${i},-1)" aria-label="Bớt ở đợt ${i + 1}" ${q ? '' : 'disabled'}>−</button><span>${q}</span><button onclick="C.moveQty('${k}',${i},1)" aria-label="Thêm ở đợt ${i + 1}" ${q === a.reduce((x, y) => x + y, 0) ? 'disabled' : ''}>+</button></div></div>`).join('')}</div></div>`; }).join('')}` : ''}` : ''}</div>
        <div class="card mt"><div class="row between"><span>Tạm tính</span><b>${fmt(d.subtotal)}</b></div><div class="row between small muted mt"><span>Phí giao hàng (${dl.k} đợt)</span><span>${d.ship ? fmt(d.ship) : 'Miễn phí'}</span></div>${d.subtotal < DB.data.settings.freeMin ? `<p class="small" style="color:var(--sun);margin:6px 0 0">Mua thêm ${fmt(DB.data.settings.freeMin - d.subtotal)} để miễn phí giao đợt đầu</p>` : ''}</div>
        <div class="sticky-foot"><button class="btn" onclick="C.checkout()">Thanh toán · ${fmt(d.subtotal + d.ship)}</button></div>`;
    },
  },
  checkout: {
    title: 'Thanh toán', back: true, tabs: false, desc: 'c8', member: 'thanh toán',
    render: () => {
      const st = S(); if (!PAY[st.payMethod]) st.payMethod = 'momo'; // phương thức đã bỏ (Napas) còn lưu trong trình duyệt
      if (!cartCount()) return '<p class="muted">Giỏ hàng trống.</p><button class="btn" onclick="App.go(\'home\')">Về trang chủ</button>';
      const d = C.draft(); const c = me();
      return `<div class="card"><div class="row between"><b>📍 Giao đến</b><a class="link" onclick="App.go('addresses')">Đổi</a></div><div class="small mt">${esc(c.name)} · ${esc(c.phone)}</div><div class="small muted">${st.addresses[0] ? esc(st.addresses[0].text) : '<a class="link" onclick="C.addrModal()">+ Thêm địa chỉ giao hàng</a>'}</div></div>
        <div class="card"><b>🚚 ${st.delivery.k} đợt giao</b>${st.delivery.list.map((x, i) => `<div class="small muted">Đợt ${i + 1}: ${dmy(x.date)}, ${x.slot}</div>`).join('')}<div class="small mt">${d.items.length} sản phẩm · ${d.items.reduce((s, i) => s + i.qty, 0)} món hàng</div></div>
        <div class="card tap" onclick="C.pickVoucher()"><div class="row between"><b>🎟️ Voucher</b><span class="small">${d.voucher ? `<span class="tag acc">${d.voucher.code}</span>` : 'Chọn voucher ›'}</span></div>${d.vErr ? `<div class="err-msg mt">${d.vErr}</div>` : ''}</div>
        <div class="card"><div class="row between"><div><b>⭐ Dùng điểm thưởng</b><div class="small muted" data-live>Bạn có ${c.points} điểm (1 điểm = ${fmt(DB.data.membership.redeemValue)})</div></div><label class="switch"><input type="checkbox" ${st.usePoints ? 'checked' : ''} onchange="C.saveCheckoutFields();S().usePoints=this.checked;App.save();App.refresh()"><span></span></label></div></div>
        <div class="card"><div class="row between"><b>🧾 Xuất hóa đơn VAT</b><label class="switch"><input id="vat-on" type="checkbox" ${st.vat ? 'checked' : ''} onchange="C.saveCheckoutFields();App.refresh()"><span></span></label></div>${st.vat ? `<div class="mt"><input id="vat-co" class="input mb" placeholder="Tên công ty" value="${esc(st.vat.company)}"><input id="vat-tax" class="input mb" placeholder="Mã số thuế" inputmode="numeric" value="${esc(st.vat.tax)}"><input id="vat-mail" class="input" placeholder="Email nhận hóa đơn" value="${esc(st.vat.email)}"></div>` : ''}</div>
        <div class="sec-title"><h3>Phương thức thanh toán</h3></div>
        <div class="paylist">${Object.entries(PAY).filter(([k]) => k === 'cod' || DB.data.settings.integrations.some((g) => g.on && norm(g.name).includes(k === 'card' ? 'visa' : k))).map(([k, v]) => `<label class="${st.payMethod === k ? 'on' : ''}"><input type="radio" name="pm" ${st.payMethod === k ? 'checked' : ''} onchange="C.saveCheckoutFields();S().payMethod='${k}';App.save();App.refresh()"><span class="logo-box">${payLogo(k)}</span><span class="grow small strong">${v.name}</span></label>`).join('')}</div>
        <div class="field"><label>Ghi chú cho shipper</label><input id="co-note" class="input" value="${esc(st.note || '')}" placeholder="Ví dụ: gọi trước khi giao"></div>
        <div class="card" data-live><div class="row between small"><span>Tạm tính</span><span>${fmt(d.subtotal)}</span></div><div class="row between small mt"><span>Phí giao hàng</span><span>${fmt(d.ship)}</span></div>${d.discount ? `<div class="row between small mt"><span>Voucher</span><span style="color:var(--pri)">−${fmt(d.discount)}</span></div>` : ''}${d.pointsUsed ? `<div class="row between small mt"><span>Điểm (${d.pointsUsed})</span><span style="color:var(--pri)">−${fmt(d.pointsValue)}</span></div>` : ''}<div class="divider"></div><div class="row between"><b>Tổng thanh toán</b><b class="price" style="font-size:18px">${fmt(d.total)}</b></div><div class="small muted">Nhận ${d.earn} điểm thưởng${d.total >= DB.data.settings.otpLimit ? ' · Đơn từ ' + fmt(DB.data.settings.otpLimit) + ' cần xác thực OTP' : ''}</div></div>
        <div class="sticky-foot"><button class="btn" onclick="C.startPay()">${st.payMethod === 'cod' ? 'Đặt hàng' : 'Thanh toán'} · ${fmt(d.total)}</button></div>`;
    },
  },
  pay: {
    title: (m) => PAY[m].name, back: true, tabs: false, desc: 'pay', member: 'thanh toán',
    render: (m) => {
      if (!C.pay || C.pay.method !== m || C.pay.step === 'done') C.pay = { method: m, step: 'start', tries: 0, code: 'OG' + String(10302 + DB.data.orders.length).slice(-5) };
      const pay = C.pay; const d = C.draft();
      if (!d.items.length) return '<p class="muted">Giỏ hàng trống.</p>';
      const head = `<div class="small muted">Organica · Đơn ${pay.code}</div><div class="pay-amount">${fmt(d.total)}</div>`;
      if (pay.step === 'otp') return `<div class="pay-screen">${payLogo(m, true)}${head}<p>Nhập mã OTP gửi tới số ${esc(me().phone.replace(/(\d{3})\d{4}/, '$1****'))}</p>${otpBoxes()}<p class="small muted">Mã hết hạn sau <span class="countdown" data-end="${Date.now() + 120000}" data-onend="payFail" data-arg="Mã OTP hết hạn">02:00</span></p><button class="link" onclick="C.sendOtp()">Gửi lại mã</button><button class="btn ghost mt2" onclick="C.payFail('Khách hủy giao dịch')">Hủy giao dịch</button></div>`;
      if (m === 'cod') return `<div class="pay-screen">${payLogo('cod', true)}${head}<p>Bạn sẽ trả tiền mặt cho nhân viên giao hàng.${S().delivery.k > 1 ? `<br>Đơn có ${S().delivery.k} đợt giao, mỗi đợt thanh toán phần hàng của đợt đó.` : ''}</p><div class="card" style="width:100%;text-align:left">${S().delivery.list.map((x, i) => `<div class="li"><span class="grow">Đợt ${i + 1} · ${dmy(x.date)}</span><span class="small">${x.slot}</span></div>`).join('')}</div><p class="small muted">Vui lòng chuẩn bị tiền mặt để việc giao hàng nhanh hơn.</p><button class="btn mt" onclick="C.payStep('confirm')">Xác nhận đặt hàng</button></div>`;
      if (['momo', 'zalopay', 'vnpay', 'shopeepay'].includes(m)) {
        if (pay.step === 'start') { setTimeout(() => C.pay?.step === 'start' && C.walletOpen(), 50); }
        if (pay.step === 'start' || pay.step === 'redirect') return `<div class="pay-screen" style="justify-content:center;min-height:80%">${payLogo(m, true)}<div class="typing mt"><i></i><i></i><i></i></div><p>Đang chuyển sang ứng dụng ${PAY[m].name}...</p></div>`;
        return `<div class="pay-screen">${payLogo(m, true)}<div class="card" style="width:100%"><div class="small muted">Nhà cung cấp</div><b>Công ty CP Đầu tư Organica</b><div class="divider"></div>${head}<div class="small muted">Nội dung: Thanh toán đơn hàng ${pay.code}</div></div><p class="small">Giao dịch hết hạn sau <span class="countdown" data-end="${Date.now() + 300000}" data-onend="payFail" data-arg="Hết thời gian thanh toán">05:00</span></p><button class="btn" onclick="C.payStep('confirm')">Xác nhận thanh toán</button><button class="btn ghost" onclick="C.payFail('Khách hủy giao dịch trên ví')">Hủy giao dịch</button></div>`;
      }
      if (m === 'vietqr') {
        if (pay.step === 'waiting') return `<div class="pay-screen" style="justify-content:center;min-height:80%">${payLogo(m, true)}<div class="typing mt"><i></i><i></i><i></i></div><p>Đang chờ ngân hàng xác nhận giao dịch...</p></div>`;
        return `<div class="pay-screen">${payLogo(m, true)}${head}${qrSvg(pay.code + d.total)}<p class="small muted">Mở app ngân hàng bất kỳ và quét mã để thanh toán</p><div class="card small" style="width:100%;text-align:left">${[['Ngân hàng', 'Vietcombank'], ['Số tài khoản', '0071 0012 34567'], ['Chủ tài khoản', 'CONG TY CP DAU TU ORGANICA'], ['Số tiền', fmt(d.total)], ['Nội dung', pay.code + ' ORGANICA']].map(([k, v]) => `<div class="row between" style="padding:4px 0"><span class="muted">${k}</span><b>${v}</b></div>`).join('')}</div><p class="small">Mã QR hết hạn sau <span class="countdown" data-end="${Date.now() + 900000}" data-onend="payFail" data-arg="Mã QR hết hạn">15:00</span></p><button class="btn" onclick="C.bankWait()">Tôi đã chuyển khoản</button><button class="btn ghost" onclick="C.payFail('Khách hủy giao dịch')">Hủy</button></div>`;
      }
      return `<div class="pay-screen">${payLogo(m, true)}${head}<div class="cardvis"><div class="row between"><b>VISA</b><span>💳</span></div><div class="no">4111 1111 1111 1111</div><div class="row between small"><span>NGUYEN VAN A</span><span>12/29</span></div></div>
        <div style="width:100%;text-align:left" class="mt"><div class="field"><label>Số thẻ</label><input class="input" value="4111 1111 1111 1111" readonly></div><div class="row gap"><div class="field grow"><label>Tên chủ thẻ</label><input class="input" value="NGUYEN VAN A" readonly></div><div class="field" style="width:90px"><label>Hết hạn</label><input class="input" value="12/29" readonly></div><div class="field" style="width:70px"><label>CVV</label><input class="input" value="•••" readonly></div></div><p class="small muted">🔒 Thông tin thẻ được mã hóa và không lưu trên ứng dụng.</p></div>
        <button class="btn" onclick="C.payStep('otp')">Thanh toán ${fmt(d.total)}</button><button class="btn ghost" onclick="C.payFail('Khách hủy giao dịch')">Hủy</button></div>`;
    },
    after: () => { C.otpDone = (code) => C.payOtp(code); setTimeout(() => document.querySelector('.otp input')?.focus(), 50); },
  },
  result: {
    title: 'Kết quả', tabs: false, desc: 'pay',
    render: (id, ok, reason) => {
      if (ok !== 'ok') return `<div class="pay-screen"><div class="success-ic fail">✕</div><h2>Thanh toán không thành công</h2><p class="muted">${esc(reason || '')}</p><p class="small muted">Giỏ hàng vẫn được giữ nguyên, bạn chưa bị trừ tiền.</p><button class="btn mt" onclick="App.go('pay/${C.pay?.method || S().payMethod}')">Thử lại</button><button class="btn ghost" onclick="App.go('checkout')">Chọn phương thức khác</button><button class="btn ghost" onclick="App.go('home')">Về trang chủ</button></div>`;
      const o = myOrder(id); if (!o) return '<p>Không tìm thấy đơn.</p>';
      return `<div class="pay-screen"><div class="success-ic">✓</div><h2>${o.pay.method === 'cod' ? 'Đặt hàng thành công' : 'Thanh toán thành công'}</h2><div class="row gap pay-line">${payLogo(o.pay.method)}<span class="muted">Mã đơn <b>${o.id}</b> · ${PAY[o.pay.method].name}</span></div><div class="pay-amount">${fmt(o.total)}</div>
        <div class="card" style="width:100%;text-align:left">${o.deliveries.map((x) => `<div class="li"><span class="grow">🚚 Đợt ${x.no}: ${dmy(x.date)}</span><span class="small">${x.slot}</span></div>`).join('')}<div class="li"><span class="grow">⭐ Điểm được cộng</span><b>+${Math.floor(o.total / DB.data.membership.perAmount)}</b></div>${o.vat ? '<div class="li"><span class="grow">🧾 Hóa đơn VAT</span><span class="small">Gửi qua email</span></div>' : ''}</div>
        <button class="btn mt" onclick="App.go('order/${o.id}')">Theo dõi đơn hàng</button>${o.recipes.length ? `<button class="btn soft" onclick="App.go('today')">${icon('chef', 'i')} Xem cách nấu các món đã đặt</button>` : ''}<button class="btn ghost" onclick="App.go('home')">Về trang chủ</button></div>`;
    },
  },
  orders: {
    title: 'Đơn hàng của tôi', back: true, tab: 'account', desc: 'c9', member: 'xem đơn hàng',
    render: () => {
      const tab = S().orderTab;
      const mine = DB.data.orders.filter((o) => o.customer === S().user);
      const grp = { active: (s) => !['delivered', 'cancelled'].includes(s), done: (s) => s === 'delivered', cancel: (s) => s === 'cancelled' };
      const list = mine.filter((o) => grp[tab](DB.orderStatus(o)));
      return `<div class="chips">${[['active', 'Đang xử lý'], ['done', 'Đã giao'], ['cancel', 'Đã hủy']].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" onclick="S().orderTab='${k}';App.save();App.refresh()">${l} (${mine.filter((o) => grp[k](DB.orderStatus(o))).length})</button>`).join('')}</div>
        ${list.map((o) => { const s = DB.orderStatus(o); return `<div class="card tap mt" onclick="App.go('order/${o.id}')"><div class="row between"><b>${o.id}</b><span class="status ${s}">${ORDER_STATUS[s]}</span></div><div class="small muted">${hm(o.created)} · ${o.items.length} sản phẩm · ${o.deliveries.length} đợt giao${o.type === 'menu' ? ' · theo thực đơn' : ''}</div><div class="row gap mt"><div class="thumbs grow">${o.items.map((i) => pimg(P(i.sku), 'xs')).join('')}</div><b class="price nowrap">${fmt(o.total)}</b></div></div>`; }).join('') || '<p class="muted mt2 center">Không có đơn nào</p>'}`;
    },
  },
  order: {
    title: (id) => 'Đơn ' + id, back: true, tab: 'account', desc: 'c9', member: 'xem đơn hàng',
    render: (id) => {
      const o = myOrder(id); if (!o) return '<p>Không tìm thấy đơn</p>';
      const s = DB.orderStatus(o); const steps = ['pending', 'packing', 'shipping', 'delivered'];
      return `<div class="card"><div class="row between"><b>Trạng thái</b><span class="status ${s}">${ORDER_STATUS[s]}</span></div><div class="small muted">Đặt lúc ${hm(o.created)}</div></div>
        ${o.deliveries.map((d) => `<div class="card"><div class="row between"><b>${icon('truck', 'i')} Đợt ${d.no} · ${dmy(d.date)}</b><span class="small muted">${d.slot}</span></div>${d.cancelled ? `<span class="status cancelled">Đã hủy đợt này</span>${d.refund ? `<div class="small muted mt">${cutNote(d)}</div>` : ''}` : `<div class="steps">${steps.map((x, i) => `<div class="st ${i <= steps.indexOf(d.status) ? 'done' : ''}"><i>${i <= steps.indexOf(d.status) ? '✓' : ''}</i>${ORDER_STATUS[x]}</div>`).join('')}</div>${d.status === 'shipping' ? `<button class="btn sm mt" onclick="App.go('track/${o.id}/${d.no}')">${icon('pin', 'i')} Theo dõi GPS</button>` : ''}`}${d.skus ? `<div class="small muted mt">${d.skus.map((k) => P(k).name + (d.qty?.[k] ? ' ×' + d.qty[k] : '')).join(', ')}</div>` : ''}</div>`).join('')}
        <div class="card"><b>Sản phẩm</b>${o.items.map((i) => `<div class="li">${pimg(P(i.sku), 'xs')}<span class="grow small">${esc(P(i.sku).name)} × ${i.qty}${i.free ? ` <span class="tag acc">Quà đổi điểm ×${i.free}</span>` : ''}</span><b class="small">${fmt(DB.lineTotal(i))}</b></div>`).join('')}</div>
        ${o.recipes.length ? `<div class="card"><b>${icon('chef', 'i')} Món nấu từ đơn này</b>${o.recipes.map((rid) => { const r = DB.recipe(rid); return `<div class="li tap" onclick="App.go('recipe/${rid}')">${rimg(r, 'xs')}<span class="grow small">${esc(r.name)}</span><span class="link">Xem cách nấu ›</span></div>`; }).join('')}</div>` : ''}
        <div class="card small"><div class="row between"><span>Thanh toán</span><span class="row gap">${payLogo(o.pay.method)} <span class="status ${DB.payStatus(o)}">${PAY_STATUS[DB.payStatus(o)]}</span></span></div>${orderSums(o)}<div class="row between mt"><span>Tổng tiền</span><b>${fmt(o.total)}</b></div>${o.vat ? `<div class="row between mt"><span>Hóa đơn VAT</span><span>${o.vat.sent ? 'Đã gửi ' + esc(o.vat.email) : 'Đang xử lý'}</span></div>` : ''}<div class="mt muted">${icon('pin', 'i')} ${esc(o.address)}</div></div>
        ${o.returnReq ? `<div class="note-box mt"><b>Yêu cầu đổi trả</b><div class="small">${esc(o.returnReq.reason)}</div><span class="status ${o.returnReq.status === 'refunded' ? 'refunded' : o.returnReq.status === 'rejected' ? 'cancelled' : 'processing'}">${{ new: 'Đã gửi, chờ xử lý', processing: 'Đang xử lý', refunded: 'Đã hoàn tiền', rejected: 'Bị từ chối', approved: 'Đã duyệt' }[o.returnReq.status]}</span>${o.returnReq.refunded ? ` <b class="small">${fmt(o.returnReq.refunded)}</b>` : ''}</div>` : ''}
        ${o.rating ? `<div class="card mt small">Bạn đã đánh giá <span style="color:var(--gold)">${stars(o.rating.stars)}</span> ${esc(o.rating.text)}</div>` : ''}
        <div class="col mt">${s === 'pending' ? `<button class="btn ghost" onclick="C.cancelOrder('${o.id}')">Hủy đơn</button>` : ''}<button class="btn soft" onclick="C.reorder('${o.id}')">${icon('refresh', 'i')} Mua lại</button>${s === 'delivered' || o.deliveries.some((d) => d.status === 'delivered') ? `${o.rating ? '' : `<button class="btn ghost" onclick="C.rate('${o.id}')">${icon('star', 'i')} Đánh giá sản phẩm & giao hàng</button>`}${o.returnReq ? '' : `<button class="btn ghost" onclick="App.go('return/${o.id}')">${icon('camera', 'i')} Yêu cầu đổi trả / hoàn tiền</button>`}` : ''}</div>`;
    },
  },
  track: {
    title: 'Theo dõi GPS', back: true, tabs: false, desc: 'c9',
    render: (id, no) => {
      const o = myOrder(id); if (!o) return '<p>Không tìm thấy đơn.</p>';
      return `<div class="map"><svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#e8efe4"/><g stroke="#fff" stroke-width="10" fill="none"><path d="M0 40h320M0 120h320M70 0v180M200 0v180M260 0v180"/></g><path d="M0 150 Q120 90 320 100" stroke="#cfe0f0" stroke-width="16" fill="none"/><path id="route" d="M40 150 L70 120 L200 120 L200 40 L260 40" stroke="var(--pri)" stroke-width="4" fill="none" stroke-dasharray="8 6"/><circle cx="40" cy="150" r="9" fill="#fff" stroke="var(--pri)" stroke-width="3"/><text x="28" y="172" font-size="10">Kho Organica</text><circle cx="260" cy="40" r="9" fill="var(--acc)"/><text x="232" y="24" font-size="10">Nhà bạn</text><g><circle r="11" fill="var(--pri)"/><g transform="translate(-7 -7.5) scale(.6)" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round">${ICON.truck.replaceAll('fill="#fff"', 'fill="var(--pri)"')}</g><animateMotion dur="14s" repeatCount="indefinite" keyPoints="0;0.85" keyTimes="0;1" calcMode="linear"><mpath href="#route"/></animateMotion></g></svg></div>
        <div class="card mt"><div class="row gap"><span class="ico">${icon('user')}</span><div class="grow"><b>Trần Văn Bình</b><div class="small muted">Xe tải lạnh · 51D-123.45 · ★ 4.9</div></div><a class="ic" href="tel:0900000000" aria-label="Gọi tài xế">${icon('phone')}</a></div></div>
        <div class="card"><div class="row between"><span>Đơn ${id} · Đợt ${no}</span><span class="status shipping">Đang giao</span></div><div class="row between mt"><span class="muted small">Dự kiến đến</span><b>khoảng 18 phút</b></div><div class="row between mt"><span class="muted small">Địa chỉ</span><span class="small" style="text-align:right;max-width:60%">${esc(o.address)}</span></div><div class="row between mt"><span class="muted small">Nhiệt độ thùng lạnh</span><b>4°C ✓</b></div></div>`;
    },
  },
  return: {
    title: 'Yêu cầu đổi trả', back: true, tabs: false, desc: 'c9',
    render: (id) => {
      const o = myOrder(id); if (!o) return '<p>Không tìm thấy đơn.</p>';
      return `<p class="small muted">Áp dụng cho hàng tươi bị dập, hỏng hoặc không đúng mô tả, trong vòng 24 giờ sau khi nhận.</p>
        <div class="card"><b>Chọn sản phẩm</b>${DB.returnable(o).map((i) => `<label class="li"><input type="checkbox" class="ret-item" value="${i.sku}">${pimg(P(i.sku), 'xs')}<span class="grow small">${esc(P(i.sku).name)} × ${i.qty}</span></label>`).join('')}</div>
        <div class="field mt"><label>Lý do</label><select id="ret-reason" class="input"><option>Sản phẩm bị dập, hư hỏng</option><option>Không còn tươi</option><option>Giao thiếu hoặc sai sản phẩm</option><option>Khác</option></select></div>
        <div class="field"><label>Mô tả thêm</label><textarea id="ret-desc" class="input" rows="2"></textarea></div>
        <div class="field"><label>Ảnh sản phẩm (bắt buộc)</label><input type="file" accept="image/*" class="input" onchange="C.returnPhoto(this)"><div id="ret-prev" class="mt"></div></div>
        <div class="field"><label>Hoàn tiền về</label><select id="ret-to" class="input"><option value="wallet">Ví / phương thức thanh toán ban đầu</option><option value="bank">Tài khoản ngân hàng</option><option value="points">Điểm thưởng (cộng thêm 10%)</option><option value="voucher">Voucher mua hàng</option></select></div>
        <button class="btn" onclick="C.submitReturn('${id}')">Gửi yêu cầu</button>`;
    },
  },
  loyalty: {
    title: 'Thành viên & ưu đãi', back: true, tab: 'account', desc: 'c10', member: 'tích điểm và dùng voucher',
    render: () => {
      const c = me(); const tiers = DB.data.membership.tiers; const t = DB.tier(c.lifetime); const next = tiers[tiers.indexOf(t) + 1];
      const tab = S().loyTab;
      const color = { Member: '#6b7568', Silver: '#8a9aa6', Gold: '#c99a2e', Diamond: '#3a7bd5' }[t.name];
      return `<div class="banner" style="background:linear-gradient(135deg,${color},#1f2a20);cursor:default;flex-direction:column;align-items:stretch"><div class="row between"><b style="font-size:20px">Hạng ${t.name}</b>${icon('gem', 'i')}</div><div style="font-size:30px;font-weight:800">${c.points.toLocaleString('vi-VN')} điểm</div>${next ? `<div class="small">Còn ${next.min - c.lifetime} điểm tích lũy để lên ${next.name}</div><div class="progress" style="background:rgba(255,255,255,.25)"><i style="width:${((c.lifetime - t.min) / (next.min - t.min)) * 100}%;background:#fff"></i></div>` : '<div class="small">Bạn đang ở hạng cao nhất</div>'}</div>
        <div class="chips mt small">${tiers.map((x) => `<span class="tag ${x.name === t.name ? 'gold' : 'gray'}">${x.name} ${x.min}+</span>`).join('')}</div>
        <div class="chips mt">${[['hist', 'Lịch sử điểm'], ['redeem', 'Đổi điểm'], ['wallet', 'Ví voucher'], ['flash', `${icon('bolt', 'i')} Flash Sale`]].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" onclick="S().loyTab='${k}';App.save();App.refresh()">${l}</button>`).join('')}</div>
        <div class="mt">${tab === 'hist' ? `<div class="card">${[...(c.pointsHist || []), ...(c.id === 'C001' ? S().pointsHist : [])].map((h) => `<div class="li"><div class="grow"><div class="t small">${esc(h.text)}</div><div class="s">${hm(h.t)}</div></div><b style="color:${h.pts > 0 ? 'var(--pri)' : 'var(--red)'}">${h.pts > 0 ? '+' : ''}${h.pts}</b></div>`).join('')}</div>`
          : tab === 'redeem' ? [['voucher', 500, 'Voucher giảm 50.000đ'], ['KH05', 2500, 'Mật ong rừng 500g'], ['KH07', 1800, 'Trà 100g'], ['CS03', 650, 'Xà phòng dầu dừa']].filter(([k]) => k === 'voucher' || (P(k) && !P(k).removed)).map(([k, cost, l]) => `<div class="card row gift">${k === 'voucher' ? `<span class="ico">${icon('ticket')}</span>` : pimg(P(k), 'sm')}<div class="grow"><b>${l}</b><div class="small muted">${cost} điểm${k === 'voucher' ? ' · đơn từ ' + fmt(GIFT_VOUCHER_MIN) : ''}</div></div><button class="btn xs" ${c.points < cost ? 'disabled' : ''} onclick="C.redeem('${k}',${cost},'${l}')">${LANG === 'en' ? 'Redeem' : 'Đổi'}</button></div>`).join('')
          : tab === 'wallet' ? myVouchers().map((v) => `<div class="card row gap"><span class="tag acc">${v.code}</span><div class="grow"><div class="small strong">${esc(v.name)}</div><div class="small muted">HSD ${dmy(v.expires)}${(new Date(v.expires) - Date.now()) / 864e5 < 3 ? ' · <span style="color:var(--red)">sắp hết hạn</span>' : ''}</div></div><button class="btn xs soft" onclick="S().voucher='${v.code}';App.save();App.toast('Đã chọn voucher, dùng khi thanh toán')">Dùng</button></div>`).join('')
          : `<div class="note-box row between"><span>${icon('bolt', 'i')} Flash Sale ${DB.data.flash.start}–${DB.data.flash.end}</span><b class="countdown" data-end="${new Date().setHours(...DB.data.flash.end.split(':').map(Number), 0, 0)}">--:--</b></div><p class="small muted">Hàng tươi giảm giá trong ngày, giúp Organica hạn chế hàng tồn dễ hỏng.</p><div class="pgrid">${DB.data.flash.items.map((f) => pcard(P(f.sku))).join('')}</div>`}</div>`;
    },
  },
  notifications: {
    title: 'Thông báo', back: true, tab: 'home', desc: 'c11',
    actions: () => `<button class="ic" onclick="App.go('notif-settings')" aria-label="Cài đặt thông báo">${icon('gear')}</button>`,
    render: () => {
      if (!Notif.on('all')) return `<div class="center mt"><p class="muted">Bạn đang tắt thông báo của ứng dụng.</p><button class="btn mt" onclick="App.go('notif-settings')">Mở cài đặt thông báo</button></div>`;
      return Notif.shown().map(([, e, t, b, time]) => `<div class="card row gap" style="align-items:flex-start"><span class="ico sm">${icon(e)}</span><div class="grow"><b class="small">${esc(t)}</b><div class="small muted">${esc(b)}</div><div class="small muted" style="font-size:11px">${esc(time)}</div></div></div>`).join('') || '<p class="muted center mt">Chưa có thông báo nào.</p>';
    },
    after: () => Notif.seen(),
  },
  'notif-settings': {
    title: 'Cài đặt thông báo', back: true, tab: 'account', desc: 'c11',
    render: () => {
      const off = !Notif.on('all');
      const row = ([k, l, s]) => `<div class="li"><div class="grow"><div class="t">${l}</div>${s ? `<div class="s">${s}</div>` : ''}</div><label class="switch"><input type="checkbox" role="switch" aria-label="${l}" ${S().notifPrefs[k] !== false ? 'checked' : ''} ${off && k !== 'all' ? 'disabled' : ''} onchange="Notif.set('${k}',this.checked)"><span></span></label></div>`;
      const group = (title, rows) => `<div class="sec-title"><h3>${title}</h3></div><div class="card menu-list ${off ? 'dim' : ''}">${rows.map(row).join('')}</div>`;
      return `<div class="card menu-list">${row(['all', 'Hiển thị thông báo', 'Bật hoặc tắt toàn bộ thông báo từ Organica'])}</div>${group('Quyền thông báo', Notif.WAYS)}${group('Mục thông báo', Notif.KINDS)}`;
    },
  },
  blog: {
    title: (id) => blogOf(id).title, back: true, tab: 'home', desc: 'blog',
    actions: (id) => blogOf(id).link(),
    render: (id) => {
      const b = blogOf(id);
      return b.status() || `${b.posts.map((p) => `<a class="card row gap post" href="#post/${b.id}/${p.slug}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<div class="grow"><b>${esc(p.title)}</b><div class="small muted">${p.date}</div></div></a>`).join('')}
      <a class="btn ghost mt" href="${b.URL}" target="_blank" rel="noopener">Xem thêm trên organica.vn ↗</a>`;
    },
    after: (id) => blogOf(id).load(),
  },
  post: {
    title: (id) => blogOf(id).title, back: true, tab: 'home', desc: 'blog', cls: 'flush',
    actions: (id, slug) => blogOf(id).link(slug),
    render: (id, slug) => {
      const b = blogOf(id), p = b.posts?.find((x) => x.slug === slug);
      return b.status() || (p ? `<iframe class="web" title="${esc(p.title)}" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc(b.page(p))}"></iframe>` : `<div class="lock-note"><span class="ico big">${icon('news')}</span><p>Không tìm thấy bài viết này.</p><button class="btn" onclick="App.go('blog/${b.id}')">${b.title}</button></div>`);
    },
    after: (id) => blogOf(id).load(),
  },
  account: {
    title: 'Tài khoản', tab: 'account', desc: 'c12',
    render: () => {
      const c = me();
      const item = (e, t, r, s = '') => `<div class="li tap" onclick="${r.includes('(') ? r : `App.go('${r}')`}"><span class="ico sm">${icon(e)}</span><div class="grow"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div><span class="chev">›</span></div>`;
      return `${c ? `<div class="card row gap"><span class="logo-mark" style="width:52px;height:52px;border-radius:50%">${esc(c.name.split(' ').pop()[0])}</span><div class="grow"><b style="font-size:16px">${esc(c.name)}</b><div class="small muted">${esc(c.phone)}</div><span class="tag gold">${DB.tier(c.lifetime).name} · ${c.points} điểm</span></div></div>` : `<div class="card"><b>Bạn đang xem với tư cách khách</b><p class="small muted">Đăng nhập để mua hàng, lưu thực đơn và tích điểm.</p><button class="btn" onclick="App.go('login')">Đăng nhập / Đăng ký</button></div>`}
        <div class="card mt menu-list">${item('users', 'Hồ sơ gia đình', 'onboarding', `${S().profile.people} người · ${DIET[S().profile.diet]}`)}${item('fridge', 'Tủ lạnh của tôi', 'fridge', S().pantry.length + ' nguyên liệu')}${item('box', 'Đơn hàng', 'orders')}${item('gem', 'Thành viên & voucher', 'loyalty')}${item('bell', 'Thông báo', 'notifications')}</div>
        <div class="card menu-list">${item('pin', 'Địa chỉ giao hàng', 'addresses', S().addresses.length + ' địa chỉ')}${item('heart', 'Yêu thích', 'favorites')}${item('news', 'Organica News', 'blog')}${item('store', 'Cửa hàng Organica', 'stores')}${item('chat', 'Hỗ trợ & chatbot', 'support')}${item('gear', 'Cài đặt', 'settings')}</div>
        ${c || S().guest ? `<button class="btn ghost mt" onclick="C.logout()">Đăng xuất</button>` : ''}`;
    },
  },
  addresses: {
    title: 'Địa chỉ giao hàng', back: true, tab: 'account', desc: 'c12',
    render: () => `${S().addresses.map((a, i) => `<div class="card"><div class="row between"><b>${esc(a.label)}</b>${i === 0 ? '<span class="tag">Mặc định</span>' : `<a class="link" onclick="C.defaultAddress(${i})">Đặt mặc định</a>`}</div><div class="small muted">${esc(a.text)}</div></div>`).join('')}<button class="btn soft mt" onclick="C.addrModal()">+ Thêm địa chỉ</button>`,
  },
  favorites: {
    title: 'Yêu thích', back: true, tab: 'account', desc: 'c12',
    render: () => `<div class="sec-title"><h3>Công thức</h3></div>${S().favRecipes.map((id) => rcard(DB.recipe(id))).join('') || '<p class="small muted">Chưa có. Bấm nút trái tim trong trang công thức.</p>'}<div class="sec-title"><h3>Sản phẩm</h3></div><div class="pgrid">${S().favProducts.map((s) => pcard(P(s))).join('')}</div>${S().favProducts.length ? '' : '<p class="small muted">Chưa có.</p>'}`,
  },
  stores: {
    title: 'Cửa hàng Organica', back: true, tab: 'account', desc: 'c12',
    render: () => ['TP HCM', 'Hà Nội', 'Hạ Long'].map((city) => `<div class="sec-title"><h3>${city}</h3></div>${DB.data.stores.filter((s) => s.city === city).map((s) => `<div class="card"><b>${esc(s.name)}</b><div class="small muted">${icon('pin', 'i')} ${esc(s.addr)}</div><div class="small muted">${icon('clock', 'i')} ${s.hours}</div><div class="row gap mt"><a class="btn xs soft" href="tel:${s.phone.replace(/\s/g, '')}">${icon('phone', 'i')} ${s.phone}</a></div></div>`).join('')}`).join(''),
  },
  support: {
    title: 'Hỗ trợ', back: true, tab: 'account', desc: 'c12',
    render: () => `<div class="row gap"><a class="btn sm soft grow nowrap" style="padding-inline:10px" href="tel:19006868">${icon('phone', 'i')} Hotline 1900 6868</a><button class="btn sm soft grow" onclick="App.toast('Đang mở Zalo OA Organica...')">${icon('chat', 'i')} Zalo OA</button></div>
      <div class="card mt"><b>${icon('chat', 'i')} Chatbot sản phẩm & dinh dưỡng</b><div class="chat mt">${S().bot.map((m) => `<div class="bubble ${m.role}">${m.html}</div>`).join('') || '<div class="bubble ai">Xin chào! Hỏi mình về giá, xuất xứ sản phẩm, dinh dưỡng hoặc chính sách đổi trả nhé.</div>'}</div>
      <div class="chips mt wrap">${['Giá bí đỏ', 'Rau bị dập khi nhận thì làm sao?', 'USDA Organic là gì?'].map((q) => `<button class="chip" onclick="C.botAsk(I18N.vi(this.textContent))">${q}</button>`).join('')}</div>
      <div class="search mt"><input id="bot-in" placeholder="Nhập câu hỏi..." onkeydown="if(event.key==='Enter')C.botAsk()"><button class="btn xs" onclick="C.botAsk()">Gửi</button></div></div>
      <div class="sec-title"><h3>Câu hỏi thường gặp</h3></div>${DB.data.faq.map((f) => `<details class="card"><summary class="strong small">${esc(f.q)}</summary><p class="small muted">${esc(f.a)}</p></details>`).join('')}`,
  },
  settings: {
    title: 'Cài đặt', back: true, tab: 'account', desc: 'c12',
    render: () => `<div class="card menu-list"><div class="li tap" onclick="C.passModal()"><span class="ico sm">${icon('key')}</span><span class="grow t">Đổi mật khẩu</span><span class="chev">›</span></div>
      <div class="li"><span class="ico sm">${icon('face')}</span><span class="grow t">Đăng nhập bằng Face ID / Touch ID</span><label class="switch"><input type="checkbox" ${S().bio ? 'checked' : ''} onchange="S().bio=this.checked;App.save()"><span></span></label></div>
      <div class="li tap" onclick="App.go('notif-settings')"><span class="ico sm">${icon('bell')}</span><span class="grow t">Cài đặt thông báo</span><span class="chev">›</span></div>
      <div class="li"><span class="ico sm">${icon('globe')}</span><span class="grow t">Ngôn ngữ</span>${I18N.switcher()}</div></div>
      <div class="card"><div class="li tap" onclick="C.deleteAccount()"><span class="ico sm" style="background:#fbe4e1;color:var(--red)">${icon('trash')}</span><span class="grow t" style="color:var(--red)">Xóa tài khoản</span></div></div>
      <p class="small muted center mt">Organica v1.0 · Think Organic, Buy Organica</p>`,
  },
};

const TABS = {
  vi: ['Trang chủ', 'Thực đơn', 'Tìm kiếm', 'Giỏ hàng', 'Tài khoản'],
  en: ['Home', 'Meal plan', 'Search', 'Cart', 'Account'],
};
const OPEN = ['welcome', 'login', 'register', 'otp', 'forgot', 'newpass'];

App.init({
  key: 'organica_customer',
  roleLabel: 'Khách hàng',
  flowSource: 'Bảng 6',
  home: 'home',
  start: () => (S().user || S().guest ? 'home' : 'welcome'),
  guard: (name) => (!S().user && !S().guest && !OPEN.includes(name) ? 'welcome' : null),
  isMember: () => !!S().user,
  // Bản cũ dùng chung dữ liệu cho mọi tài khoản: nếu không ai đang đăng nhập thì dữ liệu còn lại là của người trước, không đưa cho người sau.
  onLoad: (saved) => { if (saved.saved || !('user' in saved) || S().user) return; Object.values(S().cart).forEach((it) => DB.refundGifts(it.gifts, GIFT_BACK)); DB.save(); Object.assign(S(), structuredClone(blankUser(null))); App.save(); },
  beforeSync: () => Notif.list().map(Notif.id),
  onSync: (old) => { Notif.check(old); const el = $('#mc-level'); if (el && me()) el.innerHTML = levelTags(me()); },
  lockHtml: (what) => memberOnly(what === true ? 'sử dụng chức năng này' : what),
  screens,
  desc: DESC,
  flow: FLOW,
  get tabs() {
    const l = TABS[S().lang] || TABS.vi;
    return [
      { tab: 'home', route: 'home', icon: 'home', label: l[0] },
      { tab: 'menu', route: 'planner', icon: 'chef', label: l[1] },
      { tab: 'search', route: 'search', icon: 'search', label: l[2] },
      { tab: 'cart', route: 'cart', icon: 'cart', label: l[3], badge: cartCount },
      { tab: 'account', route: 'account', icon: 'user', label: l[4] },
    ];
  },
  defaults: {
    user: null, guest: false, lastUser: null, saved: {}, pending: null, resetPhone: '',
    profile: { people: 4, members: [{ role: 'Bố', age: 38 }, { role: 'Mẹ', age: 35 }, { role: 'Con', age: 7 }, { role: 'Con', age: 2 }], diet: 'eatclean', allergies: ['tôm'], avoid: '', budget: 1800000, done: false },
    cart: {}, pantry: ['TH04', 'RAU03', 'RAU12', 'RAU11', 'KH09'], plan: null, chat: [], bot: [],
    favRecipes: ['R03', 'R18'], favProducts: ['RAU05'],
    pointsHist: [{ t: new Date(Date.now() - 3 * 864e5).toISOString(), text: 'Đơn OG10288', pts: 112 }, { t: new Date(Date.now() - 9 * 864e5).toISOString(), text: 'Đơn OG10231', pts: 61 }, { t: new Date(Date.now() - 20 * 864e5).toISOString(), text: 'Đổi voucher 50.000đ', pts: -500 }],
    notifPrefs: {}, notifSeen: [], delivery: { k: 1, list: [{ date: addDays(todayIso(), 1), slot: '08:00–10:00' }] },
    addresses: [{ label: 'Nhà', text: '25 Nguyễn Văn Hưởng, Thảo Điền, TP Thủ Đức, TP HCM' }, { label: 'Công ty', text: 'Tầng 12B, Cienco4, 180 Nguyễn Thị Minh Khai, Quận 3' }],
    voucher: '', usePoints: false, vat: null, note: '', payMethod: 'momo', q: '', filters: {}, rf: {}, orderTab: 'active', loyTab: 'hist', lang: 'vi', bio: true,
  },
});
