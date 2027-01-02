// Kiểm tra hoàn tiền, xóa sản phẩm, sửa tồn kho và lọc dị ứng giữa nhân viên và khách: chạy `node tests/check-refunds.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const fields = {}; // ô nhập trên trang, theo id
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el() });
const load = (file, names) => {
  const doc = new Proxy({}, { get: (t, k) => (k === 'querySelector' ? (s) => fields[s] || el() : el()) });
  const ctx = { structuredClone, localStorage: { getItem: () => null, setItem() {} }, document: doc, location: { hash: '', replace() {} }, history: {}, addEventListener() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, LOCALE: 'vi-VN', LANG: 'vi' };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(['data.js', 'core.js', 'kb.js', file].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n') + `\n;Object.assign(globalThis, { App, DB, ${names} });`, ctx);
  ctx.App.confirm = (t, f) => f(); ctx.App.toast = ctx.App.refresh = ctx.App.go = ctx.App.close = ctx.App.modal = () => {};
  return ctx;
};
const { App, DB, A, dropDelivery } = load('staff.js', 'A, dropDelivery');
App.state.role = 'super';
const me = DB.customer('C001');
const order = (pay, status) => { const o = { id: 'T' + DB.data.orders.length, customer: 'C001', items: [{ sku: 'RAU05', qty: 2, price: 50000 }, { sku: 'KH09', qty: 1, price: 100000 }], subtotal: 200000, ship: 20000, discount: 0, total: 220000, earn: 22, pointsUsed: 0,
  pay: { method: pay === 'paid' ? 'momo' : 'cod', status: pay, gatewayAmount: 220000 }, returnReq: null, cancelled: false, log: [], recipes: [],
  deliveries: [{ no: 1, date: '2027-01-02', slot: '', status, cancelled: false, skus: ['RAU05', 'KH09'], qty: { RAU05: 1, KH09: 1 } }, { no: 2, date: '2027-01-05', slot: '', status: 'pending', cancelled: false, skus: ['RAU05'], qty: { RAU05: 1 } }] };
DB.data.orders.unshift(o); me.points = 1000; return o; };
const due = (o) => JSON.stringify(DB.dueRefunds(o).map((r) => [r.key, r.amount]));
const pay = (o, key, to) => { fields['#rf-to'] = { value: to }; A.doRefund(o.id, key); };

// Hủy đợt của đơn đã trả tiền: kế toán có khoản phải hoàn, hoàn một lần; đơn COD chưa thu thì không
let o = order('paid', 'pending'); dropDelivery(o, 2);
assert.equal(due(o), '[["d2",50000]]'); pay(o, 'd2', 'wallet'); pay(o, 'd2', 'wallet');
assert.deepEqual([due(o), o.refunds.length, o.total, o.pay.status], ['[]', 1, 170000, 'paid']);
A.cancelOrder(o.id); assert.deepEqual([due(o), DB.payStatus(o)], ['[["order",170000]]', 'refund_due']);
pay(o, 'order', 'bank'); assert.deepEqual([due(o), DB.payStatus(o)], ['[]', 'refunded']);
o = order('cod_pending', 'pending'); dropDelivery(o, 2); assert.equal(due(o), '[]');

// COD mới giao đợt 1, trả một món: chỉ hoàn phần đã nhận, thu lại điểm phần đó, voucher hoàn tiền thuộc về khách
o = order('cod_pending', 'delivered'); o.returnReq = { items: ['RAU05'], reason: '', status: 'approved', refundTo: 'voucher' };
assert.equal(due(o), '[["return",50000]]'); pay(o, 'return', 'voucher');
const v = DB.data.vouchers.at(-1);
assert.deepEqual([v.value, v.max, v.owner, v.active, o.total, o.pay.status, me.points, o.returnReq.status], [50000, 50000, 'C001', true, 170000, 'cod_pending', 995, 'refunded']);
// Trả hết hàng: hoàn trọn đơn, thu lại toàn bộ điểm; chọn điểm thì cộng thêm 10%
o = order('paid', 'delivered'); o.deliveries[1].status = 'delivered'; o.returnReq = { items: ['RAU05', 'KH09'], reason: '', status: 'approved', refundTo: 'points' };
pay(o, 'return', 'points'); assert.deepEqual([o.pay.status, o.returnReq.refunded, me.points], ['refunded', 220000, 1000 + 2420 - 22]);

// Khách mua trong lúc nhân viên mở trang sửa: chỉ cộng phần nhân viên đổi
const p = DB.product('RAU05'); const form = (from, to) => { Object.assign(fields, { '#pe-name': { value: 'Bí' }, '#pe-price': { value: '1000' }, '#pe-pack': { value: '1' }, '#pe-alt': { value: '' }, '#pe-stock': { value: to, defaultValue: from } }); p.stock = 85; A.saveProduct('RAU05'); return p.stock; };
assert.deepEqual([form('90', '90'), form('90', '100'), form('90', '0')], [85, 95, 0]);

// Xóa sản phẩm: đơn cũ vẫn tra được tên, không còn bán, không cộng lại kho
DB.data.flash.items.push({ sku: 'RAU05', pct: 10 }); A.deleteProduct('RAU05');
const gone = DB.product('RAU05'); assert.deepEqual([gone.name, gone.stock, DB.data.products.some((x) => x.sku === 'RAU05'), DB.data.flash.items.some((i) => i.sku === 'RAU05')], ['Bí', 0, false, false]);
A.cancelOrder(order('paid', 'pending').id); assert.equal(gone.stock, 0);

const { AI } = load('customer.js', 'AI');
const ok = (a) => AI.allowed({ allergens: [a], protein: 'tom', ing: [], diets: [], steps: [] }, { avoidA: ['tôm', 'cá'], avoidP: [] });
assert.deepEqual(['Tôm', 'tôm sú', 'TÔM'.normalize('NFD'), 'cà chua', 'trứng'].map(ok), [false, false, false, true, true]);
console.log('OK: hoàn tiền, xóa sản phẩm, tồn kho, dị ứng');
