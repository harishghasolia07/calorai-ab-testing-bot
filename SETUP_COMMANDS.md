# CalorAI Setup Commands

## 🚀 Step 1: Start API Server

```bash
cd "/media/harish/My Disk/Internships Assignments/CalorAI/api-server"
npm run dev
```

**Expected Output**: Server should start on port 3001 without errors

---

## 🔧 Step 2: Configure n8n Workflow

### Open n8n Interface
```bash
# Open in browser
open http://localhost:5678
# Or manually navigate to: http://localhost:5678
```

### Update Telegram Node
1. **Open your Telegram workflow**
2. **Click on the "Telegram Trigger" node**
3. **Update Credentials/Bot Token** to:
   ```
   8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU
   ```
4. **Save the node**

### Update HTTP Request Node
1. **Click on the "HTTP Request" node**
2. **Update URL** to:
   ```
   http://host.docker.internal:3001/api/users/telegram/{{$json.message.from.id}}
   ```
3. **Ensure Method**: POST
4. **Ensure Headers**: Content-Type: application/json
5. **Save the node**

### Activate Workflow
1. **Find the toggle switch** in top-right area (near "Published")
2. **Click toggle** to change from "Inactive" → "Active"
3. **Confirm it shows "Active"**

---

## 🧪 Step 3: Test Telegram Bot

### Basic Testing Commands
```bash
# Check webhook status
curl -s "https://api.telegram.org/bot8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU/getWebhookInfo" | python3 -m json.tool

# Check API server
curl http://localhost:3001/api/users

# Test ngrok tunnel
curl -s http://127.0.0.1:4040/api/tunnels | python3 -m json.tool
```

### Bot Commands to Test
**In Telegram, send to your bot:**

1. **Start Command**:
   ```
   /start
   ```
   *Expected*: Welcome message + A/B test assignment

2. **Meal Logging**:
   ```
   /meal Breakfast - scrambled eggs and toast
   /meal Lunch - chicken salad
   /meal Dinner - pasta with vegetables
   ```

3. **View Commands**:
   ```
   /today
   /history
   /stats
   ```

4. **Edit Commands**:
   ```
   /edit 1 Updated breakfast - oatmeal with fruits
   /delete 2
   ```

---

## 📱 Step 4: Test Mobile App (Optional)

```bash
cd "/media/harish/My Disk/Internships Assignments/CalorAI/mobile-app"

# Install dependencies
npm install

# Start Expo development server
npx expo start

# Follow the QR code or instructions to test on device
```

**Test Features:**
- ✅ Login with Telegram ID
- ✅ Add/Edit/Delete meals
- ✅ Real-time sync
- ✅ Push notifications

---

## 📊 Step 5: Test Analytics Dashboard (Optional)

```bash
cd "/media/harish/My Disk/Internships Assignments/CalorAI/dashboard"

# Install dependencies
npm install

# Start development server
npm run dev

# Open in browser: http://localhost:3000
```

**Test Features:**
- ✅ A/B test distribution
- ✅ User engagement metrics
- ✅ Meal activity charts
- ✅ Onboarding funnel

---

## 🔍 Step 6: Debugging Commands

### Check Running Services
```bash
# Check API server
lsof -i :3001

# Check n8n
curl http://localhost:5678/healthz

# Check ngrok
curl http://127.0.0.1:4040/api/tunnels
```

### View Logs
```bash
# API server logs (if running in background)
tail -f /tmp/api.log

# n8n logs
docker logs n8n

# ngrok logs
tail -f /tmp/ngrok.log
```

### Restart Services if Needed
```bash
# Restart API server
pkill -f "node index.js"
cd "/media/harish/My Disk/Internships Assignments/CalorAI/api-server"
npm run dev

# Restart n8n
docker restart n8n

# Restart ngrok
pkill ngrok
ngrok http 5678 --log=stdout > /tmp/ngrok.log 2>&1 &
```

---

## ✅ Step 7: Final Verification

### Test Complete Flow
1. **Send `/start` to bot** → Should get welcome + A/B assignment
2. **Log meals** → Should save to database
3. **Check `/today`** → Should show logged meals
4. **Open mobile app** → Should sync data
5. **Open dashboard** → Should show analytics

### Check Database
```bash
# Connect to Neon DB (optional)
psql "postgresql://neondb_owner:npg_VMbWdH4BEcU2@ep-cool-voice-a12taxvl-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# Check tables
\dt
SELECT * FROM users LIMIT 5;
SELECT * FROM meals LIMIT 5;
SELECT * FROM events LIMIT 5;
```

---

## 🎯 Success Criteria

- ✅ **Bot responds** to `/start` with A/B test assignment
- ✅ **Meal logging** works via bot commands
- ✅ **API endpoints** return data correctly
- ✅ **Mobile app** syncs with database (if tested)
- ✅ **Dashboard** shows analytics (if tested)

---

## 📝 Notes

- **Bot Token**: `8641720936:AAHvlZW0fFYZPDRxNnQNThc5baqeHSVyVZU`
- **Statsig Key**: `secret-6yqGNJZoomdU4KwrQJtflCo4qTfomXOBHaTgbFG5Xjs`
- **Database**: Neon PostgreSQL (configured)
- **ngrok**: Auto-assigned tunnel URL

---

## 🛠️ Troubleshooting

### Common Issues:
1. **Bot not responding**: Check if n8n workflow is "Active"
2. **API errors**: Ensure API server is running on port 3001
3. **Webhook errors**: Verify ngrok tunnel is accessible
4. **Database errors**: Check Neon connection string

### Get Help:
- Check n8n execution logs in the interface
- Use curl commands to test endpoints
- Review console logs in browser dev tools