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
cd "/media/harish/My Disk/Internships Assignments/CalorAI"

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

### Verify Environment Configuration
```bash
# Check .env.local exists and has correct values
cat .env.local

# Should contain:
# statsig_server_key=secret-6yqGNJZoomdU4KwrQJtflCo4qTfomXOBHaTgbFG5Xjs
# bot_token=8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU
# neon_connection_string=postgresql://neondb_owner:npg_VMbWdH4BEcU2@ep-cool-voice-a12taxvl-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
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

# Set webhook (replace workflow ID if different)
curl -X POST "https://api.telegram.org/bot8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\": \"$WEBHOOK_URL/webhook/69ae73c8-532c-4d6b-bb9d-514be8d218db\"}"

# Verify webhook is set
curl -s "https://api.telegram.org/bot8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU/getWebhookInfo" | python3 -m json.tool
```

**Expected Output**: Should show webhook URL is set without errors.

---

## 🗄️ Step 4: Setup Database (Already Done)

The Neon database is already configured. To verify:

```bash
# Test database connection (optional)
# psql "postgresql://neondb_owner:npg_VMbWdH4BEcU2@ep-cool-voice-a12taxvl-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
echo "Database is pre-configured and ready"
```

---

## 🚀 Step 5: Start API Server

```bash
cd "/media/harish/My Disk/Internships Assignments/CalorAI/api-server"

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
   - **Bot Token**: `8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU`
3. **Save the credential**

### Configure HTTP Request Node
1. **Click on "HTTP Request" node**
2. **Set URL**: `http://host.docker.internal:3001/api/users/telegram/{{$json.message.from.id}}`
3. **Set Method**: `POST`
4. **Set Headers**: `Content-Type: application/json`
5. **Save the node**

### Configure Statsig/Response Nodes
1. **Update any Statsig credentials** if needed
2. **Ensure all nodes are connected** properly

### Activate Workflow
1. **Find toggle switch** in top-right (near "Published")
2. **Click toggle**: "Inactive" → "Active"
3. **Confirm it shows "Active"** (blue/green)

---

## 🧪 Step 7: Test Complete System

### Verify All Services Running
```bash
# Check API server (new terminal)
curl http://localhost:3001/api/users
# Expected: {"error":"Route not found"} (means server is running)

# Check n8n
curl http://localhost:5678/healthz
# Expected: {"status":"ok"}

# Check ngrok tunnel
curl -s http://127.0.0.1:4040/api/tunnels | python3 -m json.tool
# Expected: Shows tunnel details

# Check webhook
curl -s "https://api.telegram.org/bot8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU/getWebhookInfo" | python3 -m json.tool
# Expected: Shows webhook URL without errors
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
   ```

4. **Edit Commands**:
   ```
   /edit 1 Updated breakfast
   /delete 2
   ```

---

## 📱 Step 8: Test Mobile App (Optional)

```bash
# New terminal
cd "/media/harish/My Disk/Internships Assignments/CalorAI/mobile-app"

# Start Expo
npx expo start

# Scan QR code with Expo Go app
# Or press 'w' for web version
```

---

## 📊 Step 9: Test Dashboard (Optional)

```bash
# New terminal
cd "/media/harish/My Disk/Internships Assignments/CalorAI/dashboard"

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

### Check Logs if Issues
```bash
# API server logs
# (Check the terminal where npm run dev is running)

# n8n logs
docker logs n8n

# ngrok logs
tail -f /tmp/ngrok.log

# n8n execution logs
# (Check in n8n web interface under "Executions")
```

---

## 🛠️ Troubleshooting Commands

### Restart Everything
```bash
# 1. Stop all services
pkill -f "node index.js"  # API server
docker stop n8n
pkill ngrok

# 2. Start ngrok
nohup ngrok http 5678 --log=stdout > /tmp/ngrok.log 2>&1 &
sleep 5

# 3. Get new webhook URL and restart n8n
WEBHOOK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels | python3 -c "import sys,json; print(json.load(sys.stdin)['tunnels'][0]['public_url'])")
docker rm n8n
docker run -d --name n8n -p 5678:5678 \
  -e WEBHOOK_URL="$WEBHOOK_URL" \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n
sleep 10

# 4. Update webhook
curl -X POST "https://api.telegram.org/bot8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\": \"$WEBHOOK_URL/webhook/69ae73c8-532c-4d6b-bb9d-514be8d218db\"}"

# 5. Start API server
cd "/media/harish/My Disk/Internships Assignments/CalorAI/api-server"
npm run dev
```

### Check Process Status
```bash
# Check what's running
lsof -i :3001  # API server
lsof -i :5678  # n8n
lsof -i :4040  # ngrok admin
ps aux | grep ngrok
docker ps
```

---

## 📝 Important Notes

- **Keep terminals open**: API server and any other services need to stay running
- **ngrok URL changes**: If you restart ngrok, you need to update the webhook
- **n8n must be Active**: Toggle must be on for webhooks to work
- **Docker required**: n8n runs in Docker container
- **Bot token**: Must match in .env.local and n8n credentials

## 🎯 Success Criteria

When everything works:
- ✅ Bot responds to `/start` with A/B assignment
- ✅ `/meal` commands log to database
- ✅ `/today` shows logged meals
- ✅ API endpoints return data
- ✅ Mobile app syncs (if tested)
- ✅ Dashboard shows analytics (if tested)