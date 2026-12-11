# Cơ sở dữ liệu MongoDB

## Bộ sưu tập (collection)
Dự án lưu dữ liệu trong bộ sưu tập (collection) `tinh_trang_ghe` thuộc database `AirSA`.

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

Không dùng riêng `chuyen_bay` làm khóa duy nhất vì mã chuyến có thể lặp. Dữ liệu cũng không có mã ghế hoặc thời điểm cập nhật, nên không dùng để xác định ghế vật lý hay trạng thái mới nhất.

## Kết nối
Tạo tệp `backend/.env` từ `backend/.env.example`, sau đó điền URI MongoDB của nhóm:

```text
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=AirSA
```

Không đưa tệp `.env` chứa thông tin kết nối thật lên GitHub.

## Các thao tác trong `backend/db.py`
- `get_database()`: lấy database để backend sử dụng.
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

Các thống kê phức tạp và xử lý dữ liệu lớn thuộc phần Hadoop MapReduce; MongoDB đảm nhiệm lưu trữ và truy vấn dữ liệu của ứng dụng.


