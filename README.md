# 🍳 SmartChefAI — Ứng Dụng Nhận Diện Thực Phẩm & Gợi Ý Thực Đơn Thông Minh

![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![Python](https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-00FFFF?style=for-the-badge)
![Groq](https://img.shields.io/badge/Groq-Llama_3.3_70B-F55036?style=for-the-badge)
![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)

---

## 📌 Tổng Quan (Overview)
**SmartChefAI** là giải pháp phần mềm thông minh hỗ trợ nhận diện nguyên liệu thực phẩm qua hình ảnh, từ đó tính toán thành phần dinh dưỡng, đề xuất các món ăn phù hợp với khẩu vị/chế độ ăn của người dùng và xây dựng lộ trình thực đơn 7 ngày thông minh.

---

## ✨ Tính Năng Nổi Bật (Key Features)

- **Nhận diện nguyên liệu bằng Computer Vision (YOLOv8):** Tải ảnh hoặc chụp trực tiếp từ webcam để mô hình AI nhận diện chính xác nguyên liệu (hỗ trợ 65 nhóm thực phẩm phổ biến).
- **Gợi ý món ăn theo ngữ cảnh (Groq LLM - Llama 3.3 70B):** Tự động sinh công thức món ăn chi tiết (thời gian nấu, số lượng khẩu phần, nguyên liệu, hướng dẫn từng bước).
- **Tuân thủ chế độ ăn & lọc dị ứng:** Bắt buộc mô hình loại bỏ các nguyên liệu gây dị ứng (hải sản, trứng, đậu phộng, etc.) và tuân thủ chế độ ăn riêng (Ăn chay, Keto, Eat Clean).
- **Kế hoạch bữa ăn hàng tuần (Weekly Meal Plan):** Tự động lập thực đơn dinh dưỡng 7 ngày kèm tổng lượng calories mỗi ngày.
- **Tìm kiếm món ăn thông minh:** Tra cứu công thức bằng ngôn ngữ tự nhiên.
- **Lưu trữ & Quản lý lịch sử:** Lưu lịch sử các lần gợi ý món ăn yêu thích trên MongoDB.

---

## 🏗️ Kiến Trúc Hệ Thống (Architecture)

```text
┌─────────────────────────┐         ┌──────────────────────────────┐
│  React 18 + TypeScript  │ <─────> │       FastAPI Backend        │
│    (Tailwind CSS +      │  REST   │      (Port: 8000)            │
│       Zustand)          │  APIs   │                              │
└─────────────────────────┘         └──────┬────────────────┬──────┘
                                           │                │
                                    ┌──────▼──────┐  ┌──────▼──────┐
                                    │ YOLOv8 Model│  │ Groq Cloud  │
                                    │ (best.pt)   │  │ (LLM API)   │
                                    └─────────────┘  └─────────────┘
                                           │
                                    ┌──────▼──────┐
                                    │   MongoDB   │
                                    │(Users/Plans)│
                                    └─────────────┘
```

---

## 🛠️ Cấu Trúc Thư Mục (Project Structure)

```text
smart-chef-ai/
├── BE/                         # Backend (FastAPI, Python)
│   ├── model/                  # Mô hình YOLOv8 weights (best.pt)
│   ├── routers/                # API Endpoints (auth, detect, recipe)
│   ├── database.py             # Kết nối MongoDB (Motor async)
│   ├── security.py             # Xác thực JWT & Hash mật khẩu
│   ├── main.py                 # Entry point của server
│   ├── .env.example            # Mẫu cấu hình môi trường Backend
│   └── requirements.txt        # Danh sách thư viện Python
├── FE/                         # Frontend (React 18, Vite, TypeScript)
│   ├── src/
│   │   ├── app/pages/          # Màn hình chức năng (Home, Auth, Recipes, Profile, etc.)
│   │   ├── service/api.ts      # Axios client trung tâm (JWT auto-attach)
│   │   └── main.tsx            # Entry point Frontend
│   ├── .env.example            # Mẫu cấu hình môi trường Frontend
│   └── package.json            # Cấu hình dependencies Frontend
├── docker-compose.yml          # Chạy MongoDB cục bộ nhanh chóng
├── run-backend.bat             # Script 1-click khởi chạy Backend
├── run-frontend.bat            # Script 1-click khởi chạy Frontend
└── README.md
```

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy (Quick Start)

### 1. Chuẩn bị môi trường & Cơ sở dữ liệu
Khởi động MongoDB local bằng Docker (nếu chưa có MongoDB Atlas):
```bash
docker compose up -d
```

### 2. Cấu hình Backend (Python FastAPI)
1. Di chuyển vào thư mục `BE`:
   ```bash
   cd BE
   ```
2. Tạo file `.env` từ file mẫu:
   ```bash
   copy .env.example .env
   ```
   *(Mở `.env` và thêm Groq API Key của bạn tại biến `SECRET_GROQ_API`)*
3. Cài đặt thư viện:
   ```bash
   pip install -r requirements.txt
   ```
4. Khởi chạy server:
   ```bash
   python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```
   *(Hoặc click đúp file `run-backend.bat`)*

Tài liệu API Swagger có sẵn tại: `http://127.0.0.1:8000/docs`

### 3. Cấu hình Frontend (React Vite)
1. Di chuyển vào thư mục `FE`:
   ```bash
   cd FE
   ```
2. Cài đặt các gói npm:
   ```bash
   npm install
   ```
3. Khởi chạy ứng dụng:
   ```bash
   npm run dev
   ```
   *(Hoặc click đúp file `run-frontend.bat`)*

Truy cập giao diện tại: `http://localhost:5173`

---

## 👤 Tác Giả (Author)
- **Phan Mỹ Phú**
- **GitHub:** [@phanphu399](https://github.com/phanphu399)
- **Email:** [phanphu399@gmail.com](mailto:phanphu399@gmail.com)
- **Đại học:** Đại học Cần Thơ (Can Tho University)
