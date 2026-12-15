# Plan bảo trì phòng · Bản đã duyệt

| Task | Việc cần làm | Tự kiểm trước khi sang bước sau |
|---|---|---|
| 1 | Sao chép starter. Thêm bảng bảo trì bằng migration bổ sung, API tạo/hủy và kiểm tra bảo trì trong giao dịch đặt, đổi giờ. Suy ra cảnh báo từ dữ liệu hiện tại. | Khởi động trên bản SQLite cũ đã có lịch. Đối chiếu từng dòng và ID. Gọi trực tiếp API để kiểm ngày đầu, giữa, cuối, phòng khác, đổi giờ, hủy, khởi động lại. |
| 2 | Thêm tab **Bảo trì phòng** với danh sách đợt và xác nhận hủy. Thêm cảnh báo trên thẻ lịch, giữ nguyên tác vụ hủy lịch, hiển thị lỗi API trong biểu mẫu. | Build và thực hiện trên Chrome với ba lịch cũ. Chụp màn hình trước, sau và sau khi tải lại. |
| 3 | Ghi bảng trước/sau, ảnh và hướng dẫn chạy. | Chạy lại bộ kiểm thử và kiểm tra lịch sử commit, nội dung báo cáo và ảnh. |

## Sửa sau duyệt

- Spec nháp dự định ẩn lịch trong thời gian bảo trì. Bản chốt giữ lịch trên UI và trong SQLite, dùng cảnh báo suy ra từ đợt bảo trì.
- Plan nháp chỉ thử một lượt đặt mới. Bản chốt thêm tệp SQLite cũ, gọi HTTP trực tiếp, kiểm hai biên và đổi giờ, so sánh dữ liệu, khởi động lại API và kiểm chứng hủy đợt.
