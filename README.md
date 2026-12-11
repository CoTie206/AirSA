# AirSA

Hệ thống web phân tích dữ liệu tình trạng ghế trên các chuyến bay AirSA.

## Cấu trúc dự án
- `backend/`: Ứng dụng Flask và phần kết nối MongoDB.
- `backend/templates/`: Các trang giao diện HTML.
- `backend/static/`: Tệp CSS và JavaScript của giao diện.
- `mapreduce/`: Mã Java xử lý dữ liệu bằng Hadoop MapReduce.
- `database/`: Ghi chú về cấu trúc và truy vấn MongoDB.
- `data/`: Vị trí lưu dữ liệu cục bộ; không đưa dữ liệu đầy đủ hoặc riêng tư lên GitHub.

## Chạy ứng dụng mẫu
Mở PowerShell tại thư mục dự án và chạy:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
py backend\app.py
```

Sau đó mở http://127.0.0.1:5000 trên trình duyệt.

## Nhánh Git của nhóm
- `HOANGCONGTIEN` — Hoàng Công Tiến
- `VUHOANGANH` — Vũ Hoàng Anh
- `PHAMVANTHAI` — Phạm Văn Thái
- `NGHIEMVANTRONG` — Nghiêm Văn Trọng
- `main` — Nhánh chính của dự án

## Quy ước ngôn ngữ
Giao diện, nội dung hiển thị, tài liệu và chú thích trong mã nguồn của dự án sử dụng tiếng Việt. Tên kỹ thuật bắt buộc theo chuẩn của ngôn ngữ lập trình hoặc công cụ, chẳng hạn tên biến môi trường và tên thư viện, được giữ nguyên.
