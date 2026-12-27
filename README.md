# Galaxy

Ứng dụng web cho gia đình, cài được lên màn hình chính của iPad, iPhone và Android.

- **Nghe nhạc:** tìm bài trên YouTube, nghe thử, xác nhận đúng rồi lưu. Bấm để phát ngay trong ứng dụng bằng trình phát của YouTube, hết bài tự sang bài kế tiếp. Nút “Nghe nhiều bài” cho chọn các bài theo thứ tự muốn nghe.
- **Học tập:** xem video theo môn ngay trong ứng dụng, có phụ đề tiếng Việt. Hiện có môn Sinh học từ kênh Amoeba Sisters. Cần khóa YouTube API như phần tìm bài hát.
- **Đánh giá:** ghi năm mục mỗi ngày, xem cả tuần. Lưu chung giữa các máy qua Upstash Redis (biến `KV_REST_API_URL` và `KV_REST_API_TOKEN` do Vercel tự thêm khi nối database). Quên mã gia đình thì chạy `DEL galaxy:ma-gia-dinh` trong tab CLI của database rồi đặt lại; muốn ngắt mọi máy đã kết nối thì chạy thêm `DEL galaxy:the`.
- **Thành tích nổi bật:** tên, thành tích và ngày, mới nhất ở trên.
- **Giải trí:** video kênh Dr. Binocs, mỗi lượt xem 5 phút rồi nghỉ 60 phút. Đổi hai số này ở đầu `fun-view.js`.
- **Sao lưu (đã ẩn khỏi menu):** mở thẳng địa chỉ `#sao-luu` để xuất và khôi phục toàn bộ dữ liệu bằng một tệp.

Dữ liệu chỉ nằm trong trình duyệt của từng máy. Khi tìm bài hát, chỉ câu tìm được gửi tới YouTube.

## Chạy thử

Không cần cài gói hay build. Trong thư mục này chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000`.

## Đưa lên Vercel

Vào [vercel.com/new](https://vercel.com/new), chọn kho mã này, để Framework Preset là **Other** và bấm Deploy. Mỗi lần đẩy mã lên nhánh `main`, Vercel tự cập nhật https://galaxy-gia-dinh.vercel.app. Hai địa chỉ của ứng dụng nằm ở mục `alias` trong `vercel.json`. Giữ địa chỉ cũ `me-hao.vercel.app` cho tới khi mọi máy đã chuyển dữ liệu, vì dữ liệu lưu theo địa chỉ trang.

## Cài lên iPad, iPhone

Mở https://galaxy-gia-dinh.vercel.app bằng Safari, chọn Chia sẻ, rồi "Thêm vào MH chính".

Hoặc mở https://galaxy-gia-dinh.vercel.app/galaxy.mobileconfig bằng Safari, chọn Cho phép, rồi vào Cài đặt > Đã tải về hồ sơ > Cài đặt. Tệp này chỉ thêm biểu tượng vào màn hình chính. Gỡ trong Cài đặt > Cài đặt chung > Quản lý VPN & Thiết bị.

## Bật tìm bài hát

`api/tim-bai.js` cần khóa YouTube Data API. YouTube cho [100 lượt tìm mỗi ngày](https://developers.google.com/youtube/v3/determine_quota_cost), mỗi bài tìm tốn 2 lượt (nhóm YouTube và nhóm YouTube Music), nên được khoảng 50 lần tìm mỗi ngày.

1. Tạo dự án trong [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com) và bật YouTube Data API v3.
2. Tạo khóa API, giới hạn khóa chỉ dùng cho YouTube Data API v3.
3. Trong Vercel, thêm biến môi trường `YOUTUBE_API_KEY` rồi deploy lại. Không ghi khóa vào mã nguồn.

Khi chưa có khóa, vẫn thêm bài được bằng cách dán link YouTube.

Danh sách mục đánh giá nằm ở đầu tệp `review.js`.

## Máy của trẻ bị chặn YouTube

Nhạc và video phát qua `youtube-nocookie.com`, không cần mở `youtube.com`. Chỉ cần cho phép `youtube-nocookie.com` và `googlevideo.com`. Mã nằm trong `embed.js`.

Database của phần Đánh giá: cài Upstash Redis từ Vercel Marketplace, nối với dự án, rồi deploy lại để ứng dụng nhận biến môi trường. Máy đầu tiên mở mục Đánh giá sẽ đặt mã gia đình.
