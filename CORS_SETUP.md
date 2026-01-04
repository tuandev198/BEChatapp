# CORS Configuration Guide

## Vấn đề

Khi deploy frontend lên Vercel và backend lên Render/Railway, bạn sẽ gặp lỗi CORS vì:
- Backend chỉ cho phép requests từ `localhost:5173`
- Frontend đang chạy trên domain khác (Vercel)

## Giải pháp

### 1. Cập nhật Environment Variables trên Render/Railway

Thêm hoặc cập nhật biến môi trường `FRONTEND_URL`:

```
FRONTEND_URL=https://hukuchat.vercel.app
```

Hoặc nếu muốn cho phép nhiều origins (development + production):

```
FRONTEND_URL=https://hukuchat.vercel.app,http://localhost:5173
```

### 2. Restart Backend Service

Sau khi cập nhật environment variables:
- Vào Render/Railway dashboard
- Restart service để áp dụng thay đổi

### 3. Kiểm tra CORS Headers

Backend đã được cấu hình để:
- ✅ Cho phép multiple origins
- ✅ Cho phép credentials (cookies, auth headers)
- ✅ Cho phép các methods: GET, POST, PUT, DELETE, OPTIONS
- ✅ Cho phép headers: Content-Type, Authorization

### 4. Test CORS

Sau khi restart, test bằng cách:
1. Mở browser console trên Vercel app
2. Thử đăng ký/đăng nhập
3. Kiểm tra Network tab - không còn lỗi CORS

## Troubleshooting

### Vẫn bị lỗi CORS sau khi cập nhật

1. **Kiểm tra Environment Variable**:
   - Đảm bảo `FRONTEND_URL` đã được set đúng
   - Không có khoảng trắng thừa
   - URL phải có `https://` hoặc `http://`

2. **Kiểm tra Backend Logs**:
   - Xem logs trên Render/Railway
   - Tìm lỗi liên quan đến CORS

3. **Clear Browser Cache**:
   - Hard refresh: `Ctrl+Shift+R` (Windows) hoặc `Cmd+Shift+R` (Mac)

4. **Kiểm tra Preflight Request**:
   - Mở Network tab
   - Tìm OPTIONS request
   - Kiểm tra response headers có `Access-Control-Allow-Origin` không

### Cho phép tất cả origins (Chỉ dùng cho development)

⚠️ **KHÔNG NÊN** dùng trong production:

```javascript
origin: '*'
```

Thay vào đó, luôn specify exact origins.

## Code đã được cập nhật

File `backend/server.js` đã được cập nhật để:
- Hỗ trợ multiple origins
- Tự động allow localhost trong development
- Xử lý preflight requests (OPTIONS)

