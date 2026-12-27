# Mẹ Hảo

Ứng dụng web cho gia đình, cài được lên màn hình chính của iPad, iPhone và Android.

- **Nghe nhạc:** tìm bài trên YouTube, nghe thử, xác nhận đúng rồi lưu. Bấm để phát ngay trong ứng dụng bằng trình phát của YouTube, hết bài tự sang bài kế tiếp.
- **Hỏi AI:** mở trang riêng để bố mẹ hỏi bằng tài khoản Claude của mình.
- **Đánh giá:** ghi năm mục mỗi ngày, xem cả tuần.
- **Thành tích:** lưu theo năm học, kèm ảnh hoặc PDF giấy khen.
- **Sao lưu:** xuất và khôi phục toàn bộ dữ liệu bằng một tệp.

Dữ liệu chỉ nằm trong trình duyệt của từng máy. Khi tìm bài hát, chỉ câu tìm được gửi tới YouTube.

## Chạy thử

Không cần cài gói hay build. Trong thư mục này chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000`.

## Đưa lên Vercel

Vào [vercel.com/new](https://vercel.com/new), chọn kho mã này, để Framework Preset là **Other** và bấm Deploy. Trên iPad, mở địa chỉ nhận được bằng Safari, chọn Chia sẻ, rồi "Thêm vào MH chính".

## Bật tìm bài hát

`api/tim-bai.js` cần khóa YouTube Data API. YouTube cho [100 lượt tìm mỗi ngày](https://developers.google.com/youtube/v3/determine_quota_cost).

1. Tạo dự án trong [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com) và bật YouTube Data API v3.
2. Tạo khóa API, giới hạn khóa chỉ dùng cho YouTube Data API v3.
3. Trong Vercel, thêm biến môi trường `YOUTUBE_API_KEY` rồi deploy lại. Không ghi khóa vào mã nguồn.

Khi chưa có khóa, vẫn thêm bài được bằng cách dán link YouTube.

Danh sách mục đánh giá nằm ở đầu tệp `review.js`.
