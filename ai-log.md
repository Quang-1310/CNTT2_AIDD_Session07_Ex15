# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Viết spec cho quy tắc đụng vào dữ liệu đã có, làm theo plan và chứng minh không mất dữ liệu. | [Hỏi đáp](docs/trao-doi.md) gồm 6 câu, có đủ bốn điểm bắt buộc. Spec và plan có hai phiên bản. | So sánh `5be4838` với `fb58621`. Kiểm tra việc đổi từ ẩn lịch sang giữ lịch và hiển thị cảnh báo, thêm kiểm SQLite cũ và HTTP trực tiếp. |
| 2 | Sao chép starter. Thêm bảng bảo trì bằng migration bổ sung, API tạo/hủy và kiểm tra bảo trì trong giao dịch đặt, đổi giờ. Suy ra cảnh báo từ dữ liệu hiện tại. | Máy chủ tạo và hủy đợt, chặn hai thao tác ghi lịch khi có bảo trì. | Chạy kiểm thử API trên SQLite cũ có 4 dòng, gồm một dòng đã hủy, rồi so sánh toàn bộ dữ liệu. |
| 3 | Thêm tab **Bảo trì phòng** với danh sách đợt và xác nhận hủy. Thêm cảnh báo trên thẻ lịch, giữ nguyên tác vụ hủy lịch, hiển thị lỗi API trong biểu mẫu. | Giao diện tạo/hủy, lịch sử và cảnh báo trên lịch đã có. | Build, chạy Chrome và kiểm mã HTTP, trạng thái thẻ, tải lại trang và đặt lại sau hủy. |
| 4 | Ghi bảng trước/sau, ảnh và hướng dẫn chạy. | 7 ảnh PNG, bảng nghiệm thu và README. | Chạy lại `npm test`, `npm run build` và kiểm phạm vi file Git. |

## 2. Quyết định đã chốt

| Tình huống | Bạn chọn | Lý do |
|---|---|---|
| Ranh giới ngày | Tính cả hai đầu và cho đợt một ngày. | Khoảng ngày khớp với ngày người dùng đã chọn. |
| Lịch đã có | Giữ nguyên dữ liệu và ID. Trên UI, lịch còn hiệu lực vẫn hiện. | Người đặt cần biết cuộc họp bị ảnh hưởng mà vẫn có thể chủ động hủy. |
| Thông báo | Gắn cảnh báo trong **Lịch của tôi** và hiển thị lý do API khi lưu. | Thông tin đọc lại được từ SQLite sau khi tải trang. |
| Hủy đợt | Xác nhận rồi ghi thời điểm hủy, giữ đợt trong lịch sử. | Mở lại giờ trống và giữ nguyên lịch đặt cũ. |
| Đợt trùng ngày | Chặn hai đợt chưa hủy cùng phòng nếu có ngày chung. | Dễ xác định đợt nào đang chặn và việc hủy ảnh hưởng đến ngày nào. |

## 3. Một chỗ agent làm lệch, làm thiếu hoặc tự đoán

- Lệch gì · Bản nháp đề xuất ẩn lịch trong khoảng bảo trì.
- Phát hiện bằng cách nào · Khi duyệt câu hỏi “Người đặt biết bằng cách nào?”, phương án ẩn thẻ làm mất chỗ hiển thị cảnh báo trực tiếp.
- Đã xử lý và kiểm lại ra sao · Sửa spec trước khi viết mã để giữ thẻ và hiển thị cảnh báo. Bổ sung vào plan phép so sánh dữ liệu SQLite cũ, tải lại trang và khởi động lại API. Ảnh 01 và 05 xác nhận cùng một lịch vẫn hiện, đồng thời bộ test xác nhận từng trường trên cả bốn dòng gốc giữ nguyên.

## 4. Bảng kiểm trước và sau

Dữ liệu thử dùng cơ sở SQLite được tạo theo schema starter trước khi khởi động mã mới, có ba lịch đang hiệu lực và một lịch đã hủy. Bảo trì Phòng Sen từ **14/12/2026 đến 16/12/2026**. Test HTTP gọi máy chủ trực tiếp, test giao diện bấm bằng Chrome qua Playwright.

| Phép thử | Trước | Sau | Đạt? |
|---|---|---|---|
| Đặt mới đúng ngày bảo trì đầu tiên | Khung 16:00–17:00 ngày 14/12 ở Phòng Sen trống, chưa có đợt bảo trì. | Bấm đặt sau khi tạo đợt. Máy chủ trả 409, biểu mẫu hiện lỗi bảo trì, SQLite không thêm dòng. [Ảnh 03](evidence/03-chan-dat-ngay-dau.png) | Đạt · AC2 |
| Đổi giờ một lịch trong ngày bảo trì | ID 1, **Họp nhóm tuần**, 09:00–10:00, chưa có cảnh báo. [Ảnh 01](evidence/01-truoc-bao-tri.png) | Thử đổi sang 10:00–11:00. Máy chủ trả 409. Thẻ vẫn ghi 09:00–10:00, ID 1 còn nguyên. [Ảnh 04](evidence/04-chan-doi-gio.png) | Đạt · AC3 |
| Lịch đã có vẫn còn trong dữ liệu | SQLite cũ có ID 1, 2, 3, 4. ID 4 đã có thời điểm hủy. | So sánh từng cột, đủ 4 dòng y hệt sau migration, tạo đợt, thử thao tác bị chặn và hủy đợt. [Ca kiểm SQLite](app/test/maintenance.test.js) | Đạt · AC4 |
| Tải lại trang | Thẻ ID 1 có cảnh báo sau khi tạo đợt. | Tải lại rồi vào **Lịch của tôi**, vẫn có cảnh báo và giờ cũ. Khởi động lại API cũng trả cờ bảo trì bằng 1. [Ảnh 05](evidence/05-canh-bao-sau-tai-lai.png) | Đạt · AC5 |
| Ngày biên, một ngày và phạm vi phòng | Phòng Sen bảo trì 14–16/12. Phòng Mai vẫn có thể nhận lịch. | Các ngày 14, 15 và 16/12 đều bị chặn ở Phòng Sen. Đợt một ngày chặn đúng ngày. Phòng khác và ngày ngoài đợt đặt được. Ngày sai và đợt chồng cùng phòng bị từ chối. [Ảnh 02](evidence/02-tao-dot-bao-tri.png) | Đạt · AC1, AC2 |
| Hủy đợt rồi đặt lại | Đợt chưa hủy. Bấm **Giữ đợt bảo trì** thì vẫn còn hiệu lực. | Bấm **Xác nhận hủy đợt**, SQLite ghi thời điểm hủy. Cảnh báo biến mất, đặt lại 16:00–17:00 trả 201. Khung trùng lịch cũ vẫn bị từ chối, bốn dòng cũ vẫn giữ nguyên. [Ảnh 06](evidence/06-lich-su-sau-khi-huy.png) · [Ảnh 07](evidence/07-dat-lai-sau-khi-huy.png) | Đạt · AC6 |
| Người đặt chủ động hủy lịch khi đang bảo trì | Lịch thử còn hiệu lực và có cảnh báo. | Gọi API hủy trả 200. Dòng lịch vẫn nằm trong SQLite với `cancelled_at` và biến mất khỏi danh sách lịch hoạt động. [Ca kiểm SQLite](app/test/maintenance.test.js) | Đạt · AC5 |

Spec và plan được chốt ở commit `fb58621`, trước mã nguồn tính năng ở `84fe653`. Sáu nhóm kiểm thử API và bản build đều đạt.
