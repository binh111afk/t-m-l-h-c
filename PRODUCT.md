# Web ôn Giáo dục học

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML/CSS/JavaScript tĩnh hoàn toàn, theo cấu trúc các web hiện có trong thư mục này. Không server, không API và không thêm thư viện khi chưa hỏi.

## Users

Người học ôn Giáo dục học theo chương hoặc đề tổng hợp, trên máy tính và điện thoại.

## Product Purpose

Tách bộ Giáo dục học trong Đề cộng đồng của Đề Rõ thành web độc lập. Chọn đáp án sẽ hiện đúng/sai và giải thích ngay.

## Capabilities and Constraints

- Nguồn đã kiểm: 5 chương, mỗi chương 200 câu, tổng 1.000 câu; giữ nguyên nội dung và đáp án nguồn.
- Mỗi đề 40 câu: 16 nhận biết, 14 thông hiểu, 10 vận dụng. Đề tổng hợp gồm 8 câu mỗi chương.
- Có chọn từng chương và đề tổng hợp; xáo câu và phương án giữ đúng ánh xạ đáp án.
- Giữ nguyên các web cũ. Bản mới dự kiến gdh-on-tap.html.
- Người dùng đã bỏ các ảnh thử; yêu cầu dùng trực tiếp style Đề Rõ, bỏ logo, bài cuộn liên tục, thẻ từng chương ở cuối trang và nút mở question map trên mobile.
- Giao diện tiếng Việt, responsive mobile, hiệu ứng mượt, tránh giao diện AI khuôn mẫu và chữ thừa.

## Evidence on Hand

Nguồn: src/data/gdh/index.ts và 5 file chuong-1.json đến chuong-5.json trong dự án Đề Rõ. gdh.html và các web Pháp luật đại cương trong thư mục này là tham chiếu về cấu trúc tĩnh và thao tác ôn tập, không buộc sao chép hình thức.

## Product Principles

- Câu hỏi và phương án là nội dung chính.
- Phản hồi đúng/sai kèm giải thích rõ ngay sau khi chọn.
- Dùng được bằng bàn phím và màn hình nhỏ.
- Không cần đăng nhập hoặc dịch vụ chạy nền.
