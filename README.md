# EnglishGame Frontend (React + Vite)

Frontend này đã map đúng các endpoint hiện có trong backend .NET của bạn:
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/topics`
- `POST /api/game/start`, `POST /api/game/submit`, `GET /api/game/history`
- Admin: `POST /api/admin/topics`, `GET /api/admin/ai-content`, `POST /api/admin/ai-content/{id}/approve`, `{id}/reject`
- AI generate (Admin): `POST /api/ai/generate/quiz?topicId=...&level=A2|B1&count=...`

## 1) Chạy backend
Mặc định backend chạy:
- HTTPS: `https://localhost:7195`
- HTTP: `http://localhost:5089`

## 2) Chạy frontend
```bash
cd englishgame-frontend
cp .env.example .env
npm i
npm run dev
```

Vite đã cấu hình proxy `/api` -> `VITE_API_PROXY_TARGET` (mặc định `https://localhost:7195`) để tránh CORS.

## 3) Nếu bạn muốn deploy FE và BE khác domain
Set `VITE_API_BASE_URL` trong `.env` ví dụ:
```
VITE_API_BASE_URL=https://your-backend-domain.com
```

Lúc đó, backend cần bật CORS cho domain frontend.
# EnglishGameFrontend
