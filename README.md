# AirSA

Hệ thống web phân tích dữ liệu tình trạng ghế trên các chuyến bay AirSA.

## Cấu trúc dự án
- `backend/`: Ứng dụng Flask và các thao tác MongoDB.
- `backend/templates/`: Giao diện HTML.
- `backend/static/`: Tệp CSS và JavaScript.
- `mapreduce/`: Chương trình Java xử lý dữ liệu bằng Hadoop MapReduce.
- `database/`: Mô tả collection và truy vấn MongoDB.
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
- `HOANGCONGTIEN` — Hoàng Công Tiến, MongoDB.
- `VUHOANGANH` — Vũ Hoàng Anh, giao diện web.
- `PHAMVANTHAI` — Phạm Văn Thái, Hadoop MapReduce.
- `NGHIEMVANTRONG` — Nghiêm Văn Trọng, kết nối backend.
- `main` — Nhánh chính; thay đổi được gộp qua Pull Request sau khi có người duyệt.

## Quy ước ngôn ngữ
Giao diện, nội dung hiển thị, tài liệu và chú thích trong mã nguồn sử dụng tiếng Việt. Tên bắt buộc theo chuẩn của thư viện hoặc công cụ được giữ nguyên.
