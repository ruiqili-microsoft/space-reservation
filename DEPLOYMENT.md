# Space Reservation — Full Deployment Guide

Deploy the app so everyone in your org can access it via browser or Teams.

## Recommended: Azure Static Web Apps (simplest, cheapest)

One Azure resource hosts both frontend + API. Built-in Azure AD auth.
Cost: **Free tier** handles this easily.

---

### Step 1: Create Azure Resources (one-time, ~5 min)

#### 1a. Azure Portal → Create Static Web App
1. Go to https://portal.azure.com
2. Search **"Static Web Apps"** → Create
3. Fill in:
   - **Resource Group**: create new, e.g. `rg-space-reservation`
   - **Name**: `space-reservation`
   - **Plan**: Free
   - **Region**: East Asia (closest to Beijing)
   - **Deployment source**: Other (we'll deploy manually)
4. Click **Review + Create** → **Create**
5. Once created, go to the resource → **Overview** → copy **Deployment token**

#### 1b. Create Azure Storage Account (for Table Storage)
1. Azure Portal → Search **"Storage accounts"** → Create
2. Fill in:
   - **Resource Group**: same `rg-space-reservation`
   - **Name**: `spacereservationdata` (globally unique, lowercase)
   - **Region**: East Asia
   - **Performance**: Standard
   - **Redundancy**: LRS (cheapest)
3. Create → Go to resource → **Access keys** → copy **Connection string**

#### 1c. Configure the Static Web App
1. Go to your Static Web App → **Configuration** → **Application settings**
2. Add these settings:

| Name | Value |
|------|-------|
| `AzureWebJobsStorage` | *(paste Storage Account connection string)* |
| `AAD_CLIENT_ID` | *(from Step 2 below)* |
| `AAD_CLIENT_SECRET` | *(from Step 2 below)* |

---

### Step 2: Register Azure AD App (for company login, ~5 min)

1. Go to https://portal.azure.com → **Azure Active Directory** → **App registrations** → **New registration**
2. Fill in:
   - **Name**: `Space Reservation`
   - **Supported account types**: "Accounts in this organizational directory only" (Microsoft only)
   - **Redirect URI**: Web → `https://<your-swa-name>.azurestaticapps.net/.auth/login/aad/callback`
3. Click **Register**
4. Copy **Application (client) ID** → this is your `AAD_CLIENT_ID`
5. Go to **Certificates & secrets** → **New client secret** → copy the **Value** → this is your `AAD_CLIENT_SECRET`
6. Go to **Authentication** → ensure the redirect URI is correct

Now paste both values into the Static Web App Configuration (Step 1c).

---

### Step 3: Build & Deploy (~2 min)

Run these commands from `C:\Repos\space-reservation`:

```powershell
# Install SWA CLI (one-time)
npm install -g @azure/static-web-apps-cli

# Build frontend
cd tabs
npm run build
cd ..

# Build API
cd api
npm run build
cd ..

# Deploy (paste your deployment token)
swa deploy ./tabs/dist --api-location ./api --deployment-token <YOUR_TOKEN>
```

That's it. Your app is live at:
**https://\<your-swa-name\>.azurestaticapps.net**

---

### Step 4: Install in Teams (optional, ~3 min)

#### Option A: Sideload (for testing)
1. Edit `appPackage/manifest.json`:
   - Replace `{{APP_ID}}` with a new GUID (run `[guid]::NewGuid()` in PowerShell)
   - Replace `{{TAB_ENDPOINT}}` with `https://<your-swa-name>.azurestaticapps.net`
   - Replace `{{TAB_DOMAIN}}` with `<your-swa-name>.azurestaticapps.net`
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

### Step 5: Share the Link

Once deployed, share via:
- **Direct URL**: `https://<your-swa-name>.azurestaticapps.net`
- **Teams**: Pin the tab in a channel → everyone in that channel sees it
- **Email/Chat**: Just send the link — AAD auth ensures only company accounts can access

---

## Architecture (Production)

```
Browser / Teams Tab
     │
     ▼  HTTPS (Azure AD SSO)
┌─────────────────────────────────┐
│  Azure Static Web Apps (Free)   │
│  ├── Frontend: React SPA        │
│  └── API: Azure Functions        │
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
| Static Web App | Free | $0 |
| Azure Functions (bundled) | Free | $0 |
| Azure Table Storage | Pay-per-use | ~$0.01 |
| Azure AD | Included with M365 | $0 |
| **Total** | | **~$0.01/month** |

## Updating After Deployment

When you make changes:
```powershell
cd C:\Repos\space-reservation
cd tabs && npm run build && cd ..
cd api && npm run build && cd ..
swa deploy ./tabs/dist --api-location ./api --deployment-token <YOUR_TOKEN>
```

## Adding More Rooms Later

Use the API directly:
```powershell
Invoke-RestMethod -Uri "https://<your-swa-url>/api/spaces" -Method POST -ContentType "application/json" -Body '{
  "id": "game-room",
  "displayName": "Game Room",
  "location": "Beijing, Building 2, Floor 2",
  "slotDurationMin": 60,
  "openTime": "10:00",
  "closeTime": "20:00"
}'
```

Or add them in `api/src/functions/index.ts` defaults and redeploy.
