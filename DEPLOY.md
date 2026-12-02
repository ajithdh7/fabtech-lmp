# How to get a live link for LMP
## Deploy to Railway.app (Free)

Follow these steps exactly — you will have a live URL in about 20 minutes.

---

## PART 1 — Upload your code to GitHub

### Step 1 — Create a GitHub account
Go to https://github.com and sign up for free.

### Step 2 — Install Git on your computer
- Windows: https://git-scm.com/download/win → download and install
- Mac: open Terminal and type `git --version` (it installs automatically)

### Step 3 — Create a new repository on GitHub
1. Go to https://github.com/new
2. Repository name: `fabtech-lmp`
3. Set to **Private**
4. Click **Create repository**

### Step 4 — Upload your code
Open a terminal (Command Prompt on Windows, Terminal on Mac) inside the `lmp-app` folder and run these commands one by one:

```bash
git init
git add .
git commit -m "Initial LMP commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fabtech-lmp.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

---

## PART 2 — Deploy on Railway

### Step 5 — Create a Railway account
Go to https://railway.app and sign up with your GitHub account.

### Step 6 — Create a new project
1. Click **New Project**
2. Click **Deploy from GitHub repo**
3. Select `fabtech-lmp`

### Step 7 — Add a PostgreSQL database
1. Inside your project, click **+ New**
2. Click **Database → Add PostgreSQL**
3. Wait 30 seconds for it to start

### Step 8 — Deploy the backend (server)
1. Click **+ New → GitHub Repo** again → select `fabtech-lmp`
2. When it asks for the root directory, type: `server`
3. Railway will detect Node.js automatically

Now add these environment variables (click **Variables** tab):
```
PORT              = 5000
JWT_SECRET        = fabtech_lmp_secret_2025
JWT_EXPIRES_IN    = 7d
DB_HOST           = (copy from your PostgreSQL service → Variables → PGHOST)
DB_PORT           = (copy PGPORT)
DB_NAME           = (copy PGDATABASE)
DB_USER           = (copy PGUSER)
DB_PASSWORD       = (copy PGPASSWORD)
UPLOAD_DIR        = uploads
MAX_FILE_SIZE     = 10485760
```

4. Click **Deploy**
5. Once deployed, click **Settings → Networking → Generate Domain**
6. Copy the URL — it looks like: `https://fabtech-lmp-server.railway.app`

### Step 9 — Seed the database
1. In Railway, click your server service
2. Click the **Shell** tab
3. Type: `node seed.js` and press Enter
4. You should see: "✓ Fabtech users created"

### Step 10 — Deploy the frontend (client)
1. Click **+ New → GitHub Repo** → select `fabtech-lmp` again
2. Root directory: `client`
3. Build command: `npm run build`
4. Start command: leave blank (Railway handles static files)

Add this environment variable:
```
VITE_API_URL = https://fabtech-lmp-server.railway.app
```
(use the actual URL from Step 8)

5. Click **Deploy**
6. Click **Settings → Networking → Generate Domain**
7. Copy this URL — this is your **live link!**

---

## Your live app

| What          | URL                                        |
|---------------|--------------------------------------------|
| Frontend      | https://fabtech-lmp.railway.app            |
| Backend API   | https://fabtech-lmp-server.railway.app/api |

Share the frontend URL with anyone — they can log in with:
- jyothish@fabtech.ae / admin123
- jeffrey@fabtech.ae / pass123
- glorian@fabtech.ae / pass123
- stephan@fabtech.ae / pass123

---

## Troubleshooting

**"Cannot connect to database"**
→ Make sure DB_HOST, DB_USER, DB_PASSWORD match exactly from the PostgreSQL service Variables tab.

**"CORS error" in browser**
→ Go to server Variables → add: `CLIENT_URL = https://your-frontend-url.railway.app`

**Login not working**
→ Make sure you ran `node seed.js` in the server shell (Step 9).

**Build failing**
→ Make sure VITE_API_URL is set correctly in the client Variables tab.
