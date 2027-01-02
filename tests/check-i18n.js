// Kiểm tra bảng dịch tiếng Anh: chạy `node tests/check-i18n.js`
const vm = require('vm');
const fs = require('fs');
const ctx = { window: {}, localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/../js/i18n-en.js', 'utf8') + fs.readFileSync(__dirname + '/../js/i18n.js', 'utf8') + ';this.I18N = I18N;', ctx);
const { I18N } = ctx;
I18N.init();
const fail = [];
const ph = (s) => (s.match(/\{\d\}/g) || []).sort().join();
Object.entries(ctx.window.I18N_EN).forEach(([vi, en]) => { if (!en.trim() || ph(vi) !== ph(en)) fail.push(`Sai số chỗ trống {n}: "${vi}" → "${en}"`); });
[
  ['Thêm Xoài cát Hòa Lộc vào giỏ', 'Add Hoa Loc mangoes to cart'],
  ['🥚 Trứng gà hữu cơ ✕', '🥚 Organic chicken eggs ✕'],
  ['Trứng ốp la, bơ và cà chua, Cá hồi sốt cà chua', 'Fried egg, avocado and tomato, Salmon in tomato sauce'],
  ['CSKH & đánh giá, Đơn hàng & chia đợt', 'Customer care & reviews, Orders & deliveries'],
  ['Xin chào Nguyễn Minh Anh', 'Hello Nguyễn Minh Anh'],
  ['Thêm vào giỏ · 35.000đ', 'Add to cart · 35.000đ'],
  ['Xoài cát Hòa Lộc: chỉ còn 3 sản phẩm trong kho', 'Hoa Loc mangoes: only 3 left in stock'],
  ['2 sản phẩm đã giảm số lượng về mức tồn kho', '2 item(s) reduced to the available stock'],
  ['Trần Thu Hà · 5 SP', 'Trần Thu Hà · 5 items'],
  ['VIP · HSD 2027-01-22', 'VIP · Exp. 2027-01-22'],
  ['4 người: Bố 38 tuổi, Con 7 tuổi', '4 people: Father (38 yrs), Child (7 yrs)'],
  ['Chữ chưa có trong bảng', 'Chữ chưa có trong bảng'],
].forEach(([vi, want]) => { const got = I18N.t(vi); if (got !== want) fail.push(`"${vi}" → "${got}", cần "${want}"`); });
console.log(fail.length ? 'LỖI:\n' + fail.join('\n') : `OK: ${Object.keys(ctx.window.I18N_EN).length} chuỗi dịch`);
process.exit(fail.length ? 1 : 0);
