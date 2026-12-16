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

## Tài khoản thử

- Khách hàng: bấm **Đăng nhập** (đã điền sẵn) hoặc Face ID. Mã OTP: `123456`.
- Nhân viên: chọn vai trò, bấm **Đăng nhập**, mã OTP: `123456`.

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `index.html` | Trang chọn vai trò |
| `customer.html`, `js/customer.js` | Giao diện khách hàng, trợ lý AI gợi ý thực đơn |
| `staff.html`, `js/staff.js` | Giao diện nhân viên, phân quyền theo vai trò |
| `js/core.js` | Điều hướng, khung điện thoại, bảng mô tả, lưu dữ liệu |
| `js/data.js` | Dữ liệu mặc định: sản phẩm, công thức, đơn mẫu, voucher... |
| `css/style.css` | Giao diện |
| `assets/products/` | Ảnh sản phẩm, đặt tên theo mã SKU, ví dụ `RAU05.jpg` |
| `assets/payments/` | Logo phương thức thanh toán |
| `assets/categories/` | Ảnh danh mục ở trang chủ: `fresh.jpg`, `dry.jpg`, `care.jpg` |
| `assets/brand/logo.png` | Logo Organica ở màn hình đăng nhập |

## Sửa sản phẩm và ảnh không cần code

1. Mở giao diện nhân viên (vai trò Super Admin hoặc Sản phẩm & Nội dung), vào **Sản phẩm**, sửa thông tin hoặc tải ảnh lên.
2. Thay đổi lưu trong trình duyệt và hiện ngay ở giao diện khách hàng.
3. Để mọi người cùng thấy: vào **Cấu hình hệ thống > Dữ liệu của app > Xuất data.js**, chép đè file vừa tải vào thư mục `js/`, rồi đẩy lên GitHub.

## Logo thanh toán

Logo ZaloPay, VietQR, Visa, Mastercard, JCB đã có (lấy từ Wikimedia Commons). Logo còn thiếu thì app hiện tên thay thế; muốn có logo, đặt file vào `assets/payments/` với đúng tên:
`momo.png`, `vnpay.png`, `shopeepay.png`, `napas.png`.

## "AI" gợi ý thực đơn

Là bộ chấm điểm chạy ngay trong trình duyệt (không cần máy chủ hay khóa API): đọc hồ sơ gia đình, nguyên liệu có sẵn, dị ứng, ngân sách, rồi chọn món đa dạng, ưu tiên món dùng chung nguyên liệu (Zero-Waste).

## Kiểm tra dữ liệu

```bash
node tests/check-data.js
```
