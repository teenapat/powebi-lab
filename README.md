# Power BI Embedded Sample (React + Express)

Full-stack sample app:
- Frontend: React + Vite + `powerbi-client-react`
- Backend: Express API that gets Azure AD token, calls Power BI APIs, and returns embed token

## 1) Project structure

- `frontend` - UI and embedding logic
- `backend` - API for token + report metadata

## 2) Configure environment variables

Backend env (`backend/.env`):

```env
PORT=4000
PBI_TENANT_ID=your-tenant-id
PBI_CLIENT_ID=your-client-id
PBI_CLIENT_SECRET=your-client-secret
PBI_WORKSPACE_ID=your-workspace-id
PBI_REPORT_ID=your-report-id
PBI_DATASET_ID=your-dataset-id
```

Power BI tenant prerequisites (Service Principal):
- In Fabric/Power BI Admin Portal, enable:
  - `Allow service principals to use Power BI APIs`
  - `Embed content in apps`
- Add your Microsoft Entra app (or security group containing it) to the allowed scope.
- In your workspace, add the service principal as Member/Admin and ensure the report + dataset exist in the same workspace.

Frontend env (`frontend/.env`):

```env
VITE_API_BASE_URL=http://localhost:4000
```

## 3) Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

## 4) Run app

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Open the frontend URL from Vite (usually `http://localhost:5173`).

## API used by frontend

- `GET /api/powerbi/embed-info`
  - Backend flow:
    1. Get Azure AD token (`client_credentials`)
    2. Call Power BI Reports API
    3. Generate Power BI Embed Token (`/GenerateToken`)
    4. Return embed payload to frontend (`tokenType: Embed`)
