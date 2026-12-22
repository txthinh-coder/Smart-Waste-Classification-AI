# Smart-Waste-Classification-AI

Ứng dụng web phân loại rác theo các mốc trong checklist đồ án. Dự án này được tạo mới, tham khảo luồng giao diện và API của EcoScan nhưng không sao chép source code.

## Phạm vi hiện tại

- Một giao diện tab chuyển giữa trang upload, FastAPI Docs và API Health (khi backend đang chạy).
- Frontend React: chọn ảnh, xem trước, gọi API và hiển thị kết quả.
- Có hai ảnh minh họa tự vẽ để thử luồng chọn ảnh mẫu ngay trên trang.
- Backend FastAPI: `POST /api/predict` nhận ảnh qua multipart field `file`.
- API mock trả nhãn, độ tin cậy và gợi ý; kết quả mock được đánh dấu rõ ràng.
- API giới hạn dung lượng, chỉ nhận một số định dạng ảnh và giải mã ảnh trước khi phân loại.
- Không lưu ảnh vào thư mục dữ liệu; file upload được đóng sau khi xử lý request.

Model thật, webcam và các báo cáo Responsible AI là các mục tiếp theo, chưa được coi là đã hoàn thành. Cần bổ sung model/dataset và xác nhận quy tắc phân loại của nhóm trước khi tích hợp.

## Yêu cầu

- Python 3.13+
- Node.js 20.19+ (hoặc 22.12+)
- npm

## Chạy local trên Windows

Sau khi cài dependencies theo hướng dẫn bên dưới, có thể chạy cả frontend và backend bằng:

```powershell
.\run.bat
```

Các lệnh tiện ích:

```powershell
.\run.bat start   # Khởi động cả hai dịch vụ
.\run.bat status  # Xem trạng thái
.\run.bat stop    # Dừng đúng tiến trình do script khởi chạy
.\run.bat test    # Chạy pytest, build frontend và npm audit
```

Log được ghi trong `.run\`. Nếu chạy lần đầu trên một máy mới, cài dependencies một lần từ thư mục gốc:

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd .\frontend
npm.cmd install
cd ..
```

Nếu muốn chạy thủ công thay vì dùng `run.bat`, mở hai terminal:

### Terminal 1 - FastAPI

```powershell
cd C:\Users\msi\Documents\do_an_phan_loai_rac
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2 - React

```powershell
cd C:\Users\msi\Documents\do_an_phan_loai_rac\frontend
npm.cmd run dev
```

Mở http://localhost:5173. API docs: http://127.0.0.1:8000/docs.

## Ảnh minh họa demo

Các ảnh dưới đây ghi lại cách khởi động ứng dụng, giao diện kiểm thử và API hiện có. Lưu ý: hai ảnh kết quả đều đang dùng dữ liệu mock; API chưa nhận diện nội dung ảnh thật.

### 1. Khởi động frontend và backend

Chạy `.\run.bat start`. Terminal hiển thị địa chỉ giao diện, FastAPI Docs và API Health; nếu cổng mặc định đang bận, frontend có thể dùng cổng khác như `5174`.

![Terminal sau khi khởi động frontend và backend bằng run.bat](docs/screenshots/start-services.png)

### 2. Kiểm thử website với ảnh minh họa

Chọn ảnh mẫu trên website rồi bấm **Phân loại ảnh**. Kết quả hiện tại luôn là `Recyclable`, độ tin cậy `92.4%` — đây là phản hồi mock để kiểm tra luồng giao diện.

![Website hiển thị kết quả mock khi thử ảnh minh họa](docs/screenshots/website-mock-sample.png)

### 3. Kiểm thử với ảnh tải lên

Ảnh do người dùng tải lên cũng nhận cùng kết quả mock. Điều này giúp phân biệt giao diện/API đã hoạt động với model phân loại thật, vốn chưa được tích hợp.

![Website hiển thị kết quả mock sau khi tải ảnh lên](docs/screenshots/website-mock-upload.png)

### 4. Xem và thử API trong FastAPI Docs

FastAPI Docs liệt kê `GET /api/health` để kiểm tra trạng thái backend và `POST /api/predict` để gửi ảnh kiểm thử.

![FastAPI Docs liệt kê các endpoint Health và Predict](docs/screenshots/fastapi-docs.png)

## Gọi thử API

PowerShell dùng `curl.exe` để tránh alias `curl`:

```powershell
curl.exe -F "file=@C:\duong-dan\anh-thu.jpg" http://127.0.0.1:8000/api/predict
```

Ket qua mock co dang:

```json
{
  "label": "Recyclable",
  "confidence": 92.4,
  "suggestion": "Kiểm tra ký hiệu vật liệu và làm sạch sơ trước khi phân loại theo hướng dẫn tại địa phương.",
  "is_mock": true
}
```

Confidence là phần trăm (0-100). Kết quả này chỉ để kiểm thử luồng UI/API, không phải dự đoán từ model.

## Chạy test

Sau khi cài requirements và `npm.cmd install`:

```powershell
.\run.bat test
```

### Đưa demo lên Internet

Hiện đây mới là demo mock, chưa nối model thật. Có thể deploy riêng frontend và backend trên cùng một nền tảng như Render:

1. Push mã nguồn lên GitHub; giữ model/dataset và dữ liệu người dùng ngoài Git.
2. Tạo backend Web Service từ repo: cài bằng `pip install -r requirements.txt`, chạy `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`.
3. Tạo frontend Static Site: root `frontend`, build `npm ci && npm run build`, publish directory `dist`.
4. Trước khi deploy, cấu hình URL API của backend cho frontend và chỉ cho phép origin frontend trong CORS. Vite proxy hiện chỉ dùng local dev; URL `/api` hiện chưa được cấu hình cho production.
5. Kiểm tra `/api/health`, upload ảnh hợp lệ/sai định dạng/quá lớn, HTTPS và log sau khi deploy.

Không nên public demo như hệ thống phân loại thật: response hiện tại là mock. Khi tích hợp model, cần cấu hình lưu trữ model và preprocessing phù hợp, giới hạn tài nguyên, bảo mật upload, và kiểm tra privacy/safety trước khi chia sẻ link công khai.

## Cau truc

```text
backend/
  app/
    main.py
  tests/
    test_predict.py
frontend/
  src/
    App.jsx
    api.js
    main.jsx
    styles.css
```

## Ke hoach theo checklist

| Checklist | Ngay theo bang | Trang thai khoi tao | Dau ra / dieu kien dong |
|---|---|---|---|
| Giao dien tai anh va API mo phong | 20-27/12/2026 | Dang lam trong milestone dau | React upload/preview, mock API, test loi co ban, Web demo mock |
| Tich hop model vao FastAPI | 03-04/01/2027 | Chua bat dau | Co file model va huong dan preprocessing; upload E2E tra du doan that |
| Webcam, confidence, goi y | 05-11/01/2027 | Chua bat dau | Chup webcam, hien thi ket qua, xu ly confidence thap va loi camera |
| Sua loi va dong bang tinh nang | 07-09/01/2027 | Chua bat dau | Release candidate, regression upload/webcam |
| Responsible AI - robustness | 06-09/01/2027 | Chua bat dau | Bao cao test anh loi, sai dinh dang, qua dung luong, API treo |
| Responsible AI - safety | 07-10/01/2027 | Chua bat dau | Canh bao khong chac chan, khong dua huong dan nguy hai thieu can cu |
| Responsible AI - privacy | 07-10/01/2027 | Chua bat dau | Xac nhan khong luu anh khong can thiet, khong ghi du lieu nhay cam vao log |

Cập nhật trạng thái trong bảng theo bằng chứng: test đã chạy, kết quả, người kiểm tra và ngày hoàn tất. Các mục Responsible AI và release bị chồng lịch; nên khóa tính năng từ 07/01, sau đó chỉ sửa lỗi và kiểm thử.

## Lưu ý phát triển tiếp

1. Chốt tập nhãn và quy tắc gợi ý xử lý rác của nhóm.
2. Bổ sung model/dataset và preprocessing đúng với lúc train; không tự suy diễn cấu hình từ model tham khảo.
3. Thêm webcam bằng `getUserMedia`; dùng lại API predict hiện tại, không tạo luồng xử lý riêng.
4. Chạy checklist robustness, safety và privacy trên bản release candidate.
5. Không đưa API key, ảnh người dùng hoặc file model nhạy cảm vào Git.
