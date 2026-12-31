// Kiểm tra món đổi điểm (0đ) và voucher đổi điểm: chạy `node tests/check-gifts.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el() });
const ctx = { console, structuredClone, localStorage: { getItem: () => null, setItem() {} }, document: el(), location: { hash: '', replace() {} }, history: {}, addEventListener() {}, setTimeout: (f) => f(), setInterval() {}, LOCALE: 'vi-VN', LANG: 'vi' };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(['data.js', 'core.js', 'kb.js', 'customer.js'].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n') + '\n;Object.assign(globalThis, { App, DB, C });', ctx);
const { App, DB, C } = ctx;
App.confirm = (t, f) => f(); App.toast = App.refresh = App.go = App.close = () => {};
const st = App.state; st.user = 'C001'; st.cart = {};
const me = DB.customer('C001'); me.points = 10000; const life = me.lifetime;
const p = DB.product('KH05'); const stock = p.stock;
const order = () => { C.pay = { method: 'momo', step: 'start', code: 'T' + DB.data.orders.length }; C.placeOrder('paid'); return DB.data.orders[0]; };

// Chỉ đúng số lượng vừa đổi là 0đ, mua thêm tính giá thường
C.redeem('KH05', 2500, 'Mật ong');
assert.deepEqual([me.points, C.draft().subtotal, C.draft().items[0].qty], [7500, 0, 1]);
C.qty('KH05', 1);
assert.equal(C.draft().subtotal, C.draft().items[0].price);
// Bớt: món trả tiền đi trước, bỏ nốt món quà thì trả điểm, không cộng vào hạng
C.qty('KH05', -1); assert.deepEqual([me.points, C.draft().subtotal], [7500, 0]);
C.qty('KH05', -1); assert.deepEqual([me.points, me.lifetime, Object.keys(st.cart).length], [10000, life, 0]);
// Hết hàng: không trừ điểm; kho giảm khi quà đang trong giỏ: trả điểm
p.stock = 0; C.redeem('KH05', 2500, 'Mật ong'); assert.equal(me.points, 10000);
p.stock = stock; C.redeem('KH05', 2500, 'Mật ong'); C.add('KH05', 2, true); p.stock = 1; C.capAll();
assert.deepEqual([me.points, st.cart.KH05.single, C.draft().subtotal], [7500, 1, 0]);
p.stock = 0; C.capAll(); assert.equal(me.points, 10000); p.stock = stock;
// Quà vẫn tính phí giao và trừ kho; hủy đơn thì trả điểm và kho, chỉ một lần
C.redeem('KH05', 2500, 'Mật ong');
const o = order(); assert.deepEqual([o.total, o.ship, p.stock], [DB.data.settings.baseShip, DB.data.settings.baseShip, stock - 1]);
C.cancelOrder(o.id); DB.undoPoints(o);
assert.deepEqual([me.points, me.lifetime, p.stock], [10000, life, stock]);

// Voucher đổi điểm: giảm 50.000đ, chỉ cho tiền hàng từ 1.000.000đ, món quà không tính vào mức này
C.redeem('voucher', 500, 'Voucher giảm 50.000đ');
const v = DB.data.vouchers.at(-1); st.voucher = v.code; assert.equal(v.min, 1000000);
const price = p.price; p.price = 999999; p.stock = 5; C.add('KH05', 1, true);
C.redeem('KH05', 2500, 'Mật ong');
assert.equal(C.draft().discount, 0); assert.match(C.draft().vErr, /1\.000\.000đ/);
p.price = 1000000; assert.deepEqual([C.draft().discount, C.draft().vErr], [50000, '']);
// Voucher đổi điểm: đơn chưa đủ mức thì không mất voucher; dùng một lần; người khác không thấy; hủy đơn thì dùng lại được
const has = () => { st.voucher = v.code; return C.draft().voucher?.code === v.code; };
p.price = 1000; assert.equal(order().voucher, ''); assert(has());
p.price = 1000000; p.stock = 5; C.add('KH05', 1, true); const o2 = order();
assert.deepEqual([o2.voucher, o2.discount, has()], [v.code, 50000, false]);
C.cancelOrder(o2.id); assert(has());
st.user = 'C002'; assert(!has()); st.voucher = 'FREESHIP'; assert.equal(C.draft().voucher.code, 'FREESHIP');
p.price = price;
console.log('OK: món đổi điểm và voucher');
