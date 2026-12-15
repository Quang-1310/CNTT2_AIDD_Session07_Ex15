# Spec bảo trì phòng · Bản đã duyệt

Người dùng khai báo và hủy đợt trong tab **Bảo trì phòng**. Đây là ứng dụng mô phỏng, mọi người dùng cùng giao diện, không thêm đăng nhập hay phân quyền.

| Mã | Tình huống | Kết quả nghiệm thu |
|---|---|---|
| AC1 | Tạo hoặc hủy một đợt | Mỗi đợt áp dụng cả ngày cho một phòng, tính cả ngày đầu và ngày cuối, cho phép đợt một ngày. Nhập ngày ISO hợp lệ và ngày đầu ≤ ngày cuối. Phòng không tồn tại trả 404. Hai đợt chưa hủy cùng phòng có bất kỳ ngày chung nào trả 409. Hai đợt ở hai phòng khác nhau được trùng ngày. |
| AC2 | Đặt phòng khi có bảo trì | Máy chủ trả 409 nếu ngày đặt nằm trong đợt chưa hủy của phòng. Ngày đầu, giữa, cuối và đợt một ngày đều bị chặn. Ngoài khoảng hoặc phòng khác vẫn áp dụng các quy tắc đặt lịch sẵn có. |
| AC3 | Đổi giờ lịch đã có trong ngày bảo trì | Máy chủ trả 409, giữ nguyên dòng lịch và ID do luồng đổi giờ chỉ thay giờ trong ngày hiện tại. Ngoài khoảng vẫn đổi giờ theo quy tắc gốc. |
| AC4 | Dữ liệu đã có | Khởi động trên SQLite cũ bằng thay đổi schema bổ sung. Khi tạo hoặc hủy đợt, không xóa, cập nhật hay nhân bản lịch đặt. Lịch cũ còn hiệu lực, vẫn hiển thị và vẫn giữ chỗ nếu người đặt chưa chủ động hủy. |
| AC5 | Người đặt được báo | Trong **Lịch của tôi**, thẻ có cảnh báo tiếng Việt khi phòng bảo trì đúng ngày và người dùng vẫn có thể hủy lịch theo luồng xác nhận cũ. Biểu mẫu đặt và đổi giờ hiển thị lỗi máy chủ. Tải lại trang hoặc khởi động lại máy chủ vẫn đọc đúng trạng thái từ SQLite. |
| AC6 | Hủy bảo trì | Hỏi xác nhận. Ghi `cancelled_at` trên đợt và vẫn hiển thị trong lịch sử. Khi tải lại lịch, bỏ cảnh báo do đợt đó; giờ trống đặt được trở lại, lịch cũ vẫn giữ chỗ như trước. Hủy lại hoặc hủy ID lạ trả 404. |

## Hợp đồng API

- `GET /api/maintenance` trả danh sách đợt kèm phòng, ngày đầu, ngày cuối và thời điểm hủy nếu có.
- `POST /api/maintenance` nhận `roomId`, `startDate`, `endDate`; trả 201 khi tạo và 400 khi dữ liệu sai.
- `PATCH /api/maintenance/:id/cancel` trả 200 khi hủy.
- `GET /api/bookings` bổ sung cờ `underMaintenance` (0 hoặc 1). `POST /api/bookings` và `PATCH /api/bookings/:id/reschedule` kiểm tra trạng thái bảo trì trong cùng giao dịch ghi. Các lỗi hiển thị bằng tiếng Việt.
