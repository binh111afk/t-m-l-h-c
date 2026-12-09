# Giao diện Giáo dục học

Người dùng chọn ngày 09/12/2026: dùng trực tiếp phong cách Đề Rõ, không dùng 3 ảnh thử. Bỏ logo Đề Rõ, đầu trang chỉ ghi Giáo dục học.

- Font Be Vietnam Pro đóng gói nội bộ; token lấy từ src/index.css của Đề Rõ.
- Nền #f7f8f7, mặt trắng, chữ #14181c, nhấn #b4532a. Nút, badge, phương án đáp án theo ui.tsx và Quiz.tsx.
- Một trang cuộn liên tục 40 câu, đúng/sai và giải thích tại câu vừa chọn. Nộp bài mở popup kết quả có điểm, số đúng/sai/chưa làm, Xem lại bài và Làm đề mới.
- Desktop: bài bên trái, map bám cuộn bên phải.
- Mobile: thanh cố định cuối màn hình với nút Danh sách câu mở dialog; chọn số để cuộn đến câu đó.
- Cuối trang có 5 thẻ làm riêng từng chương và nút làm đề tổng hợp. Thẻ chỉ ghi 40 câu, không ghi kích thước ngân hàng. Không có chân trang.
- Web HTML/CSS/JS tĩnh, mở file HTML trực tiếp được; không server, API, CDN hay thư viện mới.
- Các ảnh trong .impeccable/mocks chỉ là phương án đã bị bỏ, không phải bản thiết kế được duyệt.
