// Kiểm tra chia sản phẩm và tiền theo đợt giao: chạy `node tests/check-deliveries.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const read = (f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8');
const core = read('core.js'); const staff = read('staff.js');
const src = core.slice(core.indexOf('const DB = {'), core.indexOf('const ICON = {')) + staff.slice(staff.indexOf('function dropDelivery('), staff.indexOf('const pendingCount'));
const [DB, lines, drop] = vm.runInNewContext(src + ';[DB, deliveryLines, dropDelivery]', {});
const pts = [];
DB.addPoints = (c, n) => pts.push(n); DB.undoPoints = () => pts.push('undo');
DB.data = { membership: { perAmount: 10 }, customers: [], products: [{ sku: 'RAU1', perish: true, stock: 10 }, { sku: 'RAU2', perish: true, stock: 10 }, { sku: 'KH1', stock: 10 }] };
const view = (o) => JSON.stringify(lines(o).map((ls) => ls.map((l) => [l.sku, l.qty, l.free, l.total])));
// Một món chia hai đợt, có 1 quà đổi điểm: quà chỉ được trừ một lần
assert.equal(view({ items: [{ sku: 'RAU1', qty: 3, free: 1, price: 10 }, { sku: 'KH1', qty: 1, price: 5 }],
  deliveries: [{ no: 1, skus: ['RAU1', 'KH1'], qty: { RAU1: 1, KH1: 1 } }, { no: 2, skus: ['RAU1'], qty: { RAU1: 2 } }] }),
'[[["RAU1",1,1,0],["KH1",1,0,5]],[["RAU1",2,0,20]]]');
// Đơn mẫu không lưu sản phẩm theo đợt
assert.equal(view({ items: [{ sku: 'RAU1', qty: 2, price: 10 }, { sku: 'RAU2', qty: 1, price: 7 }, { sku: 'KH1', qty: 1, price: 5 }], deliveries: [{ no: 1 }, { no: 2 }] }),
  '[[["KH1",1,0,5],["RAU1",2,0,20]],[["RAU2",1,0,7]]]');
// Hủy một đợt chỉ trừ tiền hàng đợt đó; hủy nốt đợt cuối thì hủy cả đơn và giữ số tiền còn lại để hoàn
const o = { id: 'OG1', customer: 'C1', items: [{ sku: 'RAU1', qty: 3, price: 100 }], total: 330, earn: 33, pay: { gatewayAmount: 320 },
  deliveries: [{ no: 1, skus: ['RAU1'], qty: { RAU1: 2 } }, { no: 2, skus: ['RAU1'], qty: { RAU1: 1 } }] };
assert.equal(drop(o, '2'), 100); assert.equal(DB.product('RAU1').stock, 11);
assert.deepEqual([o.total, o.pay.gatewayAmount, o.earn, !!o.cancelled], [230, 220, 23, false]);
assert.equal(drop(o, 1), 0); DB.restock(o); assert.equal(DB.product('RAU1').stock, 13); // đủ 3, không cộng hai lần
assert.deepEqual([o.total, o.cancelled, ...pts], [230, true, -10, 'undo']);
// Giảm giá lớn hơn phần còn lại: tổng không xuống dưới 0
const big = { id: 'OG2', items: [{ sku: 'RAU1', qty: 2, price: 100 }], total: 50, pay: { gatewayAmount: 50 }, deliveries: [{ no: 1, skus: ['RAU1'], qty: { RAU1: 1 } }, { no: 2, skus: ['RAU1'], qty: { RAU1: 1 } }] };
assert.equal(drop(big, 2), 50); assert.equal(big.total, 0);
console.log('OK: sản phẩm theo đợt giao');
