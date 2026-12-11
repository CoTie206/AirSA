# Hadoop MapReduce cho AirSA

Module này chạy job MapReduce trên tệp TSV tình trạng chuyến bay, bỏ qua dòng chú thích/tiêu đề và đếm bản ghi theo năm chiều:

- `trang_thai`
- `hang_bay`
- `hang_ghe`
- `tuyen_bay` (`noi_di -> noi_den`)
- `thang`

Mỗi dòng kết quả có ba cột TSV: `chieu_phan_tich`, `gia_tri`, `so_ban_ghi`. Ví dụ: `hang_bay<TAB>Vietnam Airlines<TAB>24`. Đây là số dòng dữ liệu, không phải số ghế vật lý hoặc số hành khách; tệp nguồn không có các trường đó.

## Yêu cầu

- JDK 17
- Maven 3.8 trở lên
- Hadoop 3.5.x đã cài và cấu hình client/HDFS; Hadoop phiên bản cluster phải tương thích với Hadoop client dùng lúc biên dịch.
- Tệp TSV có bảy trường theo thứ tự: `chuyen_bay`, `hang_bay`, `noi_di`, `noi_den`, `trang_thai`, `hang_ghe`, `thang`.

## Biên dịch

Chạy tại thư mục gốc repo:

```powershell
mvn -f mapreduce/pom.xml clean package
```

JAR được tạo ở `mapreduce/target/airsas-mapreduce-1.0.0.jar`.

## Chạy trên HDFS

Ví dụ nếu tệp nằm tại `D:\Download\9.airline_seat_may2026.txt`:

```powershell
hadoop fs -mkdir -p /airsas/input
hadoop fs -put D:\Download\9.airline_seat_may2026.txt /airsas/input/
hadoop jar mapreduce/target/airsas-mapreduce-1.0.0.jar /airsas/input /airsas/output_may2026
hadoop fs -cat /airsas/output_may2026/part-r-00000
```

Thư mục output không được tồn tại trước khi chạy. Nếu cần chạy lại, chọn tên output mới hoặc chủ động xóa đúng thư mục kết quả cũ bằng `hadoop fs -rm -r /airsas/output_may2026`.

## Bộ đếm job

Job báo số dòng hợp lệ, dòng bình luận, dòng tiêu đề và dòng sai cấu trúc/tháng. Dòng sai bị bỏ qua thay vì làm job thất bại.

## Kết nối với dashboard

Job này là phần xử lý phân tán độc lập. Dashboard hiện đọc và tổng hợp dữ liệu từ MongoDB qua API backend. Để hiển thị trực tiếp kết quả Hadoop, cần một bước nạp output MapReduce vào MongoDB hoặc một API đọc HDFS; module này không tự ghi vào MongoDB.
