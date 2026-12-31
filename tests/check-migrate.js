// Kiểm tra trình duyệt đang giữ dữ liệu bản 6 nhận thêm đơn mẫu đang giao mà không mất gì: chạy `node tests/check-migrate.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const store = {};
const ctx = { structuredClone, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, document: { addEventListener() {} }, addEventListener() {}, LOCALE: 'vi-VN', LANG: 'vi' };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(['data.js', 'core.js'].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n') + '\n;Object.assign(globalThis, { DB });', ctx);
const { DB, SEED } = ctx;
const old = (change) => { const d = structuredClone(SEED); d.version = 6; d.orders = d.orders.filter((o) => o.id !== 'OG10298'); change(d); store.organica_db = JSON.stringify(d); return DB.load(); };

const d = old((x) => { x.customers[0].points = 77; x.orders[0].note = 'giữ lại'; });
assert.equal(d.orders.length, SEED.orders.length);
assert.equal(d.orders[0].customer, 'C001'); assert.equal(DB.orderStatus(d.orders[0]), 'shipping');
assert.equal(d.customers[0].points, 77); assert.equal(d.orders[1].note, 'giữ lại');
DB.save(); assert.equal(DB.load().orders.length, SEED.orders.length); // mở lại không thêm lần nữa
assert(!old((x) => { x.products = x.products.filter((p) => p.sku !== 'TR01'); }).orders.some((o) => o.id === 'OG10298'));
console.log('OK: nâng cấp dữ liệu đã lưu');
