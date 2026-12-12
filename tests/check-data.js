// Kiểm tra nhanh dữ liệu: chạy `node tests/check-data.js`
const vm = require('vm');
const fs = require('fs');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(__dirname + '/../js/data.js', 'utf8'), ctx);
const { products, recipes, orders } = ctx.window.SEED;
const skus = new Set(products.map((p) => p.sku));
const fail = [];
if (skus.size !== products.length) fail.push('SKU bị trùng');
recipes.forEach((r) => r.ing.forEach((i) => { if (!skus.has(i.sku)) fail.push(`${r.id} dùng SKU không tồn tại ${i.sku}`); }));
recipes.forEach((r) => { if (!/^[BLD]+$/.test(r.meals) || !r.steps.length) fail.push(`${r.id} thiếu bữa hoặc bước nấu`); });
products.forEach((p) => p.alt.forEach((a) => { if (!skus.has(a)) fail.push(`${p.sku} có SKU thay thế không tồn tại ${a}`); }));
orders.forEach((o) => o.items.forEach((i) => { if (!skus.has(i.sku)) fail.push(`${o.id} có SKU không tồn tại ${i.sku}`); }));
['B', 'L', 'D'].forEach((m) => { if (recipes.filter((r) => r.meals.includes(m) && ['chay', 'dau', 'trung'].includes(r.protein)).length < 3) fail.push('Thiếu món chay cho bữa ' + m); });
console.log(fail.length ? 'LỖI:\n' + fail.join('\n') : `OK: ${products.length} sản phẩm, ${recipes.length} công thức, ${orders.length} đơn mẫu`);
process.exit(fail.length ? 1 : 0);
