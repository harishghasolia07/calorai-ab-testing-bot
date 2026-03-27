# CalorAI Complete Setup Guide - From Scratch

## 📋 Prerequisites Check

```bash
# Check if required tools are installed
docker --version
node --version
npm --version
curl --version

# If any are missing, install them first
```

---

## 🏗️ Step 0: Initial Project Setup

### Install Project Dependencies
```bash
cd "/path/to/your/CalorAI"

# Install API server dependencies
cd api-server
npm install
cd ..

# Install mobile app dependencies (optional)
cd mobile-app
npm install
cd ..

# Install dashboard dependencies (optional)
cd dashboard
npm install
cd ..
```

### Setup Environment Variables
```bash
# Copy .env.example to .env.local and fill in your credentials
cp .env.local.example .env.local

# Edit with your actual values:
# - Get Statsig key from: https://console.statsig.com/
# - Get Bot token from: @BotFather on Telegram
# - Get Neon connection string from: https://neon.tech/
nano .env.local
```

**Your .env.local should contain:**
```bash
statsig_server_key=YOUR_STATSIG_SERVER_KEY_HERE
bot_token=YOUR_TELEGRAM_BOT_TOKEN_HERE
neon_connection_string=YOUR_NEON_DATABASE_URL_HERE
```

---

## 🐳 Step 1: Setup Docker and n8n

### Start Docker Service
```bash
# Start Docker service (if not running)
sudo systemctl start docker
sudo systemctl enable docker

# Verify Docker is running
docker ps
```

### Setup n8n with Docker
```bash
# Remove any existing n8n container
docker stop n8n 2>/dev/null || true
docker rm n8n 2>/dev/null || true

# Create n8n data volume
docker volume create n8n_data

# Start n8n (will start without WEBHOOK_URL first)
docker run -d --name n8n -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n

# Wait for n8n to start
sleep 10

# Check n8n is running
curl http://localhost:5678/healthz
```

**Expected Output**: `{"status":"ok"}`

---

## 🌐 Step 2: Setup ngrok Tunnel

### Install ngrok (if not installed)
```bash
# Install ngrok via snap (Ubuntu/Linux)
sudo snap install ngrok

# Or download from https://ngrok.com/download
```

### Start ngrok Tunnel
```bash
# Start ngrok tunnel for n8n
nohup ngrok http 5678 --log=stdout > /tmp/ngrok.log 2>&1 &

# Wait for tunnel to establish
sleep 5

# Get tunnel URL
curl -s http://127.0.0.1:4040/api/tunnels | python3 -m json.tool
```

**Copy the HTTPS URL** (e.g., `https://abc123.ngrok-free.app`) - you'll need this next.

### Restart n8n with Webhook URL
```bash
# Get the ngrok URL (replace with your actual URL from above)
WEBHOOK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels | python3 -c "import sys,json; print(json.load(sys.stdin)['tunnels'][0]['public_url'])")

echo "Webhook URL: $WEBHOOK_URL"

# Stop and restart n8n with webhook URL
docker stop n8n && docker rm n8n

docker run -d --name n8n -p 5678:5678 \
  -e WEBHOOK_URL="$WEBHOOK_URL" \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n

# Wait for restart
sleep 10

# Verify n8n is running
curl http://localhost:5678/healthz
```

---

## 🤖 Step 3: Configure Telegram Webhook

### Set Telegram Webhook
```bash
# Get current ngrok URL
WEBHOOK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels | python3 -c "import sys,json; print(json.load(sys.stdin)['tunnels'][0]['public_url'])")

# Get your bot token from .env.local
BOT_TOKEN=$(grep bot_token .env.local | cut -d'=' -f2)

# Get your n8n workflow webhook ID (from n8n UI)
WORKFLOW_WEBHOOK_ID="YOUR_WORKFLOW_WEBHOOK_ID"

# Set webhook
curl -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\": \"$WEBHOOK_URL/webhook/$WORKFLOW_WEBHOOK_ID\"}"

# Verify webhook is set
curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo" | python3 -m json.tool
```

**Expected Output**: Should show webhook URL is set without errors.

---

## 🗄️ Step 4: Setup Database

The Neon database is already configured via environment variables.

```bash
# Test database connection (optional - requires psql installed)
# CONNECTION_STRING=$(grep neon_connection_string .env.local | cut -d'=' -f2)
# psql "$CONNECTION_STRING"

echo "Database is configured via .env.local"
```

---

## 🚀 Step 5: Start API Server

```bash
cd api-server

# Kill any existing API server
pkill -f "node index.js" 2>/dev/null || true

# Start API server
npm run dev
```

**Expected Output**: Server should start on port 3001 without errors

**Leave this terminal open** and open a new terminal for next steps.

---

## 🔧 Step 6: Configure n8n Workflow

### Open n8n Interface
```bash
# Open in browser (new terminal)
xdg-open http://localhost:5678
# Or manually navigate to: http://localhost:5678
```

### Create/Import Workflow
1. **Create New Workflow** or **Import existing workflow**
2. **Import the workflow JSON** from `n8n/workflows/telegram-bot.json`

### Configure Telegram Trigger Node
1. **Click on "Telegram Trigger" node**
2. **Create new credential** or **update existing**:
   - **Bot Token**: Use your bot token from .env.local
3. **Save the credential**

### Configure HTTP Request Node
1. **Click on "HTTP Request" node**
2. **Set URL**: `http://host.docker.internal:3001/api/users/telegram/{{$json.message.from.id}}`
3. **Set Method**: `POST`
4. **Set Headers**: `Content-Type: application/json`
5. **Save the node**

### Activate Workflow
1. **Find toggle switch** in top-right (near "Published")
2. **Click toggle**: "Inactive" → "Active"
3. **Confirm it shows "Active"** (blue/green)

---

## 🧪 Step 7: Test Complete System

### Verify All Services Running
```bash
# Check API server (new terminal)
curl http://localhost:3001/health

# Check n8n
curl http://localhost:5678/healthz

# Check ngrok tunnel
curl -s http://127.0.0.1:4040/api/tunnels | python3 -m json.tool

# Check webhook (use your bot token)
BOT_TOKEN=$(grep bot_token .env.local | cut -d'=' -f2)
curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo" | python3 -m json.tool
```

### Test Telegram Bot
**In Telegram, find your bot and test:**

1. **Basic Test**:
   ```
   /start
   ```
   *Expected*: Welcome message + A/B test assignment

2. **Meal Logging**:
   ```
   /meal Breakfast - scrambled eggs and toast
   /meal Lunch - chicken salad
   ```

3. **View Commands**:
   ```
   /today
   /history
   /stats
   ```

---

## 📱 Step 8: Test Mobile App (Optional)

```bash
# New terminal
cd mobile-app

# Start Expo
npx expo start

# Scan QR code with Expo Go app
# Or press 'w' for web version
```

---

## 📊 Step 9: Test Dashboard (Optional)

```bash
# New terminal
cd dashboard

# Start dashboard
npm run dev

# Open browser to: http://localhost:3000
```

---

## ✅ Step 10: Final Verification

### Complete Flow Test
1. ✅ **n8n active** and responding
2. ✅ **API server** running on 3001
3. ✅ **ngrok tunnel** exposing n8n
4. ✅ **Telegram webhook** configured
5. ✅ **Bot responds** to `/start`
6. ✅ **Meal logging** works
7. ✅ **Database** stores data

---

## 🔒 Security Notes

**IMPORTANT:** Never commit these files with real credentials:
- `.env.local` (already in .gitignore)
- Any files containing bot tokens, API keys, or database passwords
- Always use placeholder values in documentation

**Credentials to Keep Secret:**
- Telegram Bot Token
- Statsig Server Key
- Neon Database Connection String
- Any API keys or passwords

---

## 📝 Important Notes

- **Keep terminals open**: API server and services need to stay running
- **ngrok URL changes**: If you restart ngrok, update the webhook
- **n8n must be Active**: Toggle must be on for webhooks to work
- **Docker required**: n8n runs in Docker container
- **Environment variables**: All credentials in .env.local
