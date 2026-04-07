# Space Reservation — Full Deployment Guide

Deploy the app so everyone in your org can access it via browser or Teams.

## Recommended: Azure App Service (Free F1 tier)

One Azure resource hosts both frontend + API as a single Express app.
Built-in Easy Auth for Azure AD login — **no client secret required**.

---

### Step 1: Create Azure Resources (one-time, ~5 min)

#### 1a. Azure Portal → Create App Service
1. Go to https://portal.azure.com
2. Search **"App Services"** → Create → **Web App**
3. Fill in:
   - **Resource Group**: create new, e.g. `rg-space-reservation`
   - **Name**: `space-reservation` (globally unique, becomes `space-reservation.azurewebsites.net`)
   - **Runtime stack**: Node 20 LTS
   - **Region**: East Asia (closest to Beijing)
   - **Pricing plan**: Free F1
4. Click **Review + Create** → **Create**

#### 1b. Create Azure Storage Account (for Table Storage)
1. Azure Portal → Search **"Storage accounts"** → Create
2. Fill in:
   - **Resource Group**: same `rg-space-reservation`
   - **Name**: `spacereservationdata` (globally unique, lowercase)
   - **Region**: East Asia
   - **Performance**: Standard
   - **Redundancy**: LRS (cheapest)
3. Create → Go to resource → **Access keys** → copy **Connection string**

#### 1c. Configure App Settings
1. Go to your App Service → **Settings** → **Environment variables**
2. Add:

| Name | Value |
|------|-------|
| `AZURE_STORAGE_CONNECTION` | *(paste Storage Account connection string)* |

#### 1d. Enable Azure AD Authentication (Easy Auth — no secret needed!)
1. Go to your App Service → **Settings** → **Authentication**
2. Click **Add identity provider**
3. Select **Microsoft**
4. Keep defaults:
   - **App registration type**: Create new
   - **Supported account types**: Current tenant - Single tenant
5. Click **Add**

> Easy Auth handles AAD login automatically at the platform level.
> No client secret or app registration manual setup needed!

---

### Step 2: Build & Deploy (~3 min)

```powershell
cd C:\Repos\space-reservation

# Build everything (frontend + server)
npm run build

# Deploy using Azure CLI
az webapp deploy --resource-group rg-space-reservation --name space-reservation --src-path . --type zip
```

Or use **ZIP deploy** manually:
```powershell
# Create deployment zip (includes server/dist, tabs/dist, node_modules, web.config)
Compress-Archive -Path server, tabs/dist, node_modules, package.json, web.config -DestinationPath deploy.zip -Force

# Deploy via Azure CLI
az webapp deployment source config-zip --resource-group rg-space-reservation --name space-reservation --src deploy.zip
```

Your app is live at:
**https://\<your-app-name\>.azurewebsites.net**

---

### Step 3: Install in Teams (optional, ~3 min)

#### Option A: Sideload (for testing)
1. Edit `appPackage/manifest.json`:
   - Replace `{{APP_ID}}` with a new GUID (run `[guid]::NewGuid()` in PowerShell)
   - Replace `{{TAB_ENDPOINT}}` with `https://<your-app-name>.azurewebsites.net`
   - Replace `{{TAB_DOMAIN}}` with `<your-app-name>.azurewebsites.net`
2. Create two 32x32 and 192x192 PNG icons named `outline.png` and `color.png` in `appPackage/`
3. Zip the `appPackage/` folder
4. Teams → Apps → **Manage your apps** → **Upload a custom app** → select the zip

#### Option B: Org-wide deployment (recommended)
1. Same as Option A to create the zip
2. Ask your **Teams Admin** to:
   - Go to **Teams Admin Center** → **Manage apps** → **Upload**
   - Set app policy to make it available to your team/org
3. Everyone will see it in their Teams app list

---

### Step 4: Share the Link

Once deployed, share via:
- **Direct URL**: `https://<your-app-name>.azurewebsites.net`
- **Teams**: Pin the tab in a channel → everyone in that channel sees it
- **Email/Chat**: Just send the link — Easy Auth ensures only company accounts can access

---

## Architecture (Production)

```
Browser / Teams Tab
     │
     ▼  HTTPS (Azure AD Easy Auth)
┌─────────────────────────────────┐
│  Azure App Service (Free F1)    │
│  ├── Express.js server          │
│  ├── Frontend: React SPA        │
│  └── API: /api/* routes         │
└──────────┬──────────────────────┘
           │
           ▼
┌──────────────────────────┐
│  Azure Table Storage     │
│  (pay-per-use, ~$0.01/mo)│
└──────────────────────────┘
```

## Cost Estimate

| Resource | Tier | Monthly Cost |
|----------|------|-------------|
| App Service | Free F1 | $0 |
| Azure Table Storage | Pay-per-use | ~$0.01 |
| Azure AD (Easy Auth) | Included with M365 | $0 |
| **Total** | | **~$0.01/month** |

## Updating After Deployment

When you make changes:
```powershell
cd C:\Repos\space-reservation
npm run build
Compress-Archive -Path server, tabs/dist, node_modules, package.json, web.config -DestinationPath deploy.zip -Force
az webapp deployment source config-zip --resource-group rg-space-reservation --name space-reservation --src deploy.zip
```

## Adding More Rooms Later

Use the API directly:
```powershell
Invoke-RestMethod -Uri "https://<your-app-url>/api/spaces" -Method POST -ContentType "application/json" -Body '{
  "id": "game-room",
  "displayName": "Game Room",
  "location": "Beijing, Building 2, Floor 2",
  "slotDurationMin": 60,
  "openTime": "10:00",
  "closeTime": "20:00"
}'
```

## Local Development

```powershell
# Start storage emulator
azurite --silent --location .azurite

# Build & run
npm run build
npm start
# → http://localhost:8080
```
