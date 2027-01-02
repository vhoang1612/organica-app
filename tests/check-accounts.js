// Kiểm tra đăng nhập, mật khẩu, dữ liệu riêng từng tài khoản và quyền nhân viên: chạy `node tests/check-accounts.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const load = (file, names, store = {}) => {
  const fields = {};
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el() });
  const doc = new Proxy({}, { get: (t, k) => (k === 'querySelector' ? (s) => fields[s] || (fields[s] = { value: '', textContent: '', innerHTML: '', hidden: false, focus() {} }) : el()) });
  const ctx = { structuredClone, crypto: globalThis.crypto, TextEncoder, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, document: doc, location: { hash: '', replace() {} }, history: {}, addEventListener() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, LOCALE: 'vi-VN', LANG: 'vi', I18N: { switcher: () => '' } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(['data.js', 'core.js', 'kb.js', file].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n') + `\n;Object.assign(globalThis, { App, DB, ${names} });`, ctx);
  ctx.went = []; ctx.App.go = (r) => ctx.went.push(r); ctx.App.confirm = (t, f) => f(); ctx.App.toast = ctx.App.refresh = ctx.App.close = ctx.App.modal = () => {};
  ctx.fields = new Proxy(fields, { set: (t, k, v) => { t[k] = { textContent: '', focus() {}, ...v }; return true; } });
  return ctx;
};
(async () => {
  const x = load('customer.js', 'C, AI, screens'); const { App, DB, C, AI, screens, fields: f } = x; const st = () => App.state;
  const login = async (ph, pw) => { Object.assign(f, { '#lg-phone': { value: ph }, '#lg-pass': { value: pw }, '#lg-err': {} }); C.logout(); await C.doLogin(); return st().user; };

  // Số lạ, sai mật khẩu đều không vào được
  assert.equal(await login('0999999999', 'organica123'), null);
  assert.equal(await login('0938111222', 'saimatkhau'), null);
  assert.equal(await login('0901234567', 'organica123'), 'C001');

  // Mỗi tài khoản có giỏ, địa chỉ, hồ sơ dị ứng riêng; quay lại thì còn nguyên
  st().cart = { KH05: { single: 2, menu: 0, firstDay: 0 } }; const home = st().addresses[0].text;
  await login('0938111222', 'organica123');
  assert.deepEqual([st().user, [...st().profile.allergies], Object.keys(st().cart)], ['C004', ['hạt'], []]); assert.notEqual(st().addresses[0]?.text, home);
  C.logout(); assert.deepEqual(Object.keys(st().cart), []);
  await login('0901234567', 'organica123'); assert.deepEqual([[...st().profile.allergies], st().cart.KH05.single, st().addresses[0].text], [['tôm'], 2, home]);

  // Đăng ký: số trùng bị chặn, tài khoản mới bắt đầu trống, mật khẩu không lưu dạng chữ
  const reg = async (ph) => { st().pending = null; Object.assign(f, { '#rg-name': { value: 'Lan' }, '#rg-phone': { value: ph }, '#rg-pass': { value: 'matkhau1' }, '#rg-pass2': { value: 'matkhau1' }, '#rg-agree': { checked: true }, '#rg-err': {} }); await C.doRegister(); return st().pending; };
  assert.equal(await reg('0938111222'), null);
  C.logout(); C.guest(); st().plan = AI.plan(AI.parse(''), 1); // thực đơn tạo lúc là khách vãng lai đi theo vào tài khoản
  assert(await reg('0900000001')); C.verifyOtp('register', '123456'); const id = st().user;
  assert.deepEqual([DB.customer(id).name, [...st().profile.allergies], st().addresses.length, !!st().plan], ['Lan', [], 0, true]);
  assert(!JSON.stringify(DB.data).includes('matkhau1') && !JSON.stringify(st()).includes('matkhau1'));
  st().pending = { name: 'Giả', phone: '0900000001', pass: 'x' }; C.verifyOtp('register', '123456'); assert.equal(DB.data.customers.filter((c) => c.phone === '0900000001').length, 1);
  assert.equal(await login('0900000001', 'organica123'), null); assert.equal(await login('0900000001', 'matkhau1'), id);

  // Đổi mật khẩu cần mật khẩu cũ; đặt lại cần qua OTP
  const change = async (a, b) => { f['#pw0'] = { value: a }; f['#pw1'] = { value: b }; await C.savePass(); };
  await change('sai', 'matkhau2'); assert.equal(await login('0900000001', 'matkhau1'), id);
  await change('matkhau1', 'matkhau2'); assert.equal(await login('0900000001', 'matkhau1'), null);
  Object.assign(f, { '#np1': { value: 'matkhau3' }, '#np2': { value: 'matkhau3' } }); st().resetPhone = '0900000001';
  await C.saveNewPass(); assert.equal(await login('0900000001', 'matkhau3'), null);
  C.verifyOtp('forgot', '123456'); await C.saveNewPass(); assert.equal(await login('0900000001', 'matkhau3'), id);

  // Không xem được đơn của người khác
  const other = DB.data.orders.find((o) => o.customer === 'C001' && o.deliveries.length).id;
  ['order', 'track', 'return'].forEach((s) => screens[s] && assert.match(screens[s].render(other, '1'), /Không tìm thấy đơn/, s));

  // Xóa tài khoản: xóa thông tin cá nhân, số điện thoại đăng ký lại được
  C.deleteAccount(); assert.deepEqual([DB.customer(id).phone, st().user, st().saved[id]], ['', null, undefined]); assert(await reg('0900000001'));

  // Dữ liệu lưu từ bản cũ khi không ai đăng nhập: người sau không nhận
  const old = { organica_customer: JSON.stringify({ user: null, guest: false, cart: { KH05: { single: 1, menu: 0, firstDay: 0, gifts: [{ cost: 2500, by: 'C001' }] } }, addresses: [{ label: 'a', text: 'NHA CU' }] }) };
  const y = load('customer.js', 'C', old); assert.deepEqual([Object.keys(y.App.state.cart).length, y.App.state.addresses[0].text === 'NHA CU', y.DB.customer('C001').points], [0, false, 1250 + 2500]);

  // Nhân viên: mở thẳng trang OTP không vào được, sai mật khẩu không qua, chỉ Super Admin động tới dữ liệu
  const s = load('staff.js', 'A, sscreens'); const { A } = s; const T = s.App.state;
  A.verify('123456'); assert.equal(T.in, false); assert.equal(s.App.cfg.guard('otp'), 'login');
  const doc = (role, user, pass) => { Object.assign(s.fields, { '#st-role': { value: role }, '#st-user': { value: user }, '#st-pass': { value: pass }, '#st-err': {}, 'input[name=via]:checked': { value: 'sms' } }); A.login(); A.verify('123456'); return [T.in, T.role]; };
  assert.equal(doc('super', 'admin', 'saimatkhau')[0], false); assert.equal(doc('super', 'hoa.le', 'organica@2026')[0], false);
  assert.deepEqual(doc('cs', 'hoa.le', 'organica@2026'), [true, 'cs']);
  let reset = 0; s.DB.reset = () => reset++; let out = ''; s.App.download = (n, t) => { out = t; };
  A.resetData(); A.exportData(); assert.deepEqual([reset, out], [0, '']); assert(!/resetData|importData/.test(s.sscreens.me.render()));
  A.logout(); doc('super', 'admin', 'organica@2026'); s.DB.data.customers[0].pass = 'bam'; A.exportData(); assert(!out.includes('"bam"')); A.resetData(); assert.equal(reset, 1);
  console.log('OK: tài khoản, mật khẩu, quyền nhân viên');
})().catch((e) => { console.error(e); process.exit(1); });
