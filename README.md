# Mẹ Hảo

Ứng dụng web cho gia đình, cài được lên màn hình chính của iPad, iPhone và Android.

- **Nghe nhạc:** danh sách bài hát, bấm để mở trong YouTube Music.
- **Hỏi AI:** mở trang riêng để bố mẹ hỏi bằng tài khoản Claude của mình.
- **Đánh giá:** ghi năm mục mỗi ngày, xem cả tuần.
- **Thành tích:** lưu theo năm học, kèm ảnh hoặc PDF giấy khen.
- **Sao lưu:** xuất và khôi phục toàn bộ dữ liệu bằng một tệp.

Dữ liệu chỉ nằm trong trình duyệt của từng máy, không gửi đi đâu.

## Chạy thử

Không cần cài gói hay build. Trong thư mục này chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000`.

## Đưa lên Vercel

Vào [vercel.com/new](https://vercel.com/new), chọn kho mã này, để Framework Preset là **Other** và bấm Deploy. Trên iPad, mở địa chỉ nhận được bằng Safari, chọn Chia sẻ, rồi "Thêm vào MH chính".

Danh sách mục đánh giá nằm ở đầu tệp `review.js`.
