// Kiểm tra dị ứng, mật ong cho bé, voucher hết hạn và đơn COD giá trị cao: chạy `node tests/check-safety.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el() });
const store = {};
const ctx = { structuredClone, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, document: el(), location: { hash: '', replace() {} }, history: {}, addEventListener() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, LOCALE: 'vi-VN', LANG: 'vi' };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(['data.js', 'core.js', 'kb.js', 'customer.js'].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n') + '\n;Object.assign(globalThis, { App, DB, AI, C, myVouchers });', ctx);
const { App, DB, AI, C, myVouchers } = ctx;
App.go = App.refresh = App.toast = () => {};
const st = App.state; st.user = 'C001'; const pf = st.profile;
const menu = (allergies, avoid = '') => { pf.allergies = allergies; pf.avoid = avoid; const o = AI.parse(''); return DB.data.recipes.filter((r) => AI.allowed(r, o)).map((r) => r.id); };
const out = (l, ids, why) => ids.forEach((id) => assert(!l.includes(id), `${why}: còn món ${id}`));

// Dị ứng tính cả nguyên liệu và các bước nấu, không chỉ phần nhân viên khai báo
out(menu(['cá']), ['R10', 'R16', 'R21', 'R36', 'R37', 'R13'], 'dị ứng cá (nước mắm)');
out(menu(['đậu nành']), ['R17', 'R25', 'R22', 'R14'], 'dị ứng đậu nành (nước tương)');
out(menu(['gluten']), ['R17', 'R27', 'R30', 'R35', 'R28'], 'dị ứng gluten (nước tương)');
out(menu(['hạt']), ['R06', 'R08', 'R09', 'R34'], 'dị ứng hạt (sữa hạnh nhân)');
assert(menu(['cá']).includes('R02'), 'cà chua không phải cá');

// "Cần tránh" trong hồ sơ
const all = menu([]).length;
out(menu([], 'hành sống, rau mùi'), ['R05', 'R09', 'R10', 'R31'], 'tránh hành, rau mùi');
out(menu([], 'cá'), ['R13', 'R24', 'R38', 'R10'], 'tránh cá');
out(menu([], 'thịt gà'), ['R05', 'R12', 'R18', 'R26'], 'tránh thịt gà'); assert(menu([], 'thịt gà').includes('R02'), 'tránh thịt gà vẫn ăn được trứng');
out(menu([], 'đậu phộng'), ['R34', 'R08'], 'tránh đậu phộng');
out(menu([], 'sua'), ['R06', 'R08'], 'gõ không dấu');
assert.equal(menu([], 'thịt dê').length, all);
pf.avoid = ''; assert.equal(AI.parse('').understood.length, 0);

// Mật ong và bé dưới 1 tuổi
const ask = (q) => { st.aiCtx = null; st.plan = null; return AI.reply(q); }; const warn = /Không cho bé dưới 1 tuổi dùng mật ong/;
['bé 6 tháng ăn mật ong được không', 'be 8 thang an yen mach mat ong duoc khong', 'trẻ sơ sinh uống mật ong', 'mẹ đang mang thai, con 9 tháng ăn mật ong được không'].forEach((q) => assert.match(ask(q), warn, q));
['bầu 6 tháng ăn mật ong được không', 'bé 2 tuổi ăn mật ong được không', 'giá mật ong'].forEach((q) => assert.doesNotMatch(ask(q), warn, q));
ask('bé nhà mình 7 tháng ăn gì'); assert.match(AI.reply('mật ong được không'), warn);
ask('lên thực đơn 7 ngày cho bé 6 tháng'); assert(!st.plan.items.some((i) => ['R01', 'R30'].includes(i.rid)));
const ages = pf.members; pf.members = [{ role: 'Mẹ', age: 30 }, { role: 'Con', age: 0 }]; out(menu([]), ['R01', 'R30'], 'nhà có bé dưới 1 tuổi'); pf.members = ages;

// Voucher hết hạn không giảm giá, voucher không có hạn vẫn dùng được
DB.data.vouchers.push({ code: 'CU', name: 'x', type: 'amount', value: 30000, max: 30000, min: 0, rule: 'all', active: true, expires: '2020-01-01' }, { code: 'MAI', name: 'x', type: 'amount', value: 30000, max: 30000, min: 0, rule: 'all', active: true, expires: '' });
st.cart = { KH05: { single: 9, menu: 0, firstDay: 0 } };
st.voucher = 'CU'; let d = C.draft(); assert.deepEqual([d.discount, !!d.vErr, myVouchers().some((v) => v.code === 'CU')], [0, true, false]);
st.voucher = 'MAI'; d = C.draft(); assert.deepEqual([d.discount, d.vErr], [30000, '']);

// COD từ 2 triệu qua OTP vẫn là chờ thu tiền; đơn cũ bị ghi sai được sửa khi mở app
st.voucher = ''; C.pay = { method: 'cod', step: 'otp', tries: 0, code: 'TCOD' }; C.payOtp('123456');
let o = DB.order('TCOD'); assert.equal(o.pay.status, 'cod_pending');
o.pay.status = 'paid'; DB.save(); DB.load(); assert.equal(DB.order('TCOD').pay.status, 'cod_pending');
o = DB.order('TCOD'); o.pay.status = 'paid'; o.deliveries.forEach((x) => (x.status = 'delivered')); DB.save(); DB.load(); assert.equal(DB.order('TCOD').pay.status, 'paid');
console.log('OK: dị ứng, mật ong, voucher hết hạn, COD');
