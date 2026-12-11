"""API web AirSA: giao diện, MongoDB và kết quả Hadoop MapReduce."""

from __future__ import annotations

import logging
import re

from flask import Flask, jsonify, render_template, request
from pymongo.errors import PyMongoError

from db import (
    lay_collection,
    lay_ket_qua_mapreduce_moi_nhat,
    luu_ket_qua_mapreduce,
)
from mapreduce_service import MapReduceError, chay_mapreduce

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

TRUONG_LOC = ("hang_bay", "noi_di", "noi_den", "hang_ghe", "trang_thai")
TRUONG_BAN_GHI = (
    "chuyen_bay",
    "hang_bay",
    "noi_di",
    "noi_den",
    "trang_thai",
    "hang_ghe",
    "thang",
)


def _bo_loc_tu_request():
    """Chỉ đưa các trường được cho phép vào truy vấn MongoDB."""
    dieu_kien = [
        {truong: request.args.get(truong, "").strip()}
        for truong in TRUONG_LOC
        if request.args.get(truong, "").strip()
    ]
    q = request.args.get("q", "").strip()
    if q:
        if len(q) > 100:
            raise ValueError("Từ khóa tìm kiếm tối đa 100 ký tự.")
        dieu_kien.append({"chuyen_bay": {"$regex": re.escape(q), "$options": "i"}})
    if len(dieu_kien) == 1:
        return dieu_kien[0]
    if dieu_kien:
        return {"$and": dieu_kien}
    return {}


def _dem_nhom(collection, bo_loc, truong):
    pipeline = []
    if bo_loc:
        pipeline.append({"$match": bo_loc})
    pipeline.extend(
        [
            {"$group": {"_id": f"${truong}", "so_ban_ghi": {"$sum": 1}}},
            {"$sort": {"so_ban_ghi": -1, "_id": 1}},
        ]
    )
    return [
        {"gia_tri": dong["_id"], "so_ban_ghi": dong["so_ban_ghi"]}
        for dong in collection.aggregate(pipeline)
        if dong.get("_id") is not None
    ]


def _json_lan_chay(lan_chay):
    if lan_chay and hasattr(lan_chay.get("thoi_gian"), "isoformat"):
        lan_chay["thoi_gian"] = lan_chay["thoi_gian"].isoformat()
    return lan_chay


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "app": "AirSA"})


@app.get("/api/filters")
def filters():
    try:
        collection = lay_collection()
        ket_qua = {
            truong: sorted(
                (str(gia_tri) for gia_tri in collection.distinct(truong) if gia_tri not in (None, "")),
                key=str.casefold,
            )
            for truong in TRUONG_LOC
        }
        return jsonify(ket_qua)
    except PyMongoError:
        app.logger.exception("Không đọc được danh sách bộ lọc từ MongoDB")
        return jsonify({"loi": "Không kết nối được MongoDB."}), 503


@app.get("/api/stats")
def stats():
    try:
        bo_loc = _bo_loc_tu_request()
        collection = lay_collection()
        tuyen_pipeline = []
        if bo_loc:
            tuyen_pipeline.append({"$match": bo_loc})
        tuyen_pipeline.extend(
            [
                {
                    "$group": {
                        "_id": {"noi_di": "$noi_di", "noi_den": "$noi_den"},
                        "so_ban_ghi": {"$sum": 1},
                    }
                },
                {"$sort": {"so_ban_ghi": -1, "_id.noi_di": 1, "_id.noi_den": 1}},
                {"$limit": 8},
            ]
        )
        tuyen = [
            {
                "noi_di": dong["_id"]["noi_di"],
                "noi_den": dong["_id"]["noi_den"],
                "so_ban_ghi": dong["so_ban_ghi"],
            }
            for dong in collection.aggregate(tuyen_pipeline)
        ]
        return jsonify(
            {
                "tong": collection.count_documents(bo_loc),
                "trang_thai": _dem_nhom(collection, bo_loc, "trang_thai"),
                "hang_bay": _dem_nhom(collection, bo_loc, "hang_bay"),
                "hang_ghe": _dem_nhom(collection, bo_loc, "hang_ghe"),
                "tuyen": tuyen,
            }
        )
    except ValueError as loi:
        return jsonify({"loi": str(loi)}), 400
    except PyMongoError:
        app.logger.exception("Không đọc được thống kê từ MongoDB")
        return jsonify({"loi": "Không kết nối được MongoDB."}), 503


@app.get("/api/records")
def records():
    try:
        trang = int(request.args.get("trang", "1"))
        gioi_han = int(request.args.get("gioi_han", "15"))
        if trang < 1:
            raise ValueError("Số trang phải từ 1 trở lên.")
        if gioi_han < 1 or gioi_han > 100:
            raise ValueError("Giới hạn mỗi trang phải từ 1 đến 100.")
        bo_loc = _bo_loc_tu_request()
        collection = lay_collection()
        tong = collection.count_documents(bo_loc)
        du_lieu = list(
            collection.find(bo_loc, {"_id": 0, **{truong: 1 for truong in TRUONG_BAN_GHI}})
            .sort([("chuyen_bay", 1), ("_id", 1)])
            .skip((trang - 1) * gioi_han)
            .limit(gioi_han)
        )
        return jsonify(
            {"tong": tong, "trang": trang, "gioi_han": gioi_han, "du_lieu": du_lieu}
        )
    except ValueError as loi:
        return jsonify({"loi": str(loi)}), 400
    except PyMongoError:
        app.logger.exception("Không đọc được danh sách bản ghi từ MongoDB")
        return jsonify({"loi": "Không kết nối được MongoDB."}), 503


@app.get("/api/mapreduce/results")
def mapreduce_results():
    try:
        return jsonify(_json_lan_chay(lay_ket_qua_mapreduce_moi_nhat()) or {"ket_qua": []})
    except PyMongoError:
        app.logger.exception("Không đọc được kết quả MapReduce từ MongoDB")
        return jsonify({"loi": "Không kết nối được MongoDB."}), 503


@app.post("/api/mapreduce/run")
def mapreduce_run():
    try:
        lan_chay = chay_mapreduce()
        luu_ket_qua_mapreduce(lan_chay)
        return jsonify(_json_lan_chay(lan_chay)), 201
    except MapReduceError as loi:
        return jsonify({"loi": str(loi)}), 503
    except PyMongoError:
        app.logger.exception("Không lưu được kết quả MapReduce vào MongoDB")
        return jsonify({"loi": "Job đã chạy nhưng không lưu được kết quả vào MongoDB."}), 503


if __name__ == "__main__":
    app.run(debug=True)
