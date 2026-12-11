"""Chạy Hadoop MapReduce và đọc kết quả TSV từ HDFS."""

from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
import uuid
import csv
from datetime import datetime, timezone
from pathlib import Path

from db import lay_collection


class MapReduceError(RuntimeError):
    """Lỗi cấu hình hoặc thực thi job MapReduce."""


PROJECT_ROOT = Path(__file__).resolve().parents[1]


def _hadoop_command():
    configured = os.getenv("AIRSA_HADOOP_CMD", "").strip()
    if configured:
        if Path(configured).is_file():
            return configured
        return shutil.which(configured) or configured

    hadoop_home = os.getenv("HADOOP_HOME", "").strip()
    if hadoop_home:
        bin_dir = Path(hadoop_home) / "bin"
        candidates = (bin_dir / "hadoop.cmd", bin_dir / "hadoop.bat", bin_dir / "hadoop")
        for candidate in candidates:
            if candidate.is_file():
                return str(candidate)

    return shutil.which("hadoop")


def _thuc_thi_lenh(lenh, timeout):
    try:
        ket_qua = subprocess.run(
            lenh,
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            check=False,
        )
    except subprocess.TimeoutExpired as loi:
        raise MapReduceError(f"Lệnh Hadoop vượt quá thời gian chờ {timeout} giây.") from loi
    except OSError as loi:
        raise MapReduceError(f"Không khởi chạy được Hadoop: {loi}") from loi

    if ket_qua.returncode != 0:
        chi_tiet = (ket_qua.stderr or ket_qua.stdout or "Hadoop trả về lỗi.").strip()
        raise MapReduceError(chi_tiet[-1800:])
    return ket_qua.stdout


def _doc_tsv(duong_dan_output, hadoop, timeout):
    noi_dung = _thuc_thi_lenh(
        [hadoop, "fs", "-cat", f"{duong_dan_output}/part-r-*"], timeout
    )
    ket_qua = []
    for dong in noi_dung.splitlines():
        if not dong.strip():
            continue
        cac_cot = dong.split("\t", 2)
        if len(cac_cot) != 3:
            raise MapReduceError("Dòng kết quả MapReduce không có đúng ba cột TSV.")
        try:
            so_ban_ghi = int(cac_cot[2])
        except ValueError as loi:
            raise MapReduceError("Số bản ghi trong kết quả MapReduce không hợp lệ.") from loi
        ket_qua.append(
            {
                "chieu_phan_tich": cac_cot[0],
                "gia_tri": cac_cot[1],
                "so_ban_ghi": so_ban_ghi,
            }
        )
    return ket_qua


def _xuat_mongodb_ra_tsv():
    """Tạo ảnh chụp TSV tạm từ collection MongoDB theo đúng thứ tự cột của job."""
    truong = (
        "chuyen_bay",
        "hang_bay",
        "noi_di",
        "noi_den",
        "trang_thai",
        "hang_ghe",
        "thang",
    )
    tep = tempfile.NamedTemporaryFile(
        mode="w",
        encoding="utf-8",
        newline="",
        suffix=".tsv",
        prefix="airsa-mapreduce-",
        delete=False,
    )
    duong_dan = Path(tep.name)
    so_dong = 0
    try:
        with tep:
            writer = csv.writer(tep, delimiter="\t", lineterminator="\n")
            writer.writerow(truong)
            cursor = lay_collection().find({}, {"_id": 0, **{ten: 1 for ten in truong}})
            for ban_ghi in cursor:
                writer.writerow(["" if ban_ghi.get(ten) is None else str(ban_ghi.get(ten, "")) for ten in truong])
                so_dong += 1
    except Exception:
        duong_dan.unlink(missing_ok=True)
        raise
    if so_dong == 0:
        duong_dan.unlink(missing_ok=True)
        raise MapReduceError("Collection MongoDB chưa có bản ghi để phân tích.")
    return duong_dan, so_dong


def chay_mapreduce():
    hadoop = _hadoop_command()
    if not hadoop:
        raise MapReduceError(
            "Không tìm thấy lệnh hadoop. Hãy cài/cấu hình Hadoop và đặt HADOOP_HOME hoặc AIRSA_HADOOP_CMD."
        )

    jar_value = os.getenv(
        "AIRSA_MAPREDUCE_JAR",
        str(PROJECT_ROOT / "mapreduce" / "target" / "airsas-mapreduce-1.0.0.jar"),
    )
    jar = Path(jar_value).expanduser()
    if not jar.is_absolute():
        jar = PROJECT_ROOT / jar
    if not jar.is_file():
        raise MapReduceError(
            f"Chưa có JAR MapReduce tại {jar}. Hãy biên dịch bằng: mvn -f mapreduce/pom.xml package"
        )

    input_root = os.getenv("AIRSA_HDFS_INPUT_ROOT", "/airsas/input/web").rstrip("/")
    output_root = os.getenv("AIRSA_HDFS_OUTPUT_ROOT", "/airsas/mapreduce-results").rstrip("/")
    if not input_root or not output_root:
        raise MapReduceError("AIRSA_HDFS_INPUT_ROOT và AIRSA_HDFS_OUTPUT_ROOT không được để trống.")

    timeout = int(os.getenv("AIRSA_MAPREDUCE_TIMEOUT", "900"))
    run_id = uuid.uuid4().hex[:12]
    input_path = f"{input_root}/{run_id}.tsv"
    output_path = f"{output_root}/{run_id}"
    tep_tam, so_dong_nguon = _xuat_mongodb_ra_tsv()
    try:
        _thuc_thi_lenh([hadoop, "fs", "-mkdir", "-p", input_root], timeout)
        _thuc_thi_lenh([hadoop, "fs", "-put", str(tep_tam), input_path], timeout)
        _thuc_thi_lenh([hadoop, "jar", str(jar), input_path, output_path], timeout)
        ket_qua = _doc_tsv(output_path, hadoop, timeout)
    finally:
        tep_tam.unlink(missing_ok=True)
    return {
        "run_id": run_id,
        "input_path": input_path,
        "output_path": output_path,
        "thoi_gian": datetime.now(timezone.utc),
        "so_dong_nguon": so_dong_nguon,
        "so_nhom": len(ket_qua),
        "ket_qua": ket_qua,
    }
