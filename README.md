# Làng Khởi Nguyên — RPG 2D Online Demo

Bản mẫu học tập chạy trên trình duyệt, gồm:
- Bản đồ pixel 2D được vẽ bằng Phaser.
- Nhiều người chơi nhìn thấy nhau theo thời gian thực.
- Di chuyển bằng WASD hoặc phím mũi tên.
- Chat toàn thế giới.
- Máy chủ quyết định tọa độ nhân vật; trình duyệt chỉ gửi hướng di chuyển.

> Đây là bản demo nền tảng. Tài khoản, mật khẩu, cơ sở dữ liệu, quái vật, chiến đấu, nhiệm vụ, vật phẩm và lưu tiến trình chưa được triển khai.

## 1. Cài phần mềm

1. Cài Node.js bản LTS từ https://nodejs.org/en/download/.
2. Cài Visual Studio Code từ https://code.visualstudio.com/.
3. Giải nén thư mục dự án.

Kiểm tra Node.js và npm trong Terminal/CMD:

```bash
node -v
npm -v
```

## 2. Cài thư viện

Mở Terminal tại thư mục `rpg-web-online` và chạy:

```bash
npm install
```

## 3. Chạy máy chủ

```bash
npm start
```

Mở trình duyệt tại:

```text
http://localhost:3000
```

Nhập tên nhân vật và bấm **Vào thế giới**.

## 4. Thử nhiều người chơi trên cùng máy

1. Giữ cửa sổ game đầu tiên đang mở.
2. Mở tab mới hoặc cửa sổ ẩn danh.
3. Truy cập lại `http://localhost:3000`.
4. Nhập một tên khác và vào game.
5. Dùng WASD hoặc phím mũi tên ở mỗi cửa sổ. Hai nhân vật sẽ thấy nhau; thử gửi chat.

Mỗi tab là một kết nối người chơi riêng.

## 5. Tắt máy chủ

Quay lại cửa sổ Terminal đang chạy máy chủ và nhấn `Ctrl + C`.

## 6. Nếu gặp lỗi

- `node is not recognized`: cài Node.js, đóng và mở lại Terminal.
- `npm install` lỗi: kiểm tra Internet, thử chạy lại trong đúng thư mục có `package.json`.
- `EADDRINUSE` / cổng 3000 đang được dùng: tắt tiến trình cũ hoặc chạy `set PORT=3001 && npm start` trên CMD Windows.
- Trang trắng: nhấn `F12` → tab Console, kiểm tra lỗi tải Phaser CDN; cần Internet để tải Phaser.
- Không thấy người chơi khác: đảm bảo hai tab cùng mở đúng địa chỉ và cả hai đã bấm vào game.

## 7. Cấu trúc thư mục

```text
rpg-web-online/
├── package.json
├── server.js
├── README.md
└── public/
    ├── index.html
    ├── style.css
    └── game.js
```

## 8. Bước phát triển kế tiếp

1. Thêm sprite sheet nhân vật pixel có animation đi 4 hướng.
2. Thêm va chạm với cây, hồ và công trình.
3. Thêm quái vật/NPC và hệ thống chiến đấu.
4. Thêm cấp độ, EXP, kỹ năng, vật phẩm và túi đồ.
5. Thêm đăng ký/đăng nhập, mật khẩu băm và cơ sở dữ liệu.
6. Thêm bản đồ/khu vực, phòng chơi, lưu nhân vật và chống gian lận.
7. Triển khai lên VPS với HTTPS, giám sát và sao lưu.

## Công nghệ sử dụng

- Phaser 3.90.0 (được tải từ jsDelivr CDN trong `index.html`).
- Express 5.3.0.
- Socket.IO 4.8.4.
- Node.js LTS.

## 9. Đưa game lên Internet bằng Render (để có link công khai)

Bản mẫu này dùng Node.js + Socket.IO nên phải triển khai dưới dạng **Web Service**, không phải Static Site.

### A. Đưa mã nguồn lên GitHub

1. Tạo tài khoản tại https://github.com/ nếu chưa có.
2. Tạo repository mới, ví dụ `lang-khoi-nguyen-rpg`.
3. Chọn repository Public hoặc Private tùy bạn (Render có thể kết nối repository riêng nếu cấp quyền).
4. Đưa toàn bộ nội dung bên trong thư mục `rpg-web-online` lên repository. Phải thấy `package.json`, `server.js`, `render.yaml`, `.node-version` và thư mục `public` ở thư mục gốc của repository.

Có thể dùng GitHub Desktop nếu muốn thao tác bằng giao diện:
https://desktop.github.com/

### B. Triển khai trên Render

1. Tạo tài khoản tại https://render.com/.
2. Kết nối tài khoản GitHub với Render.
3. Chọn **New** → **Blueprint** (hoặc tạo **Web Service** từ repository).
4. Chọn repository `lang-khoi-nguyen-rpg` vừa tải lên.
5. Nếu dùng Blueprint, Render đọc cấu hình từ `render.yaml`. Xem lại cấu hình và tạo dịch vụ.
6. Nếu tạo Web Service thủ công, đặt:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/health`
   - Instance type: Free để thử nghiệm (nếu lựa chọn này còn được cung cấp trong tài khoản/khu vực).
7. Chờ trạng thái triển khai thành **Live**.
8. Mở địa chỉ `https://ten-dich-vu.onrender.com` mà Render cấp. Đây là link bạn gửi cho người khác.

### C. Kiểm tra bản online

1. Mở link Render vừa cấp bằng Chrome.
2. Mở cùng link trong Edge hoặc cửa sổ ẩn danh.
3. Nhập hai tên nhân vật khác nhau.
4. Kiểm tra hai nhân vật nhìn thấy nhau và chat được.
5. Mở thêm `https://ten-dich-vu.onrender.com/health`; nếu máy chủ ổn, kết quả JSON sẽ có `ok: true`.

### Lưu ý về gói miễn phí

Render Free phù hợp để thử nghiệm. Dịch vụ web miễn phí có thể tự ngủ sau 15 phút không có lưu lượng truy cập đến và thường cần khoảng một phút để khởi động lại khi có người truy cập. Hệ thống tệp của dịch vụ miễn phí là tạm thời. Bản demo hiện chưa lưu tài khoản/nhân vật vào cơ sở dữ liệu, nên không dùng bản này cho game thương mại hoặc dữ liệu người chơi thật.

Tài liệu chính thức:
- https://render.com/docs/deploy-node-express-app
- https://render.com/docs/websocket
- https://render.com/docs/free
