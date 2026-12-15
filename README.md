# Session 07 · Ex15 · Bảo trì phòng khi đã có lịch đặt

Tab **Bảo trì phòng** cho phép tạo và hủy một đợt cho từng phòng. Máy chủ chặn đặt mới và đổi giờ trong khoảng bảo trì, tính cả ngày đầu và ngày cuối. Lịch đã có vẫn giữ nguyên. Trong **Lịch của tôi**, các lịch trùng ngày bảo trì có cảnh báo.

## Chạy ứng dụng

Cần Node.js 22.13 trở lên. Từ thư mục `app/` chạy:

```sh
npm ci
npm run server
```

Trong terminal thứ hai, cũng từ `app/`, chạy `npm run dev` rồi mở [http://localhost:5190](http://localhost:5190).

## Thử luồng chính

1. Vào **Lịch của tôi**, mở lịch **Họp nhóm tuần** tại Phòng Sen lúc 09:00–10:00 ngày 14/12/2026.
2. Vào **Bảo trì phòng** và tạo đợt cho Phòng Sen từ 14/12/2026 đến 16/12/2026.
3. Thử đặt Phòng Sen lúc 16:00–17:00 ngày 14/12/2026. Quay lại **Lịch của tôi** và thử đổi giờ **Họp nhóm tuần**. Cả hai yêu cầu bị máy chủ từ chối.
4. Tải lại trang và mở **Lịch của tôi** để thấy cảnh báo còn hiện. Hủy đợt qua tab **Bảo trì phòng**, sau đó thử đặt lại khung 16:00–17:00.

Từ `app/`, chạy `npm test` để tái lập phép so sánh SQLite trước và sau trên cơ sở dữ liệu tạm có bốn dòng lịch. Chạy `npm run build` để build giao diện. Máy chủ sẽ tự bổ sung bảng bảo trì khi mở cơ sở dữ liệu starter đã có tại `app/server/data.db`.

## Hồ sơ bài nộp

- [Nhật ký và bảng kiểm trước/sau](ai-log.md)
- [Hỏi đáp](docs/trao-doi.md), [spec](docs/specs/room-maintenance.md) và [plan](docs/plans/room-maintenance.md)
- [Ảnh minh chứng trên Chrome](evidence/)
