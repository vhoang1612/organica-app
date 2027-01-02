// Kiểm tra công tắc thông báo của khách: chạy `node tests/check-notifs.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(__dirname + '/../js/customer.js', 'utf8');
const state = { notifPrefs: {}, notifSeen: [] };
const Notif = vm.runInNewContext(src.slice(src.indexOf('const Notif = {'), src.indexOf('// ===== "AI" gợi ý')) + ';Notif', { S: () => state, App: { save() {}, refresh() {} } });
const list = [['promo', '', 'Giảm giá', '', '1'], ['delivery', '', 'Đợt 1', '', '2']];
Notif.list = () => list;
const alerts = []; Notif.alert = (n) => alerts.push(n[2]);
assert.deepEqual([Notif.shown().length, Notif.unread()], [2, 2]); // mặc định bật hết
Notif.set('promo', false); assert.deepEqual([Notif.shown().length, Notif.unread()], [1, 1]);
Notif.check([]); Notif.check(list.map(Notif.id)); assert.deepEqual(alerts, ['Đợt 1']); // mục đã tắt và tin cũ không báo
Notif.set('badge', false); assert.deepEqual([Notif.shown().length, Notif.unread()], [1, 0]);
Notif.set('badge', true); alerts.length = 0;
Notif.set('all', false); Notif.check([]); assert.deepEqual([Notif.shown().length, Notif.unread(), alerts.length], [0, 0, 0]);
Notif.set('all', true); assert.deepEqual([Notif.shown().length, state.notifPrefs.promo], [1, false]); // bật lại vẫn nhớ lựa chọn cũ
Notif.seen(); assert.equal(Notif.unread(), 0);
console.log('OK: công tắc thông báo');
