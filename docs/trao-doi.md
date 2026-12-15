# Hỏi đáp và duyệt trước khi làm

Phiên tự hỏi đáp do Codex thực hiện theo đề bài. Các lựa chọn dưới đây được dùng cho bản demo.

| Câu hỏi | Phương án | Quyết định |
|---|---|---|
| Ngày đầu và cuối có tính không? | Tính cả hai / chỉ tính ngày ở giữa | Tính cả hai theo ngày lịch. Cùng một ngày tạo được đợt một ngày. |
| Xử lý lịch đã có thế nào? | Hủy mềm, ẩn / giữ nguyên và gắn cảnh báo | Giữ nguyên ID, giờ và trạng thái. Hiển thị lịch, cho chủ động hủy theo luồng cũ. |
| Người đặt biết bằng cách nào? | Email / cảnh báo trong ứng dụng | Cảnh báo ở **Lịch của tôi**; biểu mẫu đặt mới và đổi giờ nhận lý do từ máy chủ. |
| Hủy đợt bảo trì thì sao? | Xóa bản ghi / lưu thời điểm hủy | Xác nhận trước, lưu thời điểm hủy. Cảnh báo hết khi tải lại dữ liệu. Khung giờ trống mở lại, lịch đặt cũ vẫn giữ chỗ. |
| Ai tạo và hủy? | Tạo vai trò quản trị / để thao tác trong bản demo | Dùng tab **Bảo trì phòng** chung, đúng yêu cầu không phân quyền. |
| Cho hai đợt chạm cùng ngày trong cùng phòng không? | Gộp đợt / lưu chồng / từ chối | Từ chối đợt chồng ngày đang hiệu lực để hủy đợt và hiểu trạng thái phòng rõ ràng. Phòng khác được trùng ngày. |

Đối chiếu đề bài với bản nháp cho thấy việc ẩn lịch làm người đặt khó biết lịch nào bị ảnh hưởng. Bản đã duyệt đổi sang giữ nguyên thẻ và cảnh báo, đồng thời yêu cầu phép thử trên SQLite đã có lịch.
