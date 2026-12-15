/*
 * AirSA - giao diện web (Vũ Hoàng Anh)
 *
 * Giao diện gọi API do backend (Nghiêm Văn Trọng) cung cấp.
 * Nếu chưa có API, trang tự chuyển sang DỮ LIỆU MẪU để vẫn xem và thử được giao diện.
 *
 * Bộ lọc dùng chung cho cả 3 API (tham số query, bỏ trống thì không gửi):
 *   q          tìm một phần mã chuyến bay (chuyen_bay)
 *   hang_bay, noi_di, noi_den, hang_ghe, trang_thai   khớp chính xác
 *
 * GET /api/filters
 *   -> { "hang_bay": [...], "noi_di": [...], "noi_den": [...], "hang_ghe": [...], "trang_thai": [...] }
 *
 * GET /api/stats?<bộ lọc>
 *   -> { "tong": 1200,
 *        "trang_thai": [{ "gia_tri": "...", "so_ban_ghi": 10 }],
 *        "hang_bay":   [{ "gia_tri": "...", "so_ban_ghi": 10 }],
 *        "hang_ghe":   [{ "gia_tri": "...", "so_ban_ghi": 10 }],
 *        "tuyen":      [{ "noi_di": "SGN", "noi_den": "HAN", "so_ban_ghi": 10 }]   (tối đa 8 tuyến) }
 *
 * GET /api/records?<bộ lọc>&trang=1&gioi_han=15
 *   -> { "tong": 1200, "trang": 1, "gioi_han": 15,
 *        "du_lieu": [{ chuyen_bay, hang_bay, noi_di, noi_den, trang_thai, hang_ghe, thang }] }
 */
(() => {
  'use strict';

  const TRUONG_LOC = ['hang_bay', 'noi_di', 'noi_den', 'hang_ghe', 'trang_thai'];
  const BANG_MAU = ['#0b6e99', '#f2a03d', '#c8434f', '#5e9c76', '#7c6a9c', '#8794a3'];
  const SO_GHE = 100;
  const GIOI_HAN = 5;

  const state = {
    cheDo: 'mau',            // 'that' = dùng API, 'mau' = dữ liệu mẫu
    loc: { q: '', hang_bay: '', noi_di: '', noi_den: '', hang_ghe: '', trang_thai: '' },
    trang: 1,
    tongBanGhi: 0,
    mau: new Map(),          // giá trị trạng thái -> màu
    duLieuMau: [],
    yeuCau: 0,
  };

  const $ = (selector) => document.querySelector(selector);
  const dinhDangSo = (n) => Number(n).toLocaleString('vi-VN');
  const NHAN_HIEN_THI = {
    hang_bay: {
      Bamboo: 'Bamboo Airways',
      Bamboo_Airways: 'Bamboo Airways',
      Pacific_Airlines: 'Pacific Airlines',
      VietJet: 'VietJet Air',
      Vietjet_Air: 'VietJet Air',
      Vietravel_Airlines: 'Vietravel Airlines',
      Vietnam_Airlines: 'Vietnam Airlines',
    },
    hang_ghe: {
      hang_nhat: 'Hạng nhất',
      pho_thong: 'Phổ thông',
      pho_thong_dac_biet: 'Phổ thông đặc biệt',
      thuong_gia: 'Thương gia',
    },
    trang_thai: {
      cho_khach: 'Chờ khách',
      co_khach: 'Có khách',
      nghi: 'Nghỉ',
      trong: 'Trống',
      van_hanh_bat_hop_le: 'Vận hành bất hợp lệ',
    },
  };

  function hienThiGiaTri(truong, giaTri) {
    const giaTriChuoi = String(giaTri ?? '');
    return NHAN_HIEN_THI[truong]?.[giaTriChuoi] ?? giaTriChuoi.replaceAll('_', ' ');
  }

  function tao(tag, thuocTinh = {}, ...con) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(thuocTinh)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v;
      else if (k === 'style') e.style.cssText = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...con);
    return e;
  }

  function mauCua(ten) {
    if (!state.mau.has(ten)) state.mau.set(ten, BANG_MAU[state.mau.size % BANG_MAU.length]);
    return state.mau.get(ten);
  }

  function dangLoc() {
    return Object.values(state.loc).some((v) => v !== '');
  }

  /* ---------------- Lớp dữ liệu: API thật hoặc dữ liệu mẫu ---------------- */

  function thamSoLoc() {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(state.loc)) if (v !== '') q.set(k, v);
    return q;
  }

  async function layJson(duong, thamSo = new URLSearchParams()) {
    const chuoi = thamSo.toString();
    const phanHoi = await fetch(chuoi ? `${duong}?${chuoi}` : duong, { headers: { Accept: 'application/json' } });
    if (!phanHoi.ok) throw new Error(`${duong} trả về mã ${phanHoi.status}`);
    if (!(phanHoi.headers.get('content-type') || '').includes('json')) throw new Error(`${duong} không trả về JSON`);
    return phanHoi.json();
  }

  function locMau(ds) {
    const q = state.loc.q.trim().toLowerCase();
    return ds.filter((b) =>
      (!q || b.chuyen_bay.toLowerCase().includes(q)) &&
      TRUONG_LOC.every((t) => !state.loc[t] || b[t] === state.loc[t]));
  }

  function demTheo(ds, truong) {
    const m = new Map();
    ds.forEach((b) => m.set(b[truong], (m.get(b[truong]) || 0) + 1));
    return [...m].map(([gia_tri, so_ban_ghi]) => ({ gia_tri, so_ban_ghi })).sort((a, b) => b.so_ban_ghi - a.so_ban_ghi);
  }

  function duyNhat(ds, truong) {
    return [...new Set(ds.map((b) => b[truong]))].sort((a, b) => a.localeCompare(b, 'vi'));
  }

  async function layBoLoc() {
    if (state.cheDo === 'that') return layJson('/api/filters');
    return Object.fromEntries(TRUONG_LOC.map((t) => [t, duyNhat(state.duLieuMau, t)]));
  }

  async function layThongKe() {
    if (state.cheDo === 'that') return layJson('/api/stats', thamSoLoc());
    const ds = locMau(state.duLieuMau);
    const tuyen = new Map();
    ds.forEach((b) => {
      const khoa = `${b.noi_di}|${b.noi_den}`;
      tuyen.set(khoa, (tuyen.get(khoa) || 0) + 1);
    });
    return {
      tong: ds.length,
      trang_thai: demTheo(ds, 'trang_thai'),
      hang_bay: demTheo(ds, 'hang_bay'),
      hang_ghe: demTheo(ds, 'hang_ghe'),
      tuyen: [...tuyen]
        .map(([khoa, so_ban_ghi]) => ({ noi_di: khoa.split('|')[0], noi_den: khoa.split('|')[1], so_ban_ghi }))
        .sort((a, b) => b.so_ban_ghi - a.so_ban_ghi).slice(0, 8),
    };
  }

  async function layBanGhi() {
    if (state.cheDo === 'that') {
      const q = thamSoLoc();
      q.set('trang', state.trang);
      q.set('gioi_han', GIOI_HAN);
      return layJson('/api/records', q);
    }
    const ds = locMau(state.duLieuMau);
    const batDau = (state.trang - 1) * GIOI_HAN;
    return { tong: ds.length, trang: state.trang, gioi_han: GIOI_HAN, du_lieu: ds.slice(batDau, batDau + GIOI_HAN) };
  }

  /* Dữ liệu mẫu cố định (cùng kết quả mỗi lần mở), chỉ dùng khi backend chưa có API. */
  function taoDuLieuMau() {
    let hatGiong = 20260501;
    const ngauNhien = () => {
      hatGiong = (hatGiong + 0x6d2b79f5) | 0;
      let t = Math.imul(hatGiong ^ (hatGiong >>> 15), 1 | hatGiong);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const chon = (ds) => {
      let r = ngauNhien();
      for (const [giaTri, trongSo] of ds) { if ((r -= trongSo) <= 0) return giaTri; }
      return ds[ds.length - 1][0];
    };
    const hang = [['Vietnam Airlines|VN', .38], ['Vietjet Air|VJ', .34], ['Bamboo Airways|QH', .18], ['Vietravel Airlines|VU', .10]];
    const san = [['SGN', .28], ['HAN', .26], ['DAD', .14], ['CXR', .10], ['PQC', .08], ['HUI', .05], ['VII', .05], ['HPH', .04]];
    const hangGhe = [['Phổ thông', .72], ['Phổ thông đặc biệt', .18], ['Thương gia', .10]];
    const trangThai = [['Còn trống', .34], ['Đã đặt', .41], ['Hết chỗ', .15], ['Đang giữ chỗ', .10]];

    const ds = [];
    for (let i = 0; i < 1200; i += 1) {
      const [tenHang, tienTo] = chon(hang).split('|');
      const noiDi = chon(san);
      let noiDen = chon(san);
      while (noiDen === noiDi) noiDen = chon(san);
      ds.push({
        chuyen_bay: `${tienTo}${100 + Math.floor(ngauNhien() * 900)}`,
        hang_bay: tenHang,
        noi_di: noiDi,
        noi_den: noiDen,
        trang_thai: chon(trangThai),
        hang_ghe: chon(hangGhe),
        thang: 5,
      });
    }
    return ds.sort((a, b) => a.chuyen_bay.localeCompare(b.chuyen_bay));
  }

  /* ---------------- Vẽ giao diện ---------------- */

  function chiaGhe(muc, tong) {
    if (!tong) return [];
    const chia = muc.map((m) => {
      const x = (m.so_ban_ghi / tong) * SO_GHE;
      return { m, n: Math.floor(x), du: x - Math.floor(x) };
    });
    let con = SO_GHE - chia.reduce((a, c) => a + c.n, 0);
    [...chia].sort((a, b) => b.du - a.du).forEach((c) => { if (con > 0) { c.n += 1; con -= 1; } });
    return chia;
  }

  function veKhoang(trangThai, tong) {
    const khoang = $('#khoang');
    khoang.replaceChildren();
    const chia = chiaGhe(trangThai, tong);
    const hangGhe = [1, 2, 4, 5];   // hàng 3 là lối đi
    let i = 0;
    chia.forEach(({ m, n }) => {
      for (let k = 0; k < n; k += 1, i += 1) {
        const cot = Math.floor(i / 4);
        khoang.append(tao('div', {
          class: 'ghe',
          title: m.gia_tri,
          style: `grid-column:${cot + 1};grid-row:${hangGhe[i % 4]};--mau:${mauCua(m.gia_tri)};--cot:${cot}`,
        }));
      }
    });
    const mota = trangThai.map((m) => `${hienThiGiaTri('trang_thai', m.gia_tri)} ${Math.round((m.so_ban_ghi / tong) * 100)}%`).join(', ');
    khoang.setAttribute('aria-label', tong ? `Tỷ trọng bản ghi theo trạng thái: ${mota}` : 'Chưa có dữ liệu để vẽ biểu đồ');
  }

  function veChuGiai(trangThai, tong) {
    const ul = $('#chu-giai');
    ul.replaceChildren();
    trangThai.forEach((m) => {
      const phanTram = tong ? Math.round((m.so_ban_ghi / tong) * 100) : 0;
      const nut = tao('button', { type: 'button', 'aria-pressed': String(state.loc.trang_thai === m.gia_tri) },
        tao('i', { style: `--mau:${mauCua(m.gia_tri)}` }),
        tao('b', { text: hienThiGiaTri('trang_thai', m.gia_tri) }),
        tao('span', { text: `${dinhDangSo(m.so_ban_ghi)} (${phanTram}%)` }));
      nut.addEventListener('click', () => datLoc('trang_thai', m.gia_tri));
      ul.append(tao('li', {}, nut));
    });
  }

  function veThanh(idDanhSach, muc, truong) {
    const ol = $(idDanhSach);
    ol.replaceChildren();
    if (!muc.length) { ol.append(tao('li', { class: 'trong', text: 'Chưa có số liệu.' })); return; }
    const lon = Math.max(...muc.map((m) => m.so_ban_ghi));
    muc.forEach((m) => {
      const ten = truong === 'tuyen' ? `${m.noi_di} → ${m.noi_den}` : hienThiGiaTri(truong, m.gia_tri);
      const dangChon = truong === 'tuyen'
        ? state.loc.noi_di === m.noi_di && state.loc.noi_den === m.noi_den
        : state.loc[truong] === m.gia_tri;
      const nut = tao('button', { type: 'button', 'aria-pressed': String(dangChon) },
        tao('span', { class: 'ten', text: ten }),
        tao('span', { class: 'so-luong', text: dinhDangSo(m.so_ban_ghi) }),
        tao('span', { class: 'vet', 'aria-hidden': 'true' }, tao('i', { style: `width:${(m.so_ban_ghi / lon) * 100}%` })));
      nut.addEventListener('click', () => {
        if (truong === 'tuyen') datTuyen(m.noi_di, m.noi_den);
        else datLoc(truong, m.gia_tri);
      });
      ol.append(tao('li', {}, nut));
    });
  }

  function veBang(ketQua) {
    const tbody = $('#than-bang');
    tbody.replaceChildren();
    if (!ketQua.du_lieu.length) {
      const thongBao = dangLoc()
        ? 'Không có bản ghi nào khớp bộ lọc. Hãy nhấn "Xóa bộ lọc" để xem lại toàn bộ.'
        : 'Chưa có bản ghi nào. Nạp dữ liệu bằng lệnh: py backend\\import_data.py';
      tbody.append(tao('tr', {}, tao('td', { class: 'rong', colspan: '6', text: thongBao })));
    }
    ketQua.du_lieu.forEach((b) => {
      const mauTrangThai = mauCua(b.trang_thai);
      tbody.append(tao('tr', {},
        tao('td', { class: 'ma-chuyen', text: b.chuyen_bay }),
        tao('td', { text: hienThiGiaTri('hang_bay', b.hang_bay) }),
        tao('td', { class: 'tuyen', text: `${b.noi_di} → ${b.noi_den}` }),
        tao('td', { text: hienThiGiaTri('hang_ghe', b.hang_ghe) }),
        tao('td', {}, tao('span', { class: 'tt', style: `--mau:${mauTrangThai}` }, tao('i', { style: `--mau:${mauTrangThai}` }), hienThiGiaTri('trang_thai', b.trang_thai))),
        tao('td', { class: 'so', text: `Tháng ${b.thang}` })));
    });

    const tong = ketQua.tong;
    const soTrang = Math.max(1, Math.ceil(tong / GIOI_HAN));
    const tu = tong ? (ketQua.trang - 1) * GIOI_HAN + 1 : 0;
    const den = Math.min(tong, ketQua.trang * GIOI_HAN);
    $('#tom-tat').textContent = tong ? `Hiển thị ${dinhDangSo(tu)} đến ${dinhDangSo(den)} trong ${dinhDangSo(tong)} bản ghi.` : '';
    $('#so-trang').textContent = `Trang ${dinhDangSo(ketQua.trang)} / ${dinhDangSo(soTrang)}`;
    $('#nhap-trang').value = ketQua.trang;
    $('#nhap-trang').max = soTrang;
    $('#toi-trang').disabled = soTrang <= 1;
    $('#trang-truoc').disabled = ketQua.trang <= 1;
    $('#trang-sau').disabled = ketQua.trang >= soTrang;
    state.tongBanGhi = tong;
  }

  function diToiTrang() {
    const oNhap = $('#nhap-trang');
    const trangMuon = Number(oNhap.value);
    const tongTrang = Math.max(1, Math.ceil(state.tongBanGhi / GIOI_HAN));
    if (!Number.isInteger(trangMuon)) {
      oNhap.value = state.trang;
      return;
    }
    state.trang = Math.max(1, Math.min(tongTrang, trangMuon));
    taiLai();
  }

  function veTongSo(tong) {
    $('#tong-so').replaceChildren(
      tao('strong', { text: dinhDangSo(tong) }),
      document.createTextNode(dangLoc() ? ' bản ghi khớp bộ lọc.' : ' bản ghi tình trạng ghế.'));
  }

  function hienNguon() {
    const e = $('#nguon');
    if (state.cheDo === 'that') {
      e.dataset.cheDo = 'that';
      e.textContent = 'Đang dùng dữ liệu từ máy chủ';
    } else {
      e.dataset.cheDo = 'mau';
      e.textContent = 'Dữ liệu mẫu: backend chưa có API';
    }
  }

  function hienLoi(loi) {
    console.error(loi);
    $('#tom-tat').textContent = 'Không tải được dữ liệu từ máy chủ. Kiểm tra backend và MongoDB rồi tải lại trang.';
  }

  /* ---------------- Hadoop MapReduce ---------------- */

  function veKetQuaMapReduce(lanChay) {
    const bang = $('#mapreduce-bang');
    const thongBao = $('#mapreduce-thong-bao');
    const chiTiet = $('#mapreduce-chi-tiet');
    bang.replaceChildren();
    chiTiet.textContent = '';

    if (!lanChay || !Array.isArray(lanChay.ket_qua) || !lanChay.ket_qua.length) {
      thongBao.textContent = 'Chưa có kết quả MapReduce. Hãy chuẩn bị JAR và tệp đầu vào trên HDFS rồi chạy phân tích.';
      return;
    }

    thongBao.textContent = `Lần chạy ${lanChay.run_id || ''}: ${dinhDangSo(lanChay.so_nhom || lanChay.ket_qua.length)} nhóm kết quả.`;
    chiTiet.textContent = `Bản ghi từ MongoDB: ${dinhDangSo(lanChay.so_dong_nguon || 0)} | Đầu vào HDFS: ${lanChay.input_path || '—'} | Kết quả HDFS: ${lanChay.output_path || '—'} | Thời gian: ${lanChay.thoi_gian || '—'}`;
    lanChay.ket_qua.forEach((muc) => {
      const dong = tao('tr', {},
        tao('td', { text: muc.chieu_phan_tich }),
        tao('td', { text: muc.gia_tri }),
        tao('td', { class: 'so', text: dinhDangSo(muc.so_ban_ghi) }));
      bang.append(dong);
    });
  }

  async function taiKetQuaMapReduce() {
    try {
      veKetQuaMapReduce(await layJson('/api/mapreduce/results'));
    } catch (loi) {
      $('#mapreduce-thong-bao').textContent = 'Chưa tải được kết quả MapReduce từ backend. Kiểm tra ứng dụng và MongoDB.';
      console.error(loi);
    }
  }

  async function chayMapReduceTrenHadoop() {
    const nut = $('#chay-mapreduce');
    const thongBao = $('#mapreduce-thong-bao');
    nut.disabled = true;
    nut.setAttribute('aria-busy', 'true');
    thongBao.textContent = 'Đang chạy Hadoop MapReduce. Lần chạy có thể mất vài phút…';
    try {
      const phanHoi = await fetch('/api/mapreduce/run', {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const duLieu = await phanHoi.json();
      if (!phanHoi.ok) throw new Error(duLieu.loi || `Backend trả về mã ${phanHoi.status}`);
      veKetQuaMapReduce(duLieu);
    } catch (loi) {
      thongBao.textContent = `Không chạy được MapReduce: ${loi.message}`;
      console.error(loi);
    } finally {
      nut.disabled = false;
      nut.removeAttribute('aria-busy');
    }
  }

  /* ---------------- Bộ lọc và sự kiện ---------------- */

  function dienBoLoc(boLoc) {
    const nhan = { hang_bay: 'Tất cả hãng bay', noi_di: 'Tất cả nơi đi', noi_den: 'Tất cả nơi đến', hang_ghe: 'Tất cả hạng ghế', trang_thai: 'Tất cả trạng thái' };
    TRUONG_LOC.forEach((t) => {
      const chon = $(`#loc-${t}`);
      chon.replaceChildren(tao('option', { value: '', text: nhan[t] }));
      (boLoc[t] || []).forEach((giaTri) => chon.append(tao('option', { value: giaTri, text: hienThiGiaTri(t, giaTri) })));
      chon.value = state.loc[t];
    });
    // Gán màu theo thứ tự trạng thái để màu ổn định giữa các lần lọc.
    (boLoc.trang_thai || []).forEach(mauCua);
  }

  function dongBoOLoc() {
    TRUONG_LOC.forEach((t) => { $(`#loc-${t}`).value = state.loc[t]; });
    $('#loc-q').value = state.loc.q;
  }

  function datLoc(truong, giaTri) {
    state.loc[truong] = state.loc[truong] === giaTri ? '' : giaTri;   // nhấn lần nữa để bỏ lọc
    state.trang = 1;
    dongBoOLoc();
    taiLai();
  }

  function datTuyen(noiDi, noiDen) {
    const dangChon = state.loc.noi_di === noiDi && state.loc.noi_den === noiDen;
    state.loc.noi_di = dangChon ? '' : noiDi;
    state.loc.noi_den = dangChon ? '' : noiDen;
    state.trang = 1;
    dongBoOLoc();
    taiLai();
  }

  function guiSuKien() {
    TRUONG_LOC.forEach((t) => {
      $(`#loc-${t}`).addEventListener('change', (e) => { state.loc[t] = e.target.value; state.trang = 1; taiLai(); });
    });

    let hen;
    $('#loc-q').addEventListener('input', (e) => {
      clearTimeout(hen);
      hen = setTimeout(() => { state.loc.q = e.target.value.trim(); state.trang = 1; taiLai(); }, 250);
    });

    $('#bo-loc').addEventListener('submit', (e) => e.preventDefault());
    $('#xoa-loc').addEventListener('click', () => {
      Object.keys(state.loc).forEach((k) => { state.loc[k] = ''; });
      state.trang = 1;
      dongBoOLoc();
      taiLai();
    });
    $('#trang-truoc').addEventListener('click', () => { state.trang -= 1; taiLai(); });
    $('#trang-sau').addEventListener('click', () => { state.trang += 1; taiLai(); });
    $('#toi-trang').addEventListener('click', diToiTrang);
    $('#nhap-trang').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); diToiTrang(); }
    });
    $('#chay-mapreduce').addEventListener('click', chayMapReduceTrenHadoop);
  }

  /* ---------------- Luồng chính ---------------- */

  async function taiLai() {
    const id = ++state.yeuCau;   // bỏ qua kết quả của yêu cầu cũ nếu người dùng lọc nhanh
    try {
      const [thongKe, banGhi] = await Promise.all([layThongKe(), layBanGhi()]);
      if (id !== state.yeuCau) return;
      // Giữ thứ tự và màu trạng thái ổn định giữa các lần lọc.
      thongKe.trang_thai.forEach((m) => mauCua(m.gia_tri));
      const thuTu = [...state.mau.keys()];
      thongKe.trang_thai.sort((a, b) => thuTu.indexOf(a.gia_tri) - thuTu.indexOf(b.gia_tri));
      veTongSo(thongKe.tong);
      veKhoang(thongKe.trang_thai, thongKe.tong);
      veChuGiai(thongKe.trang_thai, thongKe.tong);
      veThanh('#tk-hang_bay', thongKe.hang_bay, 'hang_bay');
      veThanh('#tk-hang_ghe', thongKe.hang_ghe, 'hang_ghe');
      veThanh('#tk-tuyen', thongKe.tuyen, 'tuyen');
      veBang(banGhi);
    } catch (loi) {
      if (id === state.yeuCau) hienLoi(loi);
    }
  }

  async function khoiDong() {
    let boLoc;
    try {
      boLoc = await layJson('/api/filters');
      await layJson('/api/stats');
      state.cheDo = 'that';
    } catch (loi) {
      state.cheDo = 'mau';
      state.duLieuMau = taoDuLieuMau();
      boLoc = await layBoLoc();
    }
    hienNguon();
    dienBoLoc(boLoc);
    guiSuKien();
    taiLai();
    taiKetQuaMapReduce();
  }

  function khoiTaoDieuHuong() {
    const links = [...document.querySelectorAll('.side-link')];
    const breadcrumb = document.querySelector('.breadcrumb strong');
    links.forEach((link) => link.addEventListener('click', () => {
      links.forEach((item) => {
        item.classList.remove('is-active');
        item.removeAttribute('aria-current');
      });
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
      if (breadcrumb) breadcrumb.textContent = link.textContent.trim().toLocaleUpperCase('vi');
    }));
  }

  khoiTaoDieuHuong();
  khoiDong();
})();
