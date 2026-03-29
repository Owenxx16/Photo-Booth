# Photo Booth (Node.js + React)

Project đã được dựng theo mô hình fullstack:

- Backend: Node.js + Express
- Frontend: React + Vite

## Cấu trúc thư mục

- `server/`: API Node.js
- `client/`: giao diện React

## Tính năng hiện có

- Mở webcam trực tiếp
- Chụp session tối đa 10 ảnh, chọn 4/6 ảnh để in template
- Đổi camera trước/sau
- Áp hiệu ứng ảnh
- Có flash, shutter sound, auto chụp có tạm dừng/tiếp tục/dừng
- Logo/brand + QR download + paper texture trên strip
- Lưu ảnh bền vững ở backend (folder `server/data/uploads`) + metadata `server/data/photos.json`
- Session token đơn giản để tách dữ liệu giữa người dùng
- Rate limit upload để tránh spam API
- Export toàn bộ ảnh của session thành file ZIP

## Cách chạy

> Camera hoạt động ổn nhất trên `localhost` hoặc `https`.

### 1) Cài dependency

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 1.1) Tạo file .env

- Backend: copy [server/.env.example](server/.env.example) -> `server/.env`
- Frontend: copy [client/.env.example](client/.env.example) -> `client/.env`

Giá trị local nên để:

- `server/.env`: `PORT=4000`, `CORS_ORIGIN=http://localhost:5173`
- `client/.env`: `VITE_API_PORT=4000`

### 2) Chạy cả backend + frontend

```bash
npm run dev
```

### 3) Mở ứng dụng

- Frontend: http://localhost:5173
- Backend health check: http://localhost:4000/api/health

## Scripts hữu ích

- Chạy riêng backend: `npm run dev:server`
- Chạy riêng frontend: `npm run dev:client`
- Build frontend: `npm run build`
- Chạy backend ở mode production: `npm run start`

## API chính

- `GET /api/health`
- `POST /api/session`
- `GET /api/photos`
- `POST /api/photos`
- `DELETE /api/photos/:id`
- `GET /api/photos/export`

## Nếu bị trùng cổng

- Backend mặc định chạy ở cổng `4000`.
- Frontend proxy qua cổng theo biến `VITE_API_PORT` (mặc định `4000`).

Bạn có thể đổi cổng backend bằng biến môi trường `PORT`, đồng thời đặt `VITE_API_PORT` cùng giá trị để frontend gọi đúng API.

## Gợi ý deploy nhanh (để bạn bè test)

- Frontend: Vercel hoặc Netlify
- Backend: Render hoặc Railway

### Cấu hình env khi deploy

- Backend (`server`)
  - `PORT=4000` (hoặc để platform set)
  - `CORS_ORIGIN=https://<frontend-domain>`
  - `RATE_LIMIT_WINDOW_MS=600000`
  - `RATE_LIMIT_MAX_UPLOADS=30`

- Frontend (`client`)
  - `VITE_API_BASE_URL=https://<backend-domain>`

> Lưu ý: nếu deploy backend dạng ephemeral filesystem, ảnh lưu local có thể mất khi restart. Khi cần production ổn định, nên chuyển ảnh qua object storage (S3/Cloudinary/Azure Blob).
