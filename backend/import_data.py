"""Nạp dữ liệu TSV tháng 5/2026 vào MongoDB AirSA."""

import csv
from pathlib import Path

from db import lay_collection

DUONG_DAN_TEP = Path(__file__).resolve().parents[1] / "data" / "9.airline_seat_may2026.txt"
TEN_TRUONG = [
    'chuyen_bay',
    'hang_bay',
    'noi_di',
    'noi_den',
    'trang_thai',
    'hang_ghe',
    'thang',
]


def doc_du_lieu():
    """Đọc các dòng TSV đủ bảy trường và bỏ qua dòng chú thích."""
    du_lieu = []
    so_dong_loi = 0

    with DUONG_DAN_TEP.open('r', encoding='utf-8-sig', newline='') as tep:
        for dong in csv.reader(tep, delimiter='\t'):
            if not dong or not any(gia_tri.strip() for gia_tri in dong):
                continue
            if dong[0].lstrip().startswith('#'):
                continue
            if len(dong) != len(TEN_TRUONG):
                so_dong_loi += 1
                continue

            ban_ghi = dict(zip(TEN_TRUONG, (gia_tri.strip() for gia_tri in dong)))
            try:
                ban_ghi['thang'] = int(ban_ghi['thang'])
            except ValueError:
                # Bỏ qua dòng tiêu đề hoặc tháng không hợp lệ.
                so_dong_loi += 1
                continue

            if not 1 <= ban_ghi['thang'] <= 12:
                so_dong_loi += 1
                continue
            du_lieu.append(ban_ghi)

    return du_lieu, so_dong_loi


def main():
    if not DUONG_DAN_TEP.is_file():
        raise FileNotFoundError(f'Không tìm thấy tệp dữ liệu: {DUONG_DAN_TEP}')

    collection = lay_collection()
    if collection.count_documents({}) > 0:
        print('Collection đã có dữ liệu; dừng để tránh nhập trùng.')
        print('Nếu muốn nạp lại, hãy xóa collection tinh_trang_ghe trong Compass trước.')
        return

    du_lieu, so_dong_loi = doc_du_lieu()
    if not du_lieu:
        print('Không tìm thấy dòng TSV hợp lệ để nhập.')
        return

    ket_qua = collection.insert_many(du_lieu)
    print(f'Đã nhập {len(ket_qua.inserted_ids)} bản ghi vào AirSA.tinh_trang_ghe.')
    print(f'Số dòng bị bỏ qua do sai cấu trúc hoặc tháng không hợp lệ: {so_dong_loi}.')


if __name__ == '__main__':
    main()
