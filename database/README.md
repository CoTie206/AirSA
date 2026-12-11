# Cơ sở dữ liệu MongoDB

## Bộ sưu tập (collection)
Dự án lưu dữ liệu trong bộ sưu tập (collection) `tinh_trang_ghe` thuộc cơ sở dữ liệu `AirSA`.

Mỗi tài liệu tương ứng với một dòng dữ liệu trong tệp TSV, gồm các trường:

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `chuyen_bay` | Chuỗi | Mã chuyến bay |
| `hang_bay` | Chuỗi | Hãng bay |
| `noi_di` | Chuỗi | Mã sân bay đi |
| `noi_den` | Chuỗi | Mã sân bay đến |
| `trang_thai` | Chuỗi | Nhãn trạng thái trong dữ liệu |
| `hang_ghe` | Chuỗi | Hạng ghế |
| `thang` | Số nguyên | Tháng dữ liệu |

Không dùng riêng `chuyen_bay` làm khóa duy nhất vì mã chuyến có thể lặp. Tệp không có mã ghế hoặc thời điểm cập nhật, nên dữ liệu không xác định ghế vật lý hay trạng thái mới nhất.

## Nạp dữ liệu
Script `backend/import_data.py` đọc tệp `D:\Download\9.airline_seat_may2026.txt`, bỏ qua dòng chú thích và dòng sai cấu trúc, rồi nạp bản ghi vào MongoDB. Nếu collection đã có dữ liệu, script dừng để tránh nhập trùng.

Mở PowerShell tại thư mục dự án và chạy:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
py backend\import_data.py
```

Nếu tệp dữ liệu nằm ở nơi khác, sửa biến `DUONG_DAN_TEP` trong `backend/import_data.py`.

## Xem dữ liệu bằng MongoDB Compass
Kết nối tới URI `mongodb://localhost:27017`, sau đó mở cơ sở dữ liệu `AirSA` và bộ sưu tập `tinh_trang_ghe`. Để dùng MongoDB Atlas, đặt URI do Atlas cung cấp vào `backend/.env`.

## Kết nối ứng dụng
Tạo `backend/.env` từ `backend/.env.example` nếu chưa có, rồi điền URI MongoDB của nhóm:

```text
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=AirSA
```

Không đưa tệp `.env` chứa thông tin kết nối thật lên GitHub.

## Các thao tác trong `backend/db.py`
- `get_database()`: lấy cơ sở dữ liệu để backend sử dụng.
- `lay_collection()`: lấy bộ sưu tập dữ liệu ghế.
- `them_nhieu_ban_ghi(danh_sach)`: thêm nhiều tài liệu.
- `tim_ban_ghi(bo_loc)`: tìm tài liệu theo bộ lọc MongoDB.
- `dem_theo_trang_thai()`: đếm bản ghi theo trạng thái.
- `dong_ket_noi()`: đóng kết nối khi ứng dụng dừng.

Ví dụ truy vấn trực tiếp trong MongoDB:

```javascript
db.tinh_trang_ghe.find({ hang_bay: "Bamboo" })

db.tinh_trang_ghe.aggregate([
  { $group: { _id: "$trang_thai", so_ban_ghi: { $sum: 1 } } },
  { $sort: { _id: 1 } }
])
```

Các thống kê MapReduce thuộc phần xử lý dữ liệu; MongoDB đảm nhiệm lưu trữ và truy vấn dữ liệu ứng dụng.
