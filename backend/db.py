"""Các thao tác MongoDB cơ bản cho dữ liệu AirSA."""

from os import getenv
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv(Path(__file__).with_name('.env'))

_client = MongoClient(getenv('MONGODB_URI', 'mongodb://localhost:27017'))
_database = _client[getenv('MONGODB_DATABASE', 'AirSA')]
_collection = _database['tinh_trang_ghe']
_mapreduce_collection = _database['ket_qua_mapreduce']


def get_database():
    """Lấy database để backend sử dụng."""
    return _database

def lay_collection():
    """Lấy collection chứa các bản ghi tình trạng ghế."""
    return _collection


def them_nhieu_ban_ghi(danh_sach):
    """Thêm danh sách bản ghi; trả về số bản ghi đã thêm."""
    if not danh_sach:
        return 0
    return len(_collection.insert_many(danh_sach).inserted_ids)


def tim_ban_ghi(bo_loc=None):
    """Tìm bản ghi theo các trường lọc tùy chọn."""
    return list(_collection.find(bo_loc or {}, {'_id': 0}))


def dem_theo_trang_thai():
    """Đếm số bản ghi theo nhãn trạng thái."""
    pipeline = [
        {'$group': {'_id': '$trang_thai', 'so_ban_ghi': {'$sum': 1}}},
        {'$sort': {'_id': 1}},
    ]
    return [
        {'trang_thai': dong['_id'], 'so_ban_ghi': dong['so_ban_ghi']}
        for dong in _collection.aggregate(pipeline)
    ]


def luu_ket_qua_mapreduce(lan_chay):
    """Lưu một lần chạy và toàn bộ kết quả tổng hợp trong một tài liệu."""
    # PyMongo thêm _id trực tiếp vào dict được truyền vào; dùng bản sao để
    # đối tượng trả về từ API vẫn có thể tuần tự hóa thành JSON.
    _mapreduce_collection.insert_one(dict(lan_chay))


def lay_ket_qua_mapreduce_moi_nhat():
    """Lấy lần chạy MapReduce gần nhất để giao diện hiển thị."""
    return _mapreduce_collection.find_one(
        {},
        {'_id': 0},
        sort=[('thoi_gian', -1)],
    )


def dong_ket_noi():
    """Đóng kết nối MongoDB khi ứng dụng dừng."""
    _client.close()



