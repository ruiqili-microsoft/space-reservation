# Space Reservation — Teams App

Book shared spaces (ping pong room, game room, nap room, etc.) directly in Microsoft Teams.

## Architecture

```
Teams Tab (React + Fluent UI + Vite)
        ↕  REST API  (/api/*)
Azure Functions v4 (Node.js)
        ↕
Azure Table Storage (or Azurite for local dev)
```

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 18+
- **Azure Functions Core Tools** v4: `npm i -g azure-functions-core-tools@4 --unsafe-perm true`
- **Azurite** (local storage emulator): `npm i -g azurite`

### 1. Start the storage emulator
```bash
azurite --silent --location .azurite &
```

### 2. Start the API (Azure Functions)
```bash
cd api
npm install
npm start
# → runs on http://localhost:7071
```

### 3. Start the frontend
```bash
cd tabs
npm install
npm run dev
# → runs on http://localhost:53000
# → proxies /api/* → localhost:7071
```

### 4. Open in browser
Go to **http://localhost:53000** — it works standalone outside Teams for development.

## Deploy to Azure

### Option A: Azure Static Web Apps (Recommended — simplest)
One resource hosts both frontend + API:

```bash
# Install the SWA CLI
npm i -g @azure/static-web-apps-cli

# Build frontend
cd tabs && npm run build && cd ..

# Deploy (creates Azure resource on first run)
swa deploy ./tabs/dist --api-location ./api \
    --deployment-token <YOUR_SWA_DEPLOYMENT_TOKEN>
```

To get a deployment token:
1. Go to Azure Portal → Create **Static Web App**
2. Skip the GitHub connection (we deploy manually)
3. Copy the **deployment token** from the Overview page

### Option B: Separate resources
- **Frontend**: Deploy `tabs/dist/` to Azure Blob Storage static website or Azure App Service
- **API**: Deploy `api/` to Azure Functions App
- Update `vite.config.ts` proxy to point to the Functions URL

### Connect to real Azure Table Storage
Replace `UseDevelopmentStorage=true` in `api/local.settings.json` with your connection string:
```json
{
  "Values": {
    "AzureWebJobsStorage": "DefaultEndpointsProtocol=https;AccountName=...;AccountKey=...;EndpointSuffix=core.windows.net"
  }
}
```

## Install in Teams

### Sideload (for development/testing)
1. Open Teams → Apps → **Manage your apps** → **Upload a custom app**
2. Upload `appPackage/manifest.json` as a zip (with icons)
3. The tab appears in your Teams sidebar

### Teams Toolkit (recommended for dev loop)
1. Install **Teams Toolkit** extension in VS Code
2. Open this project → F5 → auto-provisions tunnel + sideloads

### Admin deployment (org-wide)
1. Build the app package zip
2. Go to **Teams Admin Center** → Manage apps → Upload
3. Set policies to make it available to your team/org

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/spaces` | List all bookable spaces |
| POST | `/api/spaces` | Create a new space (admin) |
| GET | `/api/reservations?date=YYYY-MM-DD` | Get reservations for a date |
| POST | `/api/reservations` | Book a slot |
| DELETE | `/api/reservations/{id}?date=YYYY-MM-DD` | Cancel a reservation |

## Default Spaces (auto-seeded)
| Space | Slot Duration | Hours |
|-------|--------------|-------|
| 🏓 Ping Pong Room | 30 min | 09:00–18:00 |
| 🎮 Game Room | 60 min | 10:00–20:00 |
| 😴 Nap Room | 30 min | 12:00–16:00 |

## Project Structure
```
space-reservation/
├── tabs/                    # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── services/        # API client + slot logic
│   │   ├── types/           # TypeScript interfaces
│   │   ├── App.tsx          # Main app
│   │   └── main.tsx         # Entry point
│   ├── vite.config.ts       # Dev server + API proxy
│   └── package.json
├── api/                     # Azure Functions backend
│   ├── src/functions/
│   │   └── index.ts         # All HTTP endpoints
│   ├── host.json
│   └── package.json
├── appPackage/              # Teams manifest
│   └── manifest.json
└── README.md
```
