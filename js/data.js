// Dữ liệu mặc định của app. Nhân viên có thể sửa trong app rồi bấm "Xuất dữ liệu" để tải về file thay thế file này.
(function () {
  const STORE = {
    veg: 'Ngăn mát tủ lạnh 2–6°C, bọc giấy để giữ độ ẩm',
    meat: 'Ngăn mát dùng trong 48 giờ, hoặc ngăn đông đến 30 ngày',
    fruit: 'Nhiệt độ phòng, chín rồi cho vào ngăn mát',
    dry: 'Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp',
    care: 'Đậy kín nắp, để xa tầm tay trẻ em',
  };
  const day = 864e5;
  const iso = (offset) => { const d = new Date(Date.now() + offset * day); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

  // sku, tên, danh mục, emoji, giá, quy cách, đơn vị, nhãn, xuất xứ, tồn kho, hạn dùng (ngày), kiểu bảo quản, thêm
  const P = (sku, name, cat, emoji, price, pack, unit, label, origin, stock, exp, store, extra = {}) => {
    const perish = ['veg', 'meat', 'fruit'].includes(store);
    const p = {
      sku, name, cat, emoji, price, pack, unit, label, origin, stock, exp, perish,
      storage: STORE[store], rating: +(4.3 + ((sku.charCodeAt(3) + sku.charCodeAt(4)) % 7) / 10).toFixed(1),
      cert: label.includes('USDA') ? 'USDA-' + sku + '-2026' : label.includes('EU') ? 'EU-BIO-' + sku : '',
      img: '', tags: [], alt: [], ...extra,
    };
    p.batches = perish && stock > 0
      ? [{ lot: sku + '-A', qty: Math.ceil(stock * 0.35), exp: iso(Math.min(1, exp)) }, { lot: sku + '-B', qty: Math.floor(stock * 0.65), exp: iso(exp) }]
      : stock > 0 ? [{ lot: sku + '-A', qty: stock, exp: iso(exp) }] : [];
    return p;
  };
  const LT = 'Nông trại Long Thành, Đồng Nai', HN = 'Nông trại Organica Hà Nội', LD = 'Nông trại liên kết Lâm Đồng';

  const products = [
    P('RAU01', 'Cải ngọt hữu cơ', 'veg', '🥬', 35000, 300, 'g', 'USDA Organic', LT, 120, 4, 'veg', { tags: ['season'] }),
    P('RAU02', 'Rau muống hữu cơ', 'veg', '🥬', 30000, 300, 'g', 'Canh tác hữu cơ', LT, 80, 3, 'veg'),
    P('RAU03', 'Cà chua hữu cơ', 'veg', '🍅', 55000, 500, 'g', 'EU Organic', LD, 150, 7, 'veg'),
    P('RAU04', 'Cà rốt Đà Lạt hữu cơ', 'veg', '🥕', 42000, 500, 'g', 'Canh tác hữu cơ', LD, 200, 14, 'veg'),
    P('RAU05', 'Bí đỏ hồ lô', 'veg', '🎃', 48000, 1000, 'g', 'USDA Organic', LT, 90, 20, 'veg', { tags: ['season'] }),
    P('RAU06', 'Bông cải xanh', 'veg', '🥦', 65000, 400, 'g', 'EU Organic', LD, 0, 5, 'veg', { alt: ['RAU17', 'RAU01'] }),
    P('RAU07', 'Khoai lang', 'veg', '🍠', 52000, 1000, 'g', 'Canh tác hữu cơ', 'Nông trại liên kết Bình Phước', 70, 25, 'veg'),
    P('RAU08', 'Hành lá & ngò rí', 'veg', '🌿', 15000, 100, 'g', 'USDA Organic', LT, 300, 4, 'veg'),
    P('RAU09', 'Nấm đùi gà', 'veg', '🍄', 45000, 300, 'g', 'Canh tác hữu cơ', HN, 60, 6, 'veg'),
    P('RAU10', 'Đậu phụ hữu cơ', 'veg', '🧈', 25000, 300, 'g', 'Canh tác hữu cơ', HN, 50, 3, 'veg'),
    P('RAU11', 'Tỏi Lý Sơn', 'veg', '🧄', 40000, 200, 'g', 'Thu hái tự nhiên', 'Hợp tác xã Lý Sơn', 150, 60, 'dry'),
    P('RAU12', 'Hành tây', 'veg', '🧅', 30000, 500, 'g', 'Canh tác hữu cơ', LD, 120, 30, 'dry'),
    P('RAU13', 'Dưa leo hữu cơ', 'veg', '🥒', 35000, 500, 'g', 'USDA Organic', LT, 100, 6, 'veg'),
    P('RAU14', 'Xà lách lô lô', 'veg', '🥗', 40000, 300, 'g', 'USDA Organic', LT, 70, 4, 'veg'),
    P('RAU15', 'Bắp ngọt hữu cơ', 'veg', '🌽', 35000, 3, 'trái', 'Canh tác hữu cơ', HN, 80, 5, 'veg'),
    P('RAU16', 'Ớt chuông', 'veg', '🫑', 60000, 400, 'g', 'EU Organic', LD, 60, 10, 'veg', { tags: ['new'] }),
    P('RAU17', 'Cải thìa hữu cơ', 'veg', '🥬', 32000, 300, 'g', 'USDA Organic', LT, 90, 4, 'veg'),
    P('RAU18', 'Gừng hữu cơ', 'veg', '🫚', 25000, 200, 'g', 'Canh tác hữu cơ', HN, 100, 30, 'dry'),
    P('RAU19', 'Chanh không hạt hữu cơ', 'veg', '🍋', 30000, 500, 'g', 'Canh tác hữu cơ', LT, 100, 14, 'veg'),
    P('RAU20', 'Khoai tây hữu cơ', 'veg', '🥔', 45000, 1000, 'g', 'Canh tác hữu cơ', LD, 100, 30, 'dry'),
    P('RAU21', 'Rau ngót hữu cơ', 'veg', '🌿', 25000, 300, 'g', 'Canh tác hữu cơ', LT, 60, 3, 'veg'),
    P('RAU22', 'Mồng tơi hữu cơ', 'veg', '🥬', 25000, 300, 'g', 'Canh tác hữu cơ', LT, 60, 3, 'veg'),
    P('RAU23', 'Bắp cải hữu cơ', 'veg', '🥬', 35000, 1000, 'g', 'Canh tác hữu cơ', LD, 80, 10, 'veg'),
    P('TH01', 'Ức gà', 'meat', '🍗', 95000, 500, 'g', 'Canh tác hữu cơ', 'Trang trại liên kết Hà Nội', 40, 3, 'meat'),
    P('TH02', 'Thịt heo nạc vai', 'meat', '🥩', 120000, 500, 'g', 'Canh tác hữu cơ', 'Trang trại liên kết Đồng Nai', 50, 3, 'meat'),
    P('TH03', 'Cá hồi phi lê', 'meat', '🐟', 210000, 300, 'g', 'EU Organic', 'Nhập khẩu Na Uy', 25, 3, 'meat'),
    P('TH04', 'Trứng gà hữu cơ', 'meat', '🥚', 65000, 10, 'quả', 'Canh tác hữu cơ', LT, 100, 21, 'veg'),
    P('TH05', 'Tôm thẻ sinh thái', 'meat', '🦐', 180000, 500, 'g', 'Thu hái tự nhiên', 'Rừng ngập mặn Cà Mau', 30, 2, 'meat'),
    P('TH06', 'Thăn bò', 'meat', '🥩', 260000, 500, 'g', 'Canh tác hữu cơ', 'Nhập khẩu Úc', 30, 4, 'meat'),
    P('TH07', 'Cá basa phi lê', 'meat', '🐟', 85000, 500, 'g', 'Canh tác hữu cơ', 'Vùng nuôi Đồng Tháp', 40, 3, 'meat'),
    P('TH08', 'Đùi gà thả vườn', 'meat', '🍗', 85000, 500, 'g', 'Canh tác hữu cơ', 'Trang trại liên kết Hà Nội', 40, 3, 'meat'),
    P('TR01', 'Chuối', 'veg', '🍌', 40000, 1000, 'g', 'USDA Organic', LT, 100, 5, 'fruit'),
    P('TR02', 'Bơ sáp Đắk Lắk', 'veg', '🥑', 60000, 500, 'g', 'Thu hái tự nhiên', 'Hợp tác xã Đắk Lắk', 60, 5, 'fruit'),
    P('TR03', 'Táo', 'veg', '🍎', 160000, 1000, 'g', 'Canh tác hữu cơ', 'Nhập khẩu New Zealand', 40, 30, 'fruit', { tags: ['new'] }),
    P('TR04', 'Xoài cát Hòa Lộc', 'veg', '🥭', 70000, 1000, 'g', 'Canh tác hữu cơ', 'Vùng trồng Đồng Tháp', 80, 6, 'fruit', { tags: ['season'] }),
    P('KH01', 'Gạo lứt đỏ hữu cơ', 'dry', '🌾', 85000, 1000, 'g', 'USDA Organic', 'Nông trại liên kết Phan Rang', 200, 365, 'dry'),
    P('KH02', 'Yến mạch cán dẹt', 'dry', '🥣', 95000, 500, 'g', 'USDA Organic', 'Nhập khẩu Úc', 120, 365, 'dry'),
    P('KH03', 'Dầu oliu hữu cơ', 'dry', '🫒', 280000, 500, 'ml', 'EU Organic', 'Nhập khẩu Ý', 60, 540, 'dry'),
    P('KH04', 'Nước mắm nhĩ', 'dry', '🧂', 120000, 500, 'ml', 'Thu hái tự nhiên', 'Nhà thùng Phú Quốc', 90, 720, 'dry'),
    P('KH05', 'Mật ong rừng', 'dry', '🍯', 250000, 500, 'g', 'Thu hái tự nhiên', 'Rừng Tây Nguyên', 50, 720, 'dry'),
    P('KH06', 'Hạt điều rang hữu cơ', 'dry', '🥜', 150000, 300, 'g', 'Canh tác hữu cơ', 'Nông trại liên kết Bình Phước', 80, 180, 'dry'),
    P('KH07', 'Trà', 'dry', '🍵', 180000, 100, 'g', 'Đặc sản vùng cao', 'Hà Giang', 40, 365, 'dry', { tags: ['new'] }),
    P('KH08', 'Mì soba kiều mạch', 'dry', '🍜', 110000, 300, 'g', 'Canh tác hữu cơ', 'Nhập khẩu Nhật Bản', 70, 365, 'dry'),
    P('KH09', 'Gạo tấm ST25 hữu cơ Mùa', 'dry', '🍚', 120000, 2000, 'g', 'Canh tác hữu cơ', 'Vùng trồng Sóc Trăng', 150, 365, 'dry'),
    P('KH10', 'Nước tương hữu cơ', 'dry', '🍶', 90000, 500, 'ml', 'EU Organic', 'Nhập khẩu Nhật Bản', 80, 540, 'dry'),
    P('KH11', 'Mì Ý nguyên cám', 'dry', '🍝', 85000, 500, 'g', 'EU Organic', 'Nhập khẩu Ý', 90, 540, 'dry'),
    P('KH12', 'Hạt chia hữu cơ', 'dry', '🌱', 120000, 300, 'g', 'USDA Organic', 'Nhập khẩu Úc', 60, 365, 'dry'),
    P('KH13', 'Sữa hạnh nhân', 'dry', '🥛', 75000, 1000, 'ml', 'EU Organic', 'Nhập khẩu Hàn Quốc', 70, 180, 'dry'),
    P('KH14', 'Đậu xanh hữu cơ', 'dry', '🫘', 45000, 500, 'g', 'Canh tác hữu cơ', 'Nông trại liên kết Bình Phước', 90, 365, 'dry'),
    P('CS01', 'Nước rửa chén hữu cơ', 'care', '🧴', 95000, 500, 'ml', 'EU Organic', 'Nhập khẩu Hàn Quốc', 80, 720, 'care'),
    P('CS02', 'Dầu gội thảo mộc hữu cơ', 'care', '🧴', 220000, 300, 'ml', 'Canh tác hữu cơ', 'Nhập khẩu Úc', 40, 720, 'care'),
    P('CS03', 'Xà phòng dầu dừa', 'care', '🧼', 65000, 100, 'g', 'Thu hái tự nhiên', 'Bến Tre', 100, 720, 'care'),
    P('CS04', 'Nước giặt hữu cơ', 'care', '🫧', 180000, 1000, 'ml', 'EU Organic', 'Nhập khẩu Đức', 50, 720, 'care', { tags: ['new'] }),
  ];

  // id, tên, emoji, bữa (B sáng, L trưa, D tối), phút, kcal, loại đạm, cách chế biến, chế độ ăn, đối tượng, dị ứng, nguyên liệu cho 1 phần, các bước
  const R = (id, name, emoji, meals, time, kcal, protein, method, diets, groups, allergens, ing, steps) => ({
    id, name, emoji, meals, time, kcal, protein, method, diets, groups, allergens,
    ing: ing.split(',').map((x) => { const [sku, q] = x.split(':'); return { sku, qty: +q }; }), steps,
  });
  const recipes = [
    R('R01', 'Yến mạch chuối mật ong', '🥣', 'B', 10, 290, 'chay', 'nấu', ['eatclean', 'veg', 'weightloss'], ['busy'], [], 'KH02:50,TR01:100,KH05:10,KH12:5', ['Đun yến mạch với 200ml sữa hạnh nhân hoặc nước (3 phút).', 'Bóc chuối, cắt lát mỏng.', 'Cho yến mạch ra bát, xếp chuối lên trên, rắc hạt chia.', 'Rưới mật ong, dùng khi còn ấm.']),
    R('R02', 'Trứng ốp la, bơ và cà chua', '🍳', 'B', 10, 350, 'trung', 'chiên', ['home', 'eatclean'], ['busy'], ['trứng'], 'TH04:2,TR02:80,RAU03:60', ['Cắt bơ và cà chua thành lát.', 'Làm nóng chảo với chút dầu, ốp trứng lửa vừa (3 phút).', 'Bày trứng cùng bơ, cà chua, rắc chút muối tiêu.']),
    R('R03', 'Cháo bí đỏ cà rốt cho bé', '🥣', 'B', 35, 150, 'chay', 'nấu', ['health', 'veg'], ['baby', 'elder'], [], 'KH09:30,RAU05:60,RAU04:40', ['Vo gạo, ngâm 15 phút cho mềm.', 'Bí đỏ, cà rốt gọt vỏ, cắt nhỏ.', 'Nấu gạo với 500ml nước đến khi nhừ (20 phút).', 'Cho bí đỏ, cà rốt vào nấu thêm, rồi xay hoặc tán mịn tùy độ tuổi (10 phút).']),
    R('R04', 'Khoai lang hấp và trứng luộc', '🍠', 'B', 20, 260, 'trung', 'hấp', ['weightloss', 'eatclean'], ['busy'], ['trứng'], 'TH04:1,RAU07:150', ['Rửa sạch khoai lang, hấp cách thủy (15 phút).', 'Luộc trứng trong nước sôi (8 phút), ngâm nước lạnh rồi bóc vỏ.', 'Dùng kèm một cốc trà hoặc sữa hạt.']),
    R('R05', 'Cháo gà', '🍲', 'B', 40, 280, 'ga', 'nấu', ['home', 'health'], ['elder', 'pregnant'], [], 'KH09:40,TH08:80,RAU18:5,RAU08:5', ['Luộc đùi gà với gừng đập dập (20 phút), vớt ra xé nhỏ.', 'Dùng nước luộc gà nấu gạo thành cháo (15 phút).', 'Cho thịt gà vào, nêm vừa ăn.', 'Rắc hành lá, gừng thái sợi lên trên.']),
    R('R06', 'Sinh tố xoài chuối hạt chia', '🥤', 'B', 5, 240, 'chay', 'xay', ['veg', 'eatclean'], ['busy', 'pregnant'], [], 'TR04:120,TR01:60,KH13:150,KH12:5', ['Gọt xoài, bóc chuối, cắt khúc.', 'Cho xoài, chuối, sữa hạnh nhân vào máy xay mịn.', 'Rót ra ly, rắc hạt chia.']),
    R('R07', 'Trứng cuộn rau củ', '🥚', 'B', 15, 280, 'trung', 'chiên', ['home', 'eatclean'], ['baby', 'busy'], ['trứng'], 'TH04:2,RAU04:30,RAU08:5,RAU16:30', ['Cà rốt, ớt chuông, hành lá thái hạt lựu.', 'Đánh trứng với rau củ, nêm chút muối.', 'Đổ lớp mỏng vào chảo, cuộn dần từng lớp (5 phút).', 'Cắt khoanh, bày ra đĩa.']),
    R('R08', 'Bắp luộc và sữa hạnh nhân', '🌽', 'B', 15, 260, 'chay', 'luộc', ['veg', 'weightloss'], ['busy'], [], 'RAU15:1,KH13:200', ['Bóc vỏ bắp, luộc trong nước sôi (12 phút).', 'Dùng kèm một ly sữa hạnh nhân.']),
    R('R09', 'Súp khoai tây', '🥣', 'B', 30, 230, 'chay', 'nấu', ['veg', 'health'], ['elder', 'baby'], [], 'RAU20:150,RAU12:50,KH13:100', ['Khoai tây, hành tây gọt vỏ, cắt nhỏ.', 'Xào hành tây cho thơm, thêm khoai tây và 300ml nước, hầm mềm (20 phút).', 'Xay nhuyễn, thêm sữa hạnh nhân, đun sôi lại và nêm vừa ăn.']),
    R('R10', 'Canh bí đỏ thịt bằm', '🍲', 'LD', 30, 210, 'heo', 'canh', ['home', 'health'], ['elder', 'baby'], [], 'RAU05:150,TH02:50,RAU08:5,KH04:5', ['Bí đỏ gọt vỏ, cắt miếng vừa ăn.', 'Thịt bằm ướp chút nước mắm, xào săn.', 'Thêm 600ml nước, cho bí đỏ vào nấu mềm (15 phút).', 'Nêm lại, rắc hành ngò.']),
    R('R11', 'Cải ngọt xào nấm', '🥬', 'LD', 15, 120, 'chay', 'xào', ['veg', 'eatclean', 'weightloss'], ['busy'], [], 'RAU01:150,RAU09:80,RAU11:5,KH03:10', ['Cải ngọt cắt khúc, nấm xé sợi.', 'Phi tỏi với dầu ô liu, cho nấm vào xào (2 phút).', 'Cho cải vào đảo nhanh tay lửa lớn, nêm vừa ăn.']),
    R('R12', 'Ức gà áp chảo bông cải', '🍗', 'LD', 25, 320, 'ga', 'áp chảo', ['eatclean', 'weightloss'], ['busy'], [], 'TH01:150,RAU06:100,KH03:10,RAU11:5', ['Ướp ức gà với muối, tiêu, tỏi băm (10 phút).', 'Áp chảo mỗi mặt 4 phút với dầu ô liu, để nghỉ rồi cắt lát.', 'Luộc hoặc xào bông cải (3 phút).', 'Bày gà cùng bông cải.']),
    R('R13', 'Cá hồi sốt cà chua', '🐟', 'LD', 25, 380, 'ca', 'sốt', ['health', 'home'], ['pregnant', 'elder'], ['cá'], 'TH03:120,RAU03:100,RAU12:30,RAU08:5', ['Cá hồi cắt miếng, thấm khô, rắc chút muối.', 'Áp chảo cá mỗi mặt 2 phút, gắp ra.', 'Xào hành tây, cà chua thành sốt sệt (5 phút).', 'Cho cá vào rim cùng sốt (3 phút), rắc ngò.']),
    R('R14', 'Cơm gạo lứt đậu phụ sốt cà', '🍱', 'L', 30, 410, 'dau', 'sốt', ['veg', 'weightloss'], ['busy'], ['đậu nành'], 'KH01:80,RAU10:150,RAU03:80,RAU08:5', ['Nấu cơm gạo lứt (25 phút).', 'Đậu phụ cắt miếng, chiên vàng.', 'Xào cà chua làm sốt, cho đậu vào rim (5 phút).', 'Bày cơm, đậu sốt, rắc hành lá.']),
    R('R15', 'Rau muống xào tỏi', '🥬', 'D', 10, 90, 'chay', 'xào', ['veg', 'home'], [], [], 'RAU02:200,RAU11:10,KH03:10', ['Nhặt rau muống, rửa sạch, để ráo.', 'Phi tỏi thơm, cho rau vào xào lửa lớn (2 phút).', 'Nêm vừa ăn, tắt bếp ngay để rau giữ màu xanh.']),
    R('R16', 'Thịt kho trứng', '🥘', 'D', 50, 450, 'heo', 'kho', ['home'], [], ['trứng'], 'TH02:120,TH04:1,KH04:10,RAU12:20', ['Thịt cắt miếng vuông, ướp nước mắm, hành tây (15 phút).', 'Luộc trứng (8 phút), bóc vỏ.', 'Thắng màu, cho thịt vào đảo săn, thêm nước ngập thịt.', 'Cho trứng vào, kho lửa nhỏ đến khi nước sệt (30 phút).']),
    R('R17', 'Soba rau củ', '🍜', 'L', 20, 380, 'chay', 'trụng', ['veg', 'eatclean'], ['busy'], ['gluten'], 'KH08:80,RAU04:50,RAU17:60,RAU09:50,KH10:10', ['Luộc mì soba (5 phút), xả nước lạnh.', 'Trụng cà rốt, cải thìa, nấm.', 'Pha nước tương với chút nước ấm làm nước chấm.', 'Bày mì cùng rau củ, chấm hoặc trộn nước tương.']),
    R('R18', 'Gà hầm nấm cà rốt', '🍲', 'LD', 45, 300, 'ga', 'hầm', ['home', 'health'], ['pregnant', 'elder'], [], 'TH08:120,RAU09:60,RAU04:60,RAU18:5', ['Đùi gà chặt miếng, chần sơ với gừng.', 'Cho gà vào nồi với 800ml nước, hầm (25 phút).', 'Thêm cà rốt, nấm, hầm tiếp (10 phút).', 'Nêm vừa ăn.']),
    R('R19', 'Rau ngót thịt bằm', '🍲', 'LD', 15, 150, 'heo', 'canh', ['home', 'health'], ['pregnant', 'elder'], [], 'RAU21:100,TH02:40,RAU12:10', ['Rau ngót tuốt lá, vò nhẹ.', 'Xào thịt bằm với hành, thêm 600ml nước đun sôi.', 'Cho rau ngót vào nấu (3 phút), nêm vừa ăn.']),
    R('R20', 'Canh mồng tơi nấu tôm', '🍲', 'LD', 15, 140, 'tom', 'canh', ['home', 'health'], ['pregnant'], ['tôm'], 'RAU22:100,TH05:40', ['Tôm bóc vỏ, băm nhỏ, ướp chút muối.', 'Xào tôm, thêm 600ml nước đun sôi.', 'Cho mồng tơi vào (3 phút), nêm vừa ăn.']),
    R('R21', 'Tôm rim tỏi', '🦐', 'D', 20, 260, 'tom', 'rim', ['home'], [], ['tôm'], 'TH05:120,RAU11:10,KH04:5,RAU08:5', ['Tôm cắt râu, rửa sạch.', 'Phi tỏi vàng, cho tôm vào đảo đến khi đỏ.', 'Thêm nước mắm, chút đường, rim đến khi sệt (8 phút).', 'Rắc hành lá.']),
    R('R22', 'Bò xào ớt chuông', '🥩', 'LD', 20, 380, 'bo', 'xào', ['home', 'eatclean'], ['busy'], ['đậu nành'], 'TH06:100,RAU16:80,RAU12:40,RAU11:5,KH10:5', ['Bò thái mỏng, ướp tỏi, nước tương (10 phút).', 'Xào bò lửa lớn đến tái, gắp ra.', 'Xào ớt chuông, hành tây (2 phút), cho bò vào đảo đều.']),
    R('R23', 'Bò lúc lắc khoai tây', '🥩', 'D', 30, 480, 'bo', 'xào', ['home'], [], [], 'TH06:120,RAU20:100,RAU12:40,KH03:10', ['Khoai tây cắt que, chiên hoặc nướng vàng (15 phút).', 'Bò cắt hạt lựu, ướp tiêu tỏi.', 'Lắc bò trên chảo nóng (3 phút), thêm hành tây.', 'Bày cùng khoai tây.']),
    R('R24', 'Cá basa kho tộ', '🐟', 'D', 40, 320, 'ca', 'kho', ['home'], ['elder'], ['cá'], 'TH07:150,KH04:10,RAU08:5,RAU12:20', ['Cá cắt khúc, ướp nước mắm, hành (15 phút).', 'Xếp cá vào nồi đất, thêm chút nước.', 'Kho lửa nhỏ đến khi nước sệt lại (20 phút).', 'Rắc tiêu, hành lá.']),
    R('R25', 'Cá basa hấp', '🐟', 'LD', 25, 220, 'ca', 'hấp', ['eatclean', 'health', 'weightloss'], ['elder', 'pregnant'], ['cá'], 'TH07:150,RAU18:10,RAU08:10', ['Cá rửa sạch, khứa nhẹ, xếp vào đĩa.', 'Rải gừng thái sợi lên cá.', 'Hấp cách thủy (15 phút).', 'Rưới chút nước tương, rắc hành ngò.']),
    R('R26', 'Salad ức gà bơ', '🥗', 'L', 15, 340, 'ga', 'trộn', ['eatclean', 'weightloss'], ['busy'], [], 'TH01:100,RAU14:80,TR02:60,RAU13:50,RAU19:10', ['Luộc ức gà (12 phút), xé sợi.', 'Xà lách, dưa leo, bơ cắt miếng.', 'Trộn với nước cốt chanh, chút dầu ô liu, muối tiêu.']),
    R('R27', 'Salad đậu phụ dưa leo', '🥗', 'L', 10, 220, 'dau', 'trộn', ['veg', 'weightloss', 'eatclean'], ['busy'], ['đậu nành'], 'RAU10:100,RAU13:80,RAU14:60,KH10:5', ['Đậu phụ cắt hạt lựu, áp chảo vàng nhẹ.', 'Dưa leo, xà lách cắt nhỏ.', 'Trộn tất cả với nước tương và chút dầu mè.']),
    R('R28', 'Mì Ý sốt cà chua thịt bằm', '🍝', 'L', 30, 520, 'heo', 'sốt', ['home'], ['busy', 'baby'], ['gluten'], 'KH11:90,TH02:70,RAU03:120,RAU12:30,KH03:5', ['Luộc mì Ý (10 phút), trộn chút dầu ô liu.', 'Xào hành tây, thịt bằm cho săn.', 'Thêm cà chua băm, đun lửa nhỏ thành sốt (15 phút).', 'Rưới sốt lên mì.']),
    R('R29', 'Mì Ý rau củ dầu ô liu', '🍝', 'L', 20, 430, 'chay', 'xào', ['veg'], ['busy'], ['gluten'], 'KH11:90,RAU16:50,RAU09:50,RAU11:5,KH03:15', ['Luộc mì Ý (10 phút).', 'Phi tỏi với dầu ô liu, xào ớt chuông, nấm (3 phút).', 'Cho mì vào đảo đều, nêm muối tiêu.']),
    R('R30', 'Đùi gà nướng mật ong', '🍗', 'D', 45, 420, 'ga', 'nướng', ['home'], [], ['đậu nành'], 'TH08:180,KH05:10,RAU11:5,KH10:10', ['Ướp đùi gà với mật ong, tỏi, nước tương (20 phút).', 'Nướng 200°C, giữa chừng phết thêm sốt (25 phút).', 'Để nghỉ 5 phút rồi chặt miếng.']),
    R('R31', 'Đậu phụ sốt nấm', '🍄', 'D', 20, 230, 'dau', 'sốt', ['veg', 'health'], ['elder'], ['đậu nành'], 'RAU10:150,RAU09:80,KH10:10,RAU08:5', ['Đậu phụ cắt miếng, chiên vàng.', 'Xào nấm, thêm nước tương và chút nước.', 'Cho đậu vào rim (5 phút), rắc hành lá.']),
    R('R32', 'Canh chua cá basa', '🍲', 'LD', 30, 200, 'ca', 'canh', ['home', 'health'], [], ['cá'], 'TH07:100,RAU03:60,RAU08:5,RAU19:10', ['Cá cắt khúc, ướp chút muối.', 'Xào cà chua, thêm 700ml nước đun sôi.', 'Cho cá vào nấu chín (8 phút), nêm chua ngọt bằng chanh.', 'Rắc rau thơm.']),
    R('R33', 'Cơm chiên trứng rau củ', '🍳', 'L', 20, 450, 'trung', 'chiên', ['home'], ['busy', 'baby'], ['trứng'], 'KH09:100,TH04:1,RAU04:30,RAU15:1,RAU08:5', ['Nấu cơm từ trước, để nguội cho tơi.', 'Cà rốt, bắp tách hạt, hành lá cắt nhỏ.', 'Xào trứng tơi, cho rau củ và cơm vào đảo lửa lớn (5 phút).', 'Nêm vừa ăn.']),
    R('R34', 'Súp bí đỏ hạt điều', '🥣', 'LD', 30, 260, 'chay', 'nấu', ['veg', 'health'], ['baby', 'elder'], ['hạt'], 'RAU05:150,KH06:20,RAU12:20', ['Xào hành tây, thêm bí đỏ và 400ml nước, nấu mềm (20 phút).', 'Cho hạt điều vào, xay thật mịn.', 'Đun sôi lại, nêm vừa ăn.']),
    R('R35', 'Cải thìa xào tỏi', '🥬', 'D', 10, 90, 'chay', 'xào', ['veg', 'eatclean'], [], ['đậu nành'], 'RAU17:200,RAU11:5,KH10:5', ['Cải thìa chẻ đôi, rửa sạch.', 'Phi tỏi, cho cải vào xào lửa lớn (2 phút).', 'Thêm chút nước tương, đảo đều.']),
    R('R36', 'Trứng hấp thịt bằm', '🥚', 'D', 25, 280, 'trung', 'hấp', ['home'], ['baby', 'elder'], ['trứng'], 'TH04:1,TH02:50,RAU08:5', ['Đánh trứng với thịt bằm, hành lá, chút nước mắm.', 'Đổ vào bát, hấp cách thủy (15 phút).']),
    R('R37', 'Gà xào gừng', '🍗', 'LD', 20, 330, 'ga', 'xào', ['home'], [], [], 'TH08:130,RAU18:15,RAU12:30,KH04:5', ['Gà chặt miếng nhỏ, ướp nước mắm (10 phút).', 'Phi gừng, hành tây thơm.', 'Cho gà vào xào săn, đậy nắp om (8 phút).']),
    R('R38', 'Cá hồi nướng chanh và khoai lang nướng', '🐟', 'D', 30, 450, 'ca', 'nướng', ['eatclean', 'health'], ['pregnant'], ['cá'], 'TH03:120,RAU07:120,RAU19:15,KH03:5', ['Khoai lang cắt miếng, nướng 200°C (15 phút).', 'Cá hồi rưới chanh, dầu ô liu, muối tiêu.', 'Cho cá vào nướng cùng khoai (12 phút).']),
    R('R39', 'Canh đậu phụ cà chua', '🍲', 'LD', 15, 130, 'dau', 'canh', ['veg', 'home'], [], ['đậu nành'], 'RAU10:100,RAU03:80,RAU08:5', ['Cà chua cắt múi, xào mềm.', 'Thêm 600ml nước, đun sôi, cho đậu phụ cắt miếng vào (5 phút).', 'Nêm vừa ăn, rắc hành.']),
    R('R40', 'Bắp xào tôm', '🌽', 'LD', 15, 280, 'tom', 'xào', ['home'], ['baby'], ['tôm'], 'TH05:60,RAU15:1,RAU08:5', ['Tôm bóc vỏ, cắt hạt lựu. Bắp tách hạt.', 'Xào tôm đến khi đỏ, cho bắp vào đảo (4 phút).', 'Nêm vừa ăn, rắc hành lá.']),
  ];

  const customers = [
    { id: 'C001', name: 'Nguyễn Minh Anh', phone: '0901234567', email: 'minhanh@example.com', points: 1250, lifetime: 3420, joined: '2025-03-12', family: { people: 4, members: [{ role: 'Bố', age: 38 }, { role: 'Mẹ', age: 35 }, { role: 'Con', age: 7 }, { role: 'Con', age: 2 }], diet: 'eatclean', allergies: ['tôm'], budget: 1800000 } },
    { id: 'C002', name: 'Trần Thu Hà', phone: '0912345678', email: 'thuha@example.com', points: 640, lifetime: 1480, joined: '2025-08-02', family: { people: 2, members: [{ role: 'Tôi', age: 29 }, { role: 'Chồng', age: 31 }], diet: 'weightloss', allergies: [], budget: 900000 } },
    { id: 'C003', name: 'Lê Hoàng Nam', phone: '0987654321', email: 'hoangnam@example.com', points: 120, lifetime: 260, joined: '2026-10-20', family: { people: 1, members: [{ role: 'Tôi', age: 26 }], diet: 'home', allergies: [], budget: 600000 } },
    { id: 'C004', name: 'Phạm Ngọc Mai', phone: '0938111222', email: 'ngocmai@example.com', points: 4210, lifetime: 9800, joined: '2024-12-01', family: { people: 5, members: [{ role: 'Ông', age: 68 }, { role: 'Bà', age: 65 }, { role: 'Tôi', age: 40 }, { role: 'Chồng', age: 42 }, { role: 'Con', age: 12 }], diet: 'health', allergies: ['hạt'], budget: 2500000 } },
    { id: 'C005', name: 'Võ Thanh Tâm', phone: '0977333444', email: 'thanhtam@example.com', points: 80, lifetime: 80, joined: '2026-12-01', family: { people: 3, members: [{ role: 'Tôi', age: 30 }, { role: 'Vợ', age: 28 }, { role: 'Con', age: 1 }], diet: 'veg', allergies: [], budget: 1200000 } },
  ];

  const price = (sku) => products.find((p) => p.sku === sku).price;
  const O = (id, cid, daysAgo, items, recipesUsed, method, payStatus, deliveries, extra = {}) => {
    const c = customers.find((x) => x.id === cid);
    const its = items.split(',').map((x) => { const [sku, q] = x.split(':'); return { sku, qty: +q, price: price(sku) }; });
    const subtotal = its.reduce((s, i) => s + i.qty * i.price, 0);
    const ship = subtotal >= 500000 ? 0 : 25000;
    const total = subtotal + ship - (extra.discount || 0);
    return {
      id, customer: cid, name: c.name, phone: c.phone, address: extra.address || '25 Nguyễn Văn Hưởng, Thảo Điền, TP Thủ Đức',
      created: new Date(Date.now() - daysAgo * day).toISOString(), items: its, recipes: recipesUsed, type: recipesUsed.length ? 'menu' : 'single',
      subtotal, ship, discount: 0, pointsUsed: 0, total,
      pay: { method, status: payStatus, txn: method.toUpperCase().slice(0, 2) + id.slice(2), reconciled: payStatus === 'paid' && daysAgo > 2, gatewayAmount: total },
      vat: null, deliveries: deliveries.map((d, i) => ({ no: i + 1, date: iso(d[0]), slot: d[1], status: d[2], cancelled: false })),
      rating: null, returnReq: null, cancelled: false, log: [], ...extra,
    };
  };
  const orders = [
    O('OG10231', 'C001', 9, 'RAU05:1,TH02:1,RAU01:2,RAU09:1,KH02:1,TR01:1,KH05:1', ['R10', 'R11', 'R01'], 'momo', 'paid', [[-8, '08:00–10:00', 'delivered']], { rating: { stars: 5, text: 'Rau rất tươi, giao đúng giờ.' } }),
    O('OG10288', 'C001', 3, 'TH01:1,RAU17:2,TH08:2,RAU09:2,RAU04:1,TH07:1,RAU18:1,KH09:1,KH03:1', ['R26', 'R18', 'R25', 'R35'], 'vietqr', 'paid', [[-2, '08:00–10:00', 'delivered'], [1, '17:00–19:00', 'packing']]),
    O('OG10301', 'C001', 0, 'TR04:1,KH12:1,KH13:1', [], 'cod', 'cod_pending', [[1, '09:00–11:00', 'pending']]),
    O('OG10295', 'C002', 1, 'RAU14:2,RAU13:2,TH01:2,TR02:1,RAU19:1', ['R26', 'R27'], 'zalopay', 'paid', [[0, '17:00–19:00', 'shipping']]),
    O('OG10297', 'C004', 1, 'RAU05:2,TH07:2,RAU21:2,TH02:1,KH09:1,RAU18:1,KH04:1', ['R10', 'R25', 'R19', 'R24'], 'vnpay', 'paid', [[0, '09:00–11:00', 'shipping'], [3, '09:00–11:00', 'pending']], { address: '12 Lê Thánh Tôn, Quận 1, TP HCM' }),
    O('OG10299', 'C003', 0, 'KH08:1,RAU09:1,RAU04:1,CS01:1', [], 'card', 'paid', [[1, '17:00–19:00', 'pending']], { address: '88 Võ Văn Kiệt, Quận 5, TP HCM' }),
    O('OG10300', 'C005', 0, 'RAU10:3,RAU03:2,RAU01:2,KH01:1,RAU05:1', ['R14', 'R39', 'R11', 'R03'], 'shopeepay', 'paid', [[1, '08:00–10:00', 'pending'], [4, '08:00–10:00', 'pending']], { address: '5 Trần Não, TP Thủ Đức' }),
    O('OG10260', 'C002', 6, 'TH05:1,RAU22:2,RAU15:1', ['R20', 'R40'], 'momo', 'refunded', [[-5, '17:00–19:00', 'delivered']], { returnReq: { reason: 'Tôm không còn tươi khi nhận', photo: '', status: 'refunded', refundTo: 'wallet' } }),
  ];
  orders[4].pay.gatewayAmount = orders[4].total - 15000; // một giao dịch lệch để minh họa đối soát
  orders[3].vat = { company: 'Công ty TNHH Hà Linh', tax: '0312345678', email: 'ketoan@halinh.vn', sent: false };

  // Đơn giao trong hôm nay của tài khoản mẫu, để khách luôn có một đơn mở được trang Theo dõi GPS.
  orders.unshift(O('OG10298', 'C001', 1, 'RAU14:1,RAU13:1,TH04:1,TR01:1', [], 'momo', 'paid', [[0, '17:00–19:00', 'shipping']]));

  // Đánh giá khen mẫu cho mọi sản phẩm: ghép ngẫu nhiên (có hạt giống cố định, nên lần nào mở app cũng như nhau)
  // từ các câu dưới đây, không có hai đánh giá nào trùng nhau. {0} là tên sản phẩm (giữa câu thì viết thường chữ đầu). Bản tiếng Anh được thêm vào bảng dịch.
  const REVIEW_POOL = {
    veg: [
      ['{0} tươi rói, giao tới vẫn còn giòn như mới hái.', 'The {0} arrived crisp and fresh, as if just picked.'],
      ['{0} ăn ngọt tự nhiên, khác hẳn hàng ngoài chợ.', 'Such natural sweetness in the {0}, nothing like the market ones.'],
      ['Mua {0} ở đây mấy lần rồi, lần nào cũng đều tay, không bị dập.', 'I have bought the {0} here several times and the quality never slips, nothing bruised.'],
      ['{0} sạch sẽ, rửa sơ là chế biến được ngay.', 'The {0} came clean, a quick rinse and ready to cook.'],
      ['Để tủ lạnh gần một tuần mà {0} vẫn tươi.', 'Almost a week in the fridge and the {0} stayed fresh.'],
      ['{0} đóng gói gọn gàng, có ghi rõ nguồn gốc nông trại.', 'The {0} came neatly packed with the farm origin clearly labelled.'],
      ['{0} hàng loại một, đều và đẹp, không có quả hay cọng nào hỏng.', 'Top-grade {0}, even and good-looking, not a single bad piece.'],
      ['Nấu canh với {0} cả nhà khen ngọt nước.', 'I made soup with the {0} and the whole family loved how sweet the broth was.'],
      ['{0} thơm đúng mùi tự nhiên, ăn là biết hàng hữu cơ.', 'The natural aroma of the {0} says organic right away.'],
      ['Bé nhà mình vốn kén ăn mà ăn {0} hết sạch.', 'My picky little one finished all the {0}.'],
      ['{0} có tem chứng nhận rõ ràng, mua yên tâm.', 'Clear certification label on the {0}, so I buy with peace of mind.'],
      ['Giá {0} hợp lý so với chất lượng nhận được.', 'Fair price for {0} of this quality.'],
    ],
    meat: [
      ['{0} tươi, thớ thịt săn chắc, không có mùi lạ.', 'Fresh, firm {0} with no odd smell.'],
      ['{0} được đóng khay hút chân không, giao tới vẫn còn lạnh.', 'The {0} came vacuum-packed and still cold on arrival.'],
      ['Nấu {0} xong thịt ngọt, không ra nhiều nước như hàng chợ.', 'The cooked {0} turned out sweet and did not leak water like market meat.'],
      ['{0} sơ chế sạch sẽ, mình chỉ việc ướp rồi nấu.', 'The {0} came cleanly prepared, I just marinate and cook.'],
      ['{0} có tem truy xuất nguồn gốc, quét mã là thấy trang trại.', 'Traceability label on the {0}: scan it and you see the farm.'],
      ['Cả nhà khen {0} thơm và mềm, lần sau mua thêm.', 'The family loved how tender and tasty the {0} turned out, will buy more.'],
      ['{0} chia phần vừa đủ một bữa, rất tiện cho nhà ít người.', 'Each pack of {0} is just right for one meal, handy for a small household.'],
      ['Nhà có mẹ bầu nên mình chọn {0}, yên tâm hơn hẳn.', 'With a mum-to-be at home I chose the {0}, much more reassuring.'],
      ['{0} đúng trọng lượng, cân lại không thiếu gram nào.', 'Exact weight on the {0}, not a gram short when I checked.'],
      ['Ngăn đông vài hôm rồi rã đông {0} vẫn ngon như mới.', 'Frozen for a few days, the {0} still tasted great after thawing.'],
    ],
    dry: [
      ['{0} đóng gói kỹ, có zip bảo quản rất tiện.', 'The {0} came well packed with a handy resealable zip.'],
      ['{0} thơm, chất lượng ổn định qua nhiều lần mua.', 'Lovely aroma, and the {0} quality stays steady across orders.'],
      ['Dùng {0} được vài tháng, cả nhà đều thích.', 'We have used the {0} for a few months and everyone likes it.'],
      ['{0} có hạn dùng còn dài, ghi rõ ngày sản xuất.', 'Long shelf life on the {0}, production date clearly printed.'],
      ['{0} vị đậm đà tự nhiên, không bị gắt.', 'Rich, natural taste from the {0}, never harsh.'],
      ['Mua {0} làm quà biếu, người nhận khen bao bì đẹp.', 'I bought the {0} as a gift and they loved the packaging.'],
      ['{0} nguyên liệu sạch, đọc thành phần rất yên tâm.', 'Clean ingredients in the {0}, the label is reassuring to read.'],
      ['{0} giá tốt hơn siêu thị mà chất lượng ngang hàng nhập.', 'Paying less for the {0} than at the supermarket, and it matches imported quality.'],
      ['Từ ngày đổi sang {0} mình thấy bữa ăn ngon hơn hẳn.', 'Since switching to the {0} our meals taste noticeably better.'],
      ['{0} nấu nhanh, hợp cho nhà bận rộn như mình.', 'Ready in no time, the {0} saved many busy weeknights for us.'],
    ],
    care: [
      ['{0} mùi thảo mộc dễ chịu, không hắc.', 'Pleasant herbal scent from the {0}, not harsh at all.'],
      ['Dùng {0} không bị khô tay như loại hóa chất.', 'The {0} never dried out my hands like chemical products.'],
      ['{0} dùng tiết kiệm, một chai được khá lâu.', 'A little {0} goes a long way, one bottle lasts quite a while.'],
      ['Nhà có em bé nên mình chọn {0}, rất an tâm.', 'With a baby at home I chose the {0} and feel very reassured.'],
      ['{0} làm sạch tốt mà vẫn dịu nhẹ.', 'The {0} cleaned well while staying gentle.'],
      ['Da mình nhạy cảm mà dùng {0} không bị kích ứng.', 'My skin is sensitive but the {0} caused no irritation.'],
      ['{0} bao bì thân thiện môi trường, rất thích.', 'Love that the {0} comes in eco-friendly packaging.'],
      ['Đổi sang {0} được nửa năm, sẽ dùng lâu dài.', 'Switched to the {0} six months ago and will keep using it.'],
    ],
    // Câu thứ hai, dùng chung cho mọi sản phẩm
    any: [
      ['Giao hàng đúng khung giờ, shipper thân thiện.', 'Delivered right on time, friendly courier.'],
      ['Sẽ tiếp tục ủng hộ Organica.', 'Will keep supporting Organica.'],
      ['Đặt qua app rất nhanh, thanh toán tiện.', 'Ordering in the app is quick and payment is easy.'],
      ['Đóng gói cẩn thận, có túi giữ lạnh.', 'Carefully packed with an insulated bag.'],
      ['Đã giới thiệu cho mấy chị em cùng cơ quan.', 'Already recommended it to my coworkers.'],
      ['Rất đáng tiền, 10 điểm.', 'Totally worth it, 10 out of 10.'],
      ['Mua theo thực đơn tuần nên không bị thừa.', 'I buy by the weekly menu so nothing goes to waste.'],
      ['Nhân viên tư vấn nhiệt tình.', 'The staff were really helpful.'],
      ['Lần sau sẽ đặt số lượng nhiều hơn.', 'Next time I will order more.'],
      ['Hàng đúng như mô tả trên app.', 'Exactly as described in the app.'],
      ['Ông bà ở nhà cũng khen.', 'Even the grandparents approved.'],
      ['Mình đã thành khách quen ở đây.', 'I have become a regular here.'],
      ['Giao nhanh hơn mình nghĩ.', 'Delivered faster than I expected.'],
      ['Có cả gợi ý công thức nấu rất hay.', 'The recipe suggestions are a nice touch.'],
      ['Cảm ơn shop đã tặng kèm rau thơm.', 'Thanks for the free herbs.'],
      ['Yên tâm cho cả nhà dùng hằng ngày.', 'I am happy to use it for the family every day.'],
      ['Đổi trả cũng dễ nếu có vấn đề, nhưng mình chưa phải dùng tới.', 'Returns look easy too, though I have never needed one.'],
      ['Tích điểm đổi voucher cũng rất lời.', 'Collecting points for vouchers is a nice bonus.'],
    ],
  };
  const REVIEW_NAMES = {
    ho: ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương', 'Lý', 'Vũ', 'Phan', 'Trương'],
    dem: ['Thị', 'Văn', 'Minh', 'Ngọc', 'Thanh', 'Hồng', 'Quốc', 'Gia', 'Bảo', 'Thu', 'Đức', 'Khánh'],
    ten: ['An', 'Bình', 'Chi', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hiếu', 'Hùng', 'Huyền', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'My', 'Nhi', 'Phúc', 'Phương', 'Quân', 'Tâm', 'Thảo', 'Trang', 'Tú', 'Uyên', 'Vy', 'Yến', 'Sơn'],
  };
  const sampleReviews = (list) => {
    let seed = 20261219;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const used = new Map(); // số lần mỗi câu đã dùng: luôn chọn câu ít dùng nhất để rải đều
    const least = (pool, skip) => { const c = pool.filter((s) => !skip.includes(s)); const min = Math.min(...c.map((s) => used.get(s) || 0)); const s = pick(c.filter((x) => (used.get(x) || 0) === min)); used.set(s, min + 1); return s; };
    const texts = new Set(), names = new Set(), out = [];
    const en = window.I18N_EN || {};
    list.forEach((p) => {
      const pool = REVIEW_POOL[p.cat] || REVIEW_POOL.veg, taken = [];
      const nameEn = (en[p.name] || p.name).replace(/^(?!(?:Ly|Dak|Hoa|Da) )\w/, (c) => c.toLowerCase()); // giữa câu tiếng Anh: viết thường, trừ địa danh
      for (let i = 0; i < 3; i++) {
        let vi, eng, name;
        do {
          const a = least(pool, taken), b = least(REVIEW_POOL.any, taken);
          taken.push(a, b);
          const one = rnd() < 0.3; // một số đánh giá chỉ có một câu
          vi = a[0].replace('{0}', a[0].startsWith('{0}') ? p.name : p.name[0].toLowerCase() + p.name.slice(1)) + (one ? '' : ' ' + b[0]);
          eng = a[1].replace('{0}', nameEn) + (one ? '' : ' ' + b[1]);
        } while (texts.has(vi));
        do name = `${pick(REVIEW_NAMES.ho)} ${pick(REVIEW_NAMES.dem)} ${pick(REVIEW_NAMES.ten)}`; while (names.has(name));
        texts.add(vi); names.add(name); en[vi] = eng;
        out.push({ id: `V-${p.sku}-${i + 1}`, sku: p.sku, customer: name, stars: rnd() < 0.8 ? 5 : 4, text: vi, reply: '', hidden: false });
      }
    });
    return out;
  };

  window.SEED = {
    version: 7,
    products, recipes, customers, orders,
    vouchers: [
      { code: 'CHAOBAN', name: 'Giảm 15% đơn đầu tiên', type: 'percent', value: 15, max: 100000, min: 200000, rule: 'first', active: true, expires: iso(30) },
      { code: 'MENU50', name: 'Giảm 50.000đ cho đơn theo thực đơn tuần từ 500.000đ', type: 'amount', value: 50000, max: 50000, min: 500000, rule: 'menu', active: true, expires: iso(6) },
      { code: 'FREESHIP', name: 'Miễn phí giao hàng', type: 'ship', value: 0, max: 40000, min: 0, rule: 'all', active: true, expires: iso(2) },
      { code: 'VIPGOLD', name: 'Giảm 10% cho hạng Gold trở lên', type: 'percent', value: 10, max: 150000, min: 300000, rule: 'vip', active: true, expires: iso(20) },
    ],
    flash: { start: '10:00', end: '22:00', items: [{ sku: 'TR04', pct: 25 }, { sku: 'RAU14', pct: 30 }, { sku: 'RAU02', pct: 20 }, { sku: 'TR01', pct: 15 }] },
    // Banner trang chủ: bấm vào mở danh sách các SKU trong `skus`. Ảnh nằm ở assets/banners.
    banners: [
      { id: 'B1', title: 'Rau sạch Organica chuẩn quốc tế', sub: 'Từ trang trại hữu cơ chuẩn quốc tế', img: 'assets/banners/rau-sach.jpg', emoji: '🥬', color: '#2f6b3c', active: true,
        skus: ['RAU01', 'RAU02', 'RAU17', 'RAU14', 'RAU21', 'RAU22', 'RAU08', 'RAU06', 'RAU03', 'RAU04', 'RAU05', 'RAU13', 'RAU16', 'RAU15', 'RAU09', 'RAU07', 'RAU20', 'RAU12', 'RAU11', 'RAU18'] },
      { id: 'B2', title: 'Các sản phẩm nổi bật', sub: 'Mùa nào thức ấy: gạo, hạt, trà và mật ong hữu cơ', img: 'assets/banners/noi-bat.jpg', emoji: '🌾', color: '#7a9a7e', active: true,
        skus: ['KH09', 'KH01', 'KH06', 'KH12', 'KH07', 'KH05', 'KH14', 'KH02'] },
      { id: 'B3', title: 'Sản phẩm mới', sub: 'Tinh chọn từ những vùng đất nguyên sơ', img: 'assets/banners/san-pham-moi.jpg', emoji: '✨', color: '#8a6a4f', active: true,
        skus: ['KH07', 'TR03', 'RAU16', 'KH06', 'KH12', 'KH13', 'CS04'] },
    ],
    posts: [
      { id: 'P1', title: '5 cách bảo quản rau hữu cơ tươi lâu', status: 'published', date: iso(-5) },
      { id: 'P2', title: 'Thực đơn ăn dặm 7 ngày cho bé 8 tháng', status: 'published', date: iso(-12) },
      { id: 'P3', title: 'Chứng nhận USDA và EU Organic khác nhau thế nào?', status: 'draft', date: iso(0) },
    ],
    campaigns: [
      { id: 'N1', title: 'Cuối tuần rồi, lên thực đơn thôi!', body: 'Để AI gợi ý thực đơn tuần mới cho cả nhà trong 30 giây.', audience: 'Tất cả khách hàng', time: iso(-1) + ' 18:00', status: 'sent' },
      { id: 'N2', title: 'Flash Sale rau lá giảm 30%', body: 'Chỉ hôm nay, số lượng có hạn.', audience: 'Hạng Silver trở lên', time: iso(0) + ' 10:00', status: 'sent' },
      { id: 'N3', title: 'Món chay cho ngày rằm', body: 'Gợi ý 7 món chay từ nguyên liệu Organica.', audience: 'Chế độ ăn: chay', time: iso(3) + ' 08:00', status: 'scheduled' },
    ],
    autoNotifs: [
      { key: 'weekly', name: 'Nhắc lên thực đơn tuần mới (Chủ nhật 18:00)', on: true },
      { key: 'delivery', name: 'Nhắc trước mỗi đợt giao 1 giờ', on: true },
      { key: 'expiry', name: 'Nhắc hạn dùng thực phẩm tươi đã mua', on: true },
      { key: 'voucher', name: 'Nhắc voucher sắp hết hạn', on: true },
      { key: 'cart', name: 'Nhắc giỏ hàng bị bỏ quên sau 24 giờ', on: false },
    ],
    tickets: [
      { id: 'T501', customer: 'C002', orderId: 'OG10260', type: 'return', subject: 'Tôm không còn tươi', msg: 'Tôm có mùi lạ khi mở túi, mong được hoàn tiền.', photo: '', priority: 'high', status: 'resolved', created: iso(-5) },
      { id: 'T502', customer: 'C004', orderId: '', type: 'question', subject: 'Món cho người lớn tuổi bị tiểu đường', msg: 'Nhà có ông bị tiểu đường, nên chọn chế độ ăn nào trong app?', photo: '', priority: 'normal', status: 'new', created: iso(0) },
      { id: 'T503', customer: 'C001', orderId: 'OG10288', type: 'return', subject: 'Cải thìa bị dập', msg: 'Một túi cải thìa bị dập lá khi nhận.', photo: '', priority: 'normal', status: 'processing', created: iso(-1) },
    ],
    reviews: [
      { id: 'V1', sku: 'RAU05', customer: 'Nguyễn Minh Anh', stars: 5, text: 'Bí đỏ ngọt bùi, nấu cháo cho bé rất hợp.', reply: 'Cảm ơn chị đã tin dùng Organica!', hidden: false },
      { id: 'V2', sku: 'TH03', customer: 'Phạm Ngọc Mai', stars: 4, text: 'Cá hồi tươi, nhưng mong có gói nhỏ hơn.', reply: '', hidden: false },
      { id: 'V3', sku: 'RAU01', customer: 'Lê Hoàng Nam', stars: 5, text: 'Rau giòn, không bị héo.', reply: '', hidden: false },
      { id: 'V4', sku: 'TR02', customer: 'Khách ẩn danh', stars: 1, text: 'Quảng cáo link lạ www.mua-re.xyz', reply: '', hidden: false },
      { id: 'V5', sku: null, customer: 'Trần Thu Hà', stars: 3, text: 'Shipper giao trễ 30 phút so với khung giờ.', reply: '', hidden: false },
      ...sampleReviews(products),
    ],
    faq: [
      { q: 'Rau bị dập khi nhận thì làm sao?', a: 'Chụp ảnh và gửi yêu cầu đổi trả trong mục Đơn hàng trong vòng 24 giờ, Organica sẽ hoàn tiền hoặc giao bù.' },
      { q: 'Thực đơn tuần có tự trừ nguyên liệu tôi đã có không?', a: 'Có. Thêm nguyên liệu vào mục Tủ lạnh của tôi, AI sẽ ưu tiên dùng và không thêm chúng vào giỏ.' },
      { q: 'Chia đợt giao có tốn thêm phí không?', a: 'Đơn từ 500.000đ được miễn phí đợt giao đầu, mỗi đợt sau tính phí giao hàng lạnh theo cấu hình.' },
      { q: 'USDA Organic là gì?', a: 'Chứng nhận hữu cơ của Bộ Nông nghiệp Hoa Kỳ, yêu cầu không dùng phân bón và thuốc trừ sâu hóa học.' },
    ],
    stores: [
      { name: 'Organica Thảo Điền', city: 'TP HCM', addr: '25 Nguyễn Văn Hưởng, Thảo Điền, TP Thủ Đức', hours: '7:30–21:00', phone: '028 3744 1234' },
      { name: 'Organica Garden', city: 'TP HCM', addr: '180 Nguyễn Thị Minh Khai, Quận 3', hours: '7:30–21:30', phone: '028 3930 5678' },
      { name: 'Organica Võ Chí Công (nhượng quyền)', city: 'Hà Nội', addr: '117 Võ Chí Công, Tây Hồ', hours: '8:00–21:00', phone: '024 3718 9999' },
      { name: 'Organica Hạ Long', city: 'Hạ Long', addr: '20 Hạ Long, Bãi Cháy', hours: '8:00–20:30', phone: '0203 384 5555' },
    ],
    settings: {
      baseShip: 25000, chillFee: 15000, freeMin: 500000, otpLimit: 2000000,
      fastAreas: ['Quận 1', 'Quận 3', 'TP Thủ Đức', 'Bình Thạnh', 'Tây Hồ'],
      slots: ['07:00–09:00', '08:00–10:00', '09:00–11:00', '14:00–16:00', '17:00–19:00', '19:00–21:00'],
      integrations: [
        { name: 'MoMo', type: 'Cổng thanh toán', on: true }, { name: 'ZaloPay', type: 'Cổng thanh toán', on: true },
        { name: 'VNPay', type: 'Cổng thanh toán', on: true }, { name: 'ShopeePay', type: 'Cổng thanh toán', on: true },
        { name: 'VietQR', type: 'Chuyển khoản', on: true }, { name: 'Visa / Mastercard / JCB', type: 'Thẻ quốc tế', on: true },
        { name: 'SMS OTP (Brandname)', type: 'Xác thực', on: true }, { name: 'Giao hàng lạnh nội thành', type: 'Đối tác giao hàng', on: true },
        { name: 'Giao hàng liên tỉnh', type: 'Đối tác giao hàng', on: false },
      ],
    },
    membership: { perAmount: 10000, redeemValue: 100, tiers: [{ name: 'Member', min: 0 }, { name: 'Silver', min: 1000 }, { name: 'Gold', min: 3000 }, { name: 'Diamond', min: 8000 }] },
    audit: [
      { t: new Date(Date.now() - 2 * 36e5).toISOString(), user: 'linh.nguyen', role: 'Sản phẩm & Nội dung', action: 'Đổi giá Cà chua hữu cơ: 52.000đ → 55.000đ' },
      { t: new Date(Date.now() - 5 * 36e5).toISOString(), user: 'tuan.pham', role: 'Vận hành đơn', action: 'Cập nhật đơn OG10295: Đang soạn hàng → Đang giao' },
    ],
  };
})();
