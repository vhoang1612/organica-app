// Kiểm tra chia sản phẩm và tiền theo đợt giao: chạy `node tests/check-deliveries.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(__dirname + '/../js/staff.js', 'utf8');
const pts = [];
const [lines, drop] = vm.runInNewContext(src.slice(src.indexOf('function skusOf('), src.indexOf('const pendingCount')) + ';[deliveryLines, dropDelivery]', {
  PR: (s) => ({ perish: s.startsWith('RAU') }), DB: { lineTotal: (i) => (i.qty - (i.free || 0)) * i.price, data: { membership: { perAmount: 10 } }, customer: (c) => c, addPoints: (c, n) => pts.push(n), undoPoints: () => pts.push('undo') },
});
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
assert.equal(drop(o, '2'), 100);
assert.deepEqual([o.total, o.pay.gatewayAmount, o.earn, !!o.cancelled], [230, 220, 23, false]);
assert.equal(drop(o, 1), 0);
assert.deepEqual([o.total, o.cancelled, ...pts], [230, true, -10, 'undo']);
// Giảm giá lớn hơn phần còn lại: tổng không xuống dưới 0
const big = { id: 'OG2', items: [{ sku: 'RAU1', qty: 2, price: 100 }], total: 50, pay: { gatewayAmount: 50 }, deliveries: [{ no: 1, skus: ['RAU1'], qty: { RAU1: 1 } }, { no: 2, skus: ['RAU1'], qty: { RAU1: 1 } }] };
assert.equal(drop(big, 2), 50); assert.equal(big.total, 0);
console.log('OK: sản phẩm theo đợt giao');
