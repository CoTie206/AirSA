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
- Hadoop 3.5.0 đã cài và cấu hình client/HDFS để khớp với phiên bản khai báo trong `pom.xml`. Nếu dùng phiên bản khác, hãy đổi `hadoop.version` trong `pom.xml` cho trùng với cụm Hadoop.
- Tệp TSV có bảy trường theo thứ tự: `chuyen_bay`, `hang_bay`, `noi_di`, `noi_den`, `trang_thai`, `hang_ghe`, `thang`.

## Biên dịch

Chạy tại thư mục gốc repo:

```powershell
mvn -f mapreduce/pom.xml clean package
```

JAR được tạo ở `mapreduce/target/airsas-mapreduce-1.0.0.jar`.

## Chạy từ giao diện web

Backend chạy job trên ảnh chụp dữ liệu hiện có trong MongoDB; không cần tự xuất hoặc tải tệp TSV lên HDFS:

1. Tạo `backend/.env` từ `.env.example`. Đặt `HADOOP_HOME` trỏ tới thư mục Hadoop 3.5.0 có `bin/hadoop.cmd` trên Windows (ví dụ `C:/Hadoop`) và bảo đảm HDFS đang chạy.
2. Đảm bảo MongoDB có dữ liệu trong `AirSA.tinh_trang_ghe`.
3. Biên dịch JAR tại thư mục gốc dự án:

   ```powershell
   mvn -f mapreduce/pom.xml clean package
   ```

4. Đảm bảo máy đã khởi động HDFS và Flask. Mở trang AirSA, nhấn **Chạy phân tích MapReduce**.
5. Backend tạo TSV từ MongoDB, đưa tệp lên HDFS, chạy JAR với thư mục output riêng cho từng lần chạy, đọc các tệp `part-r-*`, rồi lưu kết quả vào `AirSA.ket_qua_mapreduce`.

Hadoop client dùng để biên dịch và Hadoop cluster cần tương thích. Có thể cấu hình `AIRSA_HADOOP_CMD`, `AIRSA_MAPREDUCE_JAR`, `AIRSA_HDFS_INPUT_ROOT`, `AIRSA_HDFS_OUTPUT_ROOT` và `AIRSA_MAPREDUCE_TIMEOUT` trong `backend/.env`. Mặc định job chờ tối đa 900 giây. Mỗi lần chạy tạo thư mục HDFS mới, không xóa output cũ.

## Chạy thủ công trên HDFS

Nếu muốn chạy riêng job để trình diễn MapReduce, tệp TSV phải có bảy cột theo thứ tự đã mô tả ở trên. Ví dụ:

```powershell
hadoop fs -mkdir -p /airsas/input
hadoop fs -put "data\9.airline_seat_may2026.txt" /airsas/input/
hadoop jar mapreduce/target/airsas-mapreduce-1.0.0.jar /airsas/input /airsas/output_may2026
hadoop fs -cat /airsas/output_may2026/part-r-00000
```

Thư mục output không được tồn tại trước khi chạy. Khi chạy lại thủ công, chọn tên output khác hoặc chủ động xóa đúng thư mục output cũ.

## Bộ đếm job

Job báo số dòng hợp lệ, dòng bình luận, dòng tiêu đề và dòng sai cấu trúc/tháng. Dòng sai bị bỏ qua thay vì làm job thất bại.

## Diễn giải kết quả

Mỗi kết quả có ba cột `chieu_phan_tich`, `gia_tri`, `so_ban_ghi`. Backend hiển thị số dòng được gom theo trạng thái, hãng bay, hạng ghế, tuyến hoặc tháng. Đây không phải số ghế vật lý hay số hành khách.
