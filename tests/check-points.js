// Kiểm tra cộng, trừ và hoàn điểm thành viên: chạy `node tests/check-points.js`
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(__dirname + '/../js/core.js', 'utf8');
const DB = vm.runInNewContext(src.slice(src.indexOf('const DB = {'), src.indexOf('const ICON = {')) + ';DB', {});
const c = { id: 'C1', points: 100, lifetime: 990 };
DB.data = { customers: [c], membership: { perAmount: 10000, tiers: [{ name: 'Member', min: 0 }, { name: 'Silver', min: 1000 }] } };
const o = { id: 'OG1', customer: 'C1', total: 300000, pointsUsed: 50, earn: 30 };
DB.addPoints(c, -50, 'Dùng'); DB.addPoints(c, 30, 'Đơn');
assert.deepEqual([c.points, c.lifetime, DB.tier(c.lifetime).name], [80, 1020, 'Silver']);
DB.undoPoints(o); DB.undoPoints(o); // hủy hai lần chỉ hoàn một lần
assert.deepEqual([c.points, c.lifetime, DB.tier(c.lifetime).name, c.pointsHist.length], [100, 990, 'Member', 4]);
DB.undoPoints({ id: 'OG2', customer: 'C1', total: 200000 }); // đơn cũ chưa lưu earn
assert.equal(c.points, 80);
DB.addPoints(c, -999, 'Trừ quá số dư');
assert.deepEqual([c.points, c.pointsHist[0].pts], [0, -80]);
console.log('OK: điểm thành viên');
