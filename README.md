# AirSA

Hệ thống phân tích dữ liệu tình trạng ghế trên các chuyến bay, sử dụng MongoDB để lưu trữ và Hadoop MapReduce để tổng hợp dữ liệu.

## Thành phần dự án

- `backend/`: ứng dụng Flask, thao tác MongoDB và script nạp dữ liệu.
- `backend/templates/`, `backend/static/`: giao diện HTML, CSS và JavaScript.
- `database/`: mô tả cấu trúc dữ liệu MongoDB và truy vấn mẫu.
- `data/9.airline_seat_may2026.txt`: bộ dữ liệu TSV dùng trong bài.
- `mapreduce/`: chương trình Java Hadoop MapReduce và hướng dẫn chạy.

Mỗi dòng dữ liệu có bảy trường: mã chuyến bay, hãng bay, nơi đi, nơi đến, trạng thái, hạng ghế và tháng.

## Chạy ứng dụng Flask và nạp dữ liệu

Cần cài Python và khởi động MongoDB Server trước. Mở PowerShell tại thư mục dự án rồi chạy:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
py backend\import_data.py
py backend\app.py
```

Mở `http://127.0.0.1:5000` để xem giao diện. Script nhập dữ liệu dừng nếu collection đã có bản ghi để tránh nạp trùng.

MongoDB mặc định kết nối tại `mongodb://localhost:27017`, database `AirSA`, collection `tinh_trang_ghe`. Có thể xem dữ liệu bằng MongoDB Compass với cùng URI.

## Chạy Hadoop MapReduce

Cần JDK 17 trở lên, Maven và Hadoop 3.5.0 đã cấu hình HDFS. Tạo `backend/.env` từ mẫu và điền `HADOOP_HOME` theo đường dẫn Hadoop trên máy. Hướng dẫn biên dịch và chạy job nằm trong [`mapreduce/README.md`](mapreduce/README.md).

## Nhánh Git của nhóm
- `HOANGCONGTIEN` — Hoàng Công Tiến, MongoDB.
- `VUHOANGANH` — Vũ Hoàng Anh, giao diện web.
- `PHAMVANTHAI` — Phạm Văn Thái, Hadoop MapReduce.
- `NGHIEMVANTRONG` — Nghiêm Văn Trọng, kết nối backend.
- `main` — Nhánh chính; thay đổi được gộp qua Pull Request sau khi có người duyệt.

