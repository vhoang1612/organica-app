// Kiểm tra chia sản phẩm và tiền theo đợt giao: chạy `node tests/check-deliveries.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(__dirname + '/../js/staff.js', 'utf8');
const lines = vm.runInNewContext(src.slice(src.indexOf('function skusOf('), src.indexOf('const pendingCount')) + ';deliveryLines', {
  PR: (s) => ({ perish: s.startsWith('RAU') }), DB: { lineTotal: (i) => (i.qty - (i.free || 0)) * i.price },
});
const view = (o) => JSON.stringify(lines(o).map((ls) => ls.map((l) => [l.sku, l.qty, l.free, l.total])));
// Một món chia hai đợt, có 1 quà đổi điểm: quà chỉ được trừ một lần
assert.equal(view({ items: [{ sku: 'RAU1', qty: 3, free: 1, price: 10 }, { sku: 'KH1', qty: 1, price: 5 }],
  deliveries: [{ no: 1, skus: ['RAU1', 'KH1'], qty: { RAU1: 1, KH1: 1 } }, { no: 2, skus: ['RAU1'], qty: { RAU1: 2 } }] }),
'[[["RAU1",1,1,0],["KH1",1,0,5]],[["RAU1",2,0,20]]]');
// Đơn mẫu không lưu sản phẩm theo đợt
assert.equal(view({ items: [{ sku: 'RAU1', qty: 2, price: 10 }, { sku: 'RAU2', qty: 1, price: 7 }, { sku: 'KH1', qty: 1, price: 5 }], deliveries: [{ no: 1 }, { no: 2 }] }),
  '[[["KH1",1,0,5],["RAU1",2,0,20]],[["RAU2",1,0,7]]]');
console.log('OK: sản phẩm theo đợt giao');
