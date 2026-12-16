// Kiểm tra chatbot: chạy `node tests/check-chatbot.js`
const vm = require('vm');
const fs = require('fs');
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el() });
const ctx = { console, structuredClone, localStorage: { getItem: () => null, setItem() {} }, document: el(), location: { hash: '', replace() {} }, history: {}, addEventListener() {}, setTimeout: (f) => f(), setInterval() {}, LOCALE: 'vi-VN' };
ctx.window = ctx;
vm.createContext(ctx);
const src = ['data.js', 'core.js', 'kb.js', 'customer.js'].map((f) => fs.readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n;\n');
vm.runInContext(src + '\n;Object.assign(globalThis, { AI, App, DB });', ctx);
const { AI, App, DB } = ctx;
App.state.user = 'C001';
const fail = [];
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const ask = (q) => { App.state.aiCtx = null; App.state.plan = null; return AI.reply(q); };

// 1. Kho câu trả lời đủ 500 câu, mỗi câu hỏi mẫu tìm lại được chính câu trả lời của nó
const kb = AI.kbEntries();
if (kb.length < 500) fail.push(`Kho chỉ có ${kb.length} câu, cần ít nhất 500`);
const miss = kb.filter((e) => AI.kbFind(e.q)?.e.a !== e.a);
if (miss.length > kb.length * 0.03) fail.push(`${miss.length} câu hỏi mẫu không tìm lại được câu trả lời, ví dụ: ${miss.slice(0, 5).map((e) => e.q).join(' | ')}`);

// 2. Không nhầm từ khi bỏ dấu, hiểu câu phủ định
const ing = (q) => AI.scan(q);
[
  ['đơn hàng của tôi đang ở đâu', []], ['tối nay ăn gì', []], ['bố tôi bị cao huyết áp', []], ['cả nhà 4 người', []], ['5 năm nay', []],
  ['tủ lạnh còn trứng, cà chua, thịt heo', ['TH04', 'RAU03', 'TH02']], ['rau muống xào tỏi', ['RAU02', 'RAU11']], ['bơ sáp chín chưa', ['TR02']], ['bơ', ['TR02']],
  ['toi muon an ga', ['TH08']], ['toi nay an gi', []], ['rau muong xao toi', ['RAU02', 'RAU11']],
].forEach(([q, want]) => { const got = ing(q).have; if ([...got].sort().join() !== [...want].sort().join()) fail.push(`Nguyên liệu "${q}" → ${got.join() || '(không)'}, cần ${want.join() || '(không)'}`); });
[['mình không thích cá', 'ca'], ['ko ăn tôm', 'tom'], ['không ăn thịt bò và tôm', 'bo'], ['nhà kiêng thịt heo', 'heo']].forEach(([q, p]) => {
  const o = AI.parse(q); if (!o.avoidP.includes(p)) fail.push(`"${q}" phải loại đạm ${p}, đang loại: ${o.avoidP.join() || '(không)'}`);
  if (AI.scan(q).have.length) fail.push(`"${q}" không được thêm vào tủ lạnh`);
});
if (!AI.parse('dị ứng đậu phộng').avoidA.includes('hạt')) fail.push('"dị ứng đậu phộng" phải loại món có hạt');

// "toi" có thể là tôi, tối hoặc tỏi, gõ có dấu hay không dấu
[
  ['tối nay ăn gì', 'tối'], ['toi nay an gi', 'tối'], ['tôi muốn ăn tối', 'tối'], ['toi muon an toi nay', 'tối'], ['toi muon an toi', 'tối'], ['bua toi cho toi', 'tối'], ['an gi toi nay', 'tối'], ['toi qua toi an toi', 'tối'],
  ['giá tỏi', 'tỏi'], ['gia toi', 'tỏi'], ['toi gia bao nhieu', 'tỏi'], ['rau muong xao toi', 'tỏi'], ['tu lanh con toi', 'tỏi'], ['tu lanh con toi, trung', 'tỏi'], ['mua toi', 'tỏi'], ['toi ly son', 'tỏi'],
  ['an toi co tot khong', 'tỏi'], ['ba bau an toi duoc khong', 'tỏi'], ['toi con hang khong', 'tỏi'], ['nau gi voi toi', 'tỏi'],
  ['tôi bị tiểu đường', 'tôi'], ['toi bi tieu duong', 'tôi'], ['con toi 2 tuoi', 'tôi'], ['don hang cua toi', 'tôi'], ['cho toi xem don hang', 'tôi'], ['toi bi di ung tom', 'tôi'], ['toi can thuc don 5 ngay', 'tôi'],
].forEach(([q, want]) => {
  const sc = AI.scan(q); const o = AI.parse(q, sc);
  const got = sc.have.includes('RAU11') ? 'tỏi' : o.meal === 'D' ? 'tối' : 'tôi';
  if (got !== want) fail.push(`"${q}": hiểu "toi" là ${got}, cần ${want}`);
});

// 3. Nhận đúng ý định
const intent = (q) => { ask(q); return App.state.aiCtx?.last; };
[
  ['Con 2 tuổi, không ăn hải sản, 5 ngày', 'plan'], ['Nhà 4 người, ăn healthy, dưới 1,5 triệu/tuần', 'plan'], ['lên thực đơn giảm cân 7 ngày', 'plan'],
  ['Tủ lạnh còn trứng, cà chua, thịt heo – nấu gì?', 'fridge'], ['tối nay ăn gì', 'suggest'], ['món nào ít calo nhất', 'suggest'], ['gợi ý món canh cho bữa tối', 'suggest'],
  ['cảm ơn bạn', 'chat'], ['xin chào', 'chat'], ['đơn hàng của tôi đang ở đâu', 'shop'], ['cửa hàng ở Hà Nội', 'shop'], ['có voucher nào không', 'shop'], ['giá bí đỏ', 'shop'], ['cá hồi còn hàng không', 'shop'],
  ['bà bầu ăn cá hồi được không', 'suggest'], ['giá tỏi', 'shop'], ['gia toi', 'shop'], ['toi con hang khong', 'shop'], ['tủ lạnh còn tỏi', 'fridge'], ['đơn hàng của toi', 'shop'], ['phí ship bao nhiêu', 'kb'], ['asdf qwer', 'unknown'], ['Rau bị dập khi nhận thì làm sao?', 'kb'],
].forEach(([q, want]) => { const got = intent(q); if (got !== want) fail.push(`Ý định "${q}" → ${got}, cần ${want}`); });

// 4. Câu tư vấn trả về đúng nhóm nhu cầu
[
  ['mẹ bầu nên ăn gì', 'pregnant'], ['bé 1 tuổi ăn gì', 'baby'], ['ông bà răng yếu nên ăn món gì', 'elder'], ['ăn chay có đủ chất không', 'veg'], ['giảm cân nên ăn gì', 'diet'],
  ['tôi bị tiểu đường ăn gì được', 'health'], ['bé ăn trứng được không', 'baby'], ['người già ăn khoai lang được không', 'elder'], ['ship bao lâu thì tới', 'shop'], ['trẻ biếng ăn phải làm sao', 'baby'],
  ['bầu 3 tháng đầu ăn gì', 'pregnant'], ['ăn kiêng có ăn chuối được không', 'diet'], ['người cao huyết áp nên ăn gì', 'health'], ['bé dưới 1 tuổi ăn mật ong được không', 'baby'], ['con toi 2 tuoi an gi', 'baby'], ['ba bau an toi duoc khong', 'pregnant'],
].forEach(([q, g]) => { const h = AI.kbFind(q); if (!h || h.sc < 0.42 || h.e.g !== g) fail.push(`Tư vấn "${q}" → ${h ? h.e.g + ' (' + h.sc.toFixed(2) + '): ' + h.e.q : 'không có'}, cần nhóm ${g}`); });

// 5. Món gợi ý đúng nhu cầu và trong ngân sách hồ sơ gia đình
const pf = App.state.profile;
[900000, 1800000, 3000000].forEach((budget) => {
  pf.budget = budget;
  for (const [q, check] of [['ăn chay nên ăn gì', (r) => ['chay', 'dau', 'trung'].includes(r.protein)], ['bé 1 tuổi ăn gì', (r) => r.groups.includes('baby')], ['mẹ bầu nên ăn gì', (r) => r.groups.includes('pregnant')], ['ông bà nên ăn gì', (r) => r.groups.includes('elder')], ['tối nay ăn gì', (r) => r.meals.includes('D')], ['mình không thích cá, gợi ý món', (r) => r.protein !== 'ca']]) {
    App.state.aiCtx = null; const h = AI.kbFind(q); const f = h && h.sc >= 0.42 && h.e.f !== '-' ? AI.filter(h.e.f) : {};
    const o = AI.parse(q); if (f.D === 'veg') o.diet = 'veg';
    const r = AI.suggest(o, f);
    if (!r.list.length) { fail.push(`"${q}" (ngân sách ${budget}) không có món gợi ý`); continue; }
    r.list.forEach((x) => {
      if (!check(x)) fail.push(`"${q}" gợi ý sai nhu cầu: ${x.name}`);
      if (x.allergens.includes('tôm')) fail.push(`"${q}" gợi ý món có tôm dù hồ sơ dị ứng tôm: ${x.name}`);
      if (!r.over && AI.serveCost(x) > r.target) fail.push(`"${q}" gợi ý ${x.name} vượt ngân sách`);
    });
  }
});
pf.budget = 1800000;
const plan = AI.plan(AI.parse(''), 42);
const cost = AI.cart(plan).filter((x) => !x.skipped).reduce((s, x) => s + x.cost, 0);
if (cost > pf.budget * 1.1) fail.push(`Thực đơn 7 ngày tốn ${cost}đ, vượt ngân sách ${pf.budget}đ`);

// 6. Câu tiếp nối dùng ngữ cảnh câu trước
App.state.aiCtx = null; AI.reply('lên thực đơn 5 ngày'); AI.reply('không ăn cá');
if (App.state.aiCtx.last !== 'plan' || App.state.plan.days !== 5 || App.state.plan.items.some((i) => DB.recipe(i.rid).protein === 'ca')) fail.push('"không ăn cá" sau khi lên thực đơn 5 ngày phải lập lại thực đơn 5 ngày không có cá');
if (/Tỏi/.test(text(ask('đơn hàng của tôi đang ở đâu')))) fail.push('Hỏi đơn hàng vẫn trả lời giá tỏi');

console.log(fail.length ? 'LỖI:\n' + fail.join('\n') : `OK: ${kb.length} câu trả lời, ${kb.length - miss.length} câu hỏi mẫu tìm đúng, chi phí thực đơn mẫu ${cost.toLocaleString('vi-VN')}đ / ngân sách ${pf.budget.toLocaleString('vi-VN')}đ`);
process.exit(fail.length ? 1 : 0);
