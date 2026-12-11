fetch('/api/health')
  .then((response) => response.json())
  .then((data) => {
    document.querySelector('#status').textContent = `Trạng thái hệ thống: ${data.status}`;
  })
  .catch(() => {
    document.querySelector('#status').textContent = 'Không kết nối được máy chủ.';
  });
