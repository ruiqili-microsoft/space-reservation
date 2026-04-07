# Space Reservation — Teams App

Book shared spaces (ping pong room, game room, nap room, etc.) directly in Microsoft Teams.

## Architecture

```
Teams Tab (React + Fluent UI + Vite)
        ↕  REST API  (/api/*)
Express.js Server (Node.js)
        ↕
Azure Table Storage (or Azurite for local dev)
```

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 18+
- **Azurite** (local storage emulator): `npm i -g azurite`

### 1. Start the storage emulator
```bash
azurite --silent --location .azurite &
```

### 2. Build & Run
```bash
npm install
npm run build
npm start
# → runs on http://localhost:8080
```
npm start
# → runs on http://localhost:7071
```

### 3. Open in browser
Go to **http://localhost:8080** — it works standalone outside Teams for development.

For frontend-only development with hot reload:
```bash
cd tabs
npm install
npm run dev
# → runs on http://localhost:53000 with API proxy to localhost:8080
```

## Deploy to Azure

### Azure App Service (Recommended)
Single resource hosts frontend + API as one Express app:

```bash
# Build everything
npm run build

# Deploy via Azure CLI
Compress-Archive -Path server, tabs/dist, node_modules, package.json, web.config -DestinationPath deploy.zip -Force
az webapp deployment source config-zip --resource-group rg-space-reservation --name space-reservation --src deploy.zip
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for full step-by-step instructions including
Azure AD authentication setup (Easy Auth — no client secret needed).

### Connect to real Azure Table Storage
Set the `AZURE_STORAGE_CONNECTION` environment variable in your App Service with your Storage Account connection string.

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
