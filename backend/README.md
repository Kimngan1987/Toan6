# Backend Google Apps Script (Web App)

## 1. Cài đặt Script
1. Vào Google Sheet > **Extensions** > **Apps Script**.
2. Copy nội dung `backend/Code.js` vào file `Code.gs`.
3. Lưu lại (Ctrl + S).
4. Chạy hàm `setupDatabase` một lần để tạo bảng.

## 2. Deploy Web App (Quan trọng)
Để Frontend (React) có thể gọi được Script, bạn cần deploy dưới dạng Web App.

1. Tại giao diện Apps Script, nhấn nút **Deploy** (màu xanh dương) > **New deployment**.
2. Nhấn vào biểu tượng bánh răng (Select type) > chọn **Web app**.
3. Điền thông tin:
   - **Description**: LMS API v1
   - **Execute as**: **Me** (địa chỉ email của bạn - quan trọng để có quyền ghi vào sheet).
   - **Who has access**: **Anyone** (Bất kỳ ai - quan trọng để tránh lỗi CORS khi gọi từ trình duyệt khách).
4. Nhấn **Deploy**.
5. Copy **Web App URL** (có dạng `https://script.google.com/macros/s/.../exec`).

## 3. Kiểm tra API (Postman / Curl)
Thử gửi request POST tới URL vừa copy:

**URL**: `https://script.google.com/macros/s/XXX/exec`
**Method**: `POST`
**Body (JSON)**:
```json
{
    "action": "getList",
    "resource": "Users"
}
```

Nếu thành công, bạn sẽ nhận được JSON danh sách người dùng.

## 4. Kết nối với Frontend
Trong Frontend (File `.env` hoặc `src/core/config.ts`), hãy tạo biến `VITE_API_URL` và gán giá trị Web App URL vào đó.
Sau đó viết `GoogleDataProvider` để thay thế `MockProvider` hiện tại.
