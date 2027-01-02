# Organica – Ứng dụng di động (bản mô phỏng)

Mô phỏng ứng dụng Organica theo **Chapter 4** của đề án nhóm 9: một giao diện cho **khách hàng** (Bảng 6) và một giao diện cho **nhân viên** (Bảng 7).
Trên máy tính, bên trái là khung điện thoại, bên phải là mô tả chi tiết của chức năng đang mở. Trên điện thoại, app chiếm toàn màn hình, bấm nút ⓘ để xem mô tả.

## Chạy trên máy

Cách 1: mở thẳng file `index.html` bằng trình duyệt.

Cách 2 (localhost):

```bash
npx serve .
# hoặc
python -m http.server 8000
```

rồi mở `http://localhost:3000` (hoặc `http://localhost:8000`).

Các file JS/CSS được gắn `?v=45` trong 3 file HTML để trình duyệt không dùng bản cũ đã lưu. Khi sửa JS hoặc CSS, tăng số này (ví dụ `?v=46`) ở cả 3 file HTML.

## Tài khoản thử

- Khách hàng: bấm **Đăng nhập** (đã điền sẵn) hoặc Face ID. Các tài khoản mẫu khác dùng chung mật khẩu `organica123`. Mã OTP: `123456`.
- Nhân viên: chọn vai trò, bấm **Đăng nhập** (đã điền sẵn), mã OTP: `123456`.

App không có máy chủ nên mật khẩu và quyền chỉ được kiểm tra trong trình duyệt. Người biết kỹ thuật vẫn xem và sửa được dữ liệu trên máy của mình, vì vậy đừng nhập mật khẩu thật.

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `index.html` | Trang chọn vai trò |
| `customer.html`, `js/customer.js` | Giao diện khách hàng, trợ lý AI gợi ý thực đơn |
| `staff.html`, `js/staff.js` | Giao diện nhân viên, phân quyền theo vai trò |
| `js/core.js` | Điều hướng, khung điện thoại, bảng mô tả, lưu dữ liệu |
| `js/data.js` | Dữ liệu mặc định: sản phẩm, công thức, đơn mẫu, voucher... |
| `js/i18n.js`, `js/i18n-en.js` | Nút đổi ngôn ngữ (cờ Việt Nam / Anh) và bảng dịch Việt → Anh |
| `css/style.css` | Giao diện |
| `assets/products/` | Ảnh sản phẩm, đặt tên theo mã SKU, ví dụ `RAU05.jpg` |
| `assets/payments/` | Logo phương thức thanh toán |
| `assets/recipes/` | Ảnh món ăn, đặt tên theo mã món, ví dụ `R01.jpg` |
| `assets/categories/` | Ảnh danh mục ở trang chủ: `veg.jpg`, `meat.jpg`, `dry.jpg`, `care.jpg` |
| `assets/banners/` | 3 banner trang chủ; sản phẩm mở ra khi bấm banner nằm ở `banners[].skus` trong `js/data.js` |
| `assets/brand/logo.png` | Logo Organica ở màn hình đăng nhập |

## Sửa sản phẩm và ảnh không cần code

1. Mở giao diện nhân viên (vai trò Super Admin hoặc Sản phẩm & Nội dung), vào **Sản phẩm**, sửa thông tin hoặc tải ảnh lên.
2. Thay đổi lưu trong trình duyệt và hiện ngay ở giao diện khách hàng.
3. Để mọi người cùng thấy: đăng nhập vai trò Super Admin, vào **Cấu hình hệ thống > Dữ liệu của app > Xuất data.js**, chép đè file vừa tải vào thư mục `js/`, rồi đẩy lên GitHub.

## Logo thanh toán

Logo ZaloPay, VietQR, Visa, Mastercard, JCB đã có (lấy từ Wikimedia Commons). Logo còn thiếu thì app hiện tên thay thế; muốn có logo, đặt file vào `assets/payments/` với đúng tên:
`momo.png`, `vnpay.png`, `shopeepay.png`, `napas.png`.

## "AI" gợi ý thực đơn

Là bộ chấm điểm chạy ngay trong trình duyệt (không cần máy chủ hay khóa API): đọc hồ sơ gia đình, nguyên liệu có sẵn, dị ứng, ngân sách, rồi chọn món đa dạng, ưu tiên món dùng chung nguyên liệu (Zero-Waste).

Trợ lý thực đơn và chatbot Hỗ trợ dùng chung một bộ hiểu câu (`AI.reply` trong `js/customer.js`):

- Nhận ý định: chào hỏi, hỏi giá/tồn kho, đơn hàng, cửa hàng, voucher, nấu từ tủ lạnh, lên thực đơn nhiều ngày, câu tư vấn, gợi ý món; câu ngắn như "không ăn cá" được ghép với câu trước.
- Đọc đúng dấu ("tôi", "tối" không bị hiểu thành tỏi; "bố" không thành bò) và câu phủ định ("ko ăn tôm" là loại tôm, không phải thêm tôm vào tủ lạnh).
- Kho câu trả lời `js/kb.js`: hơn 500 câu cho trẻ em, người lớn tuổi, mẹ bầu, ăn kiêng, ăn chay, bệnh mạn tính, người bận rộn, mua hàng. Mỗi dòng có dạng `nhóm|câu hỏi mẫu|câu trả lời|bộ lọc món`; thêm câu mới chỉ cần thêm một dòng.
- Món gợi ý và thực đơn tuần nằm trong **ngân sách mỗi tuần** ở Hồ sơ gia đình (chia cho 21 bữa và số người); thực đơn được đổi bớt món đắt nếu tiền mua theo gói vượt ngân sách.
- Câu trả lời trong kho viết bằng tiếng Việt; khi chọn English, phần khung câu trả lời được dịch, nội dung tư vấn giữ tiếng Việt.

## Blog

Hai nút **Organica News** (`blogs/news`) và **Nutrition Blogs** (`blogs/an-huu-co`) ở cuối trang chủ của khách lấy 50 bài mới nhất trực tiếp từ nguồn `.atom` của organica.vn nên cần có mạng. Website chặn nhúng cả trang, vì vậy app tự hiện danh sách và trang đọc bài. Thêm blog khác: thêm một dòng vào `BLOGS` trong `js/customer.js`.

## Kiểm tra dữ liệu

```bash
node tests/check-data.js
node tests/check-chatbot.js
node tests/check-points.js
node tests/check-gifts.js
node tests/check-migrate.js
node tests/check-notifs.js
node tests/check-deliveries.js
node tests/check-refunds.js
node tests/check-safety.js
node tests/check-accounts.js
```

## Tiếng Việt / English

Bấm cờ 🇻🇳 / 🇬🇧 ở góc trang (hoặc trong Cài đặt của khách, Tài khoản của nhân viên) để đổi ngôn ngữ; lựa chọn được nhớ trong trình duyệt.
App vẫn viết bằng tiếng Việt, bản tiếng Anh dịch chữ hiển thị theo bảng `js/i18n-en.js`. Thêm chữ mới vào app thì thêm một dòng vào bảng này
(chỗ thay đổi như số, tên viết là `{0}`, `{1}`), rồi chạy `node tests/check-i18n.js`. Chữ chưa có trong bảng sẽ giữ tiếng Việt.
Trợ lý AI và chatbot chỉ hiểu câu gõ bằng tiếng Việt.
