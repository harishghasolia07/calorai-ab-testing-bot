# CalorAI - Health Tracking Telegram Bot with A/B Testing

A comprehensive health tracking solution featuring a Telegram chatbot with A/B tested onboarding, an Expo mobile app, push notifications, and an analytics dashboard.

## Project Overview

This project implements a complete CalorAI solution to test the hypothesis that structured onboarding improves user retention. It includes:

- **Telegram Chatbot** with A/B tested onboarding flow (n8n + Statsig)
- **Health Chatbot** for meal logging, editing, and deletion
- **Expo Mobile App** with real-time sync to Telegram
- **Push Notifications** for daily reminders and summaries
- **Analytics Dashboard** for visualizing A/B test results

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Telegram    │  │  Expo Go     │  │  Analytics Dashboard │  │
│  │  Bot         │  │  Mobile App  │  │  (Next.js)           │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼─────────────────┼─────────────────────┼───────────────┘
          │                 │                     │
          ▼                 ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                      n8n Workflow Engine                         │
│  • Telegram Webhook Handler  •  A/B Test Assignment (Statsig)   │
│  • Push Notification Scheduler                                  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REST API Server (Express)                      │
│  • User Management     • Meal CRUD      • Event Logging         │
│  • Analytics Endpoints • Push Token Management                 │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      External Services                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Statsig    │  │   Neon DB    │  │  Expo Push Service   │  │
│  │  (A/B Test)  │  │ (PostgreSQL) │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Component | Technology | Why |
|-----------|------------|-----|
| Workflow Engine | n8n (Docker) | Visual workflow builder, native Telegram integration, easy webhook handling |
| A/B Testing | Statsig | Industry-standard feature flagging and experimentation platform |
| Database | Neon DB (PostgreSQL) | High-performance serverless Postgres, excellent free tier |
| API Server | Express.js | RESTful API to connect n8n + mobile app to database |
| Mobile App | Expo + React Native | Cross-platform, fast development, easy push notifications |
| Dashboard | Next.js + Recharts | SSR, great developer experience, beautiful charts |

## Project Structure

```
CalorAI/
├── README.md                 # This file
├── EVALUATION_PLAN.md        # A/B test evaluation framework
├── n8n/
│   └── workflows/            # Exported n8n workflow JSONs
├── api-server/               # Express.js REST API
│   ├── package.json
│   ├── index.js
│   └── scripts/
│       └── migrate.js        # Database migration script
├── mobile-app/               # Expo React Native app
├── dashboard/                # Next.js analytics dashboard
└── supabase/                 # Legacy folder (replaced by Neon)
    └── migrations/           # SQL migration files (reference)
```

## Setup Instructions

### Prerequisites

- Docker installed
- Node.js 18+ installed
- Telegram account
- Neon DB account (free tier works)
- Statsig account (free tier works)

### 1. Clone and Setup

```bash
git clone https://github.com/your-username/calorai.git
cd calorai
```

### 2. Set Up Neon DB

1. Create a new project at [neon.tech](https://neon.tech)
2. Get your connection string from the dashboard
3. Set up the API server:
   ```bash
   cd api-server
   npm install
   cp .env.example .env
   # Edit .env with your DATABASE_URL
   npm run migrate
   npm run dev
   ```

### 3. Set Up Statsig

1. Create account at [statsig.com](https://statsig.com)
2. Create a new experiment: `onboarding_flow_test`
3. Add variants: `control` (50%), `test` (50%)
4. Get your Server Secret Key from Settings

### 4. Create Telegram Bot

1. Open Telegram and message [@BotFather](https://t.me/BotFather)
2. Send `/newbot` and follow prompts
3. Save the bot token

### 5. Start n8n

```bash
docker run -d --name n8n -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n

# For webhook support, expose with ngrok:
ngrok http 5678
```

### 6. Import n8n Workflows

1. Open n8n at http://localhost:5678
2. Import workflows from `n8n/workflows/`
3. Configure credentials:
   - Telegram Bot Token
   - API Server URL (http://localhost:3001)
   - Statsig Server Secret Key

### 7. Set Up Mobile App

```bash
cd mobile-app
npm install
cp .env.example .env.local
# Edit .env.local with your API server URL
npx expo start
```

### 8. Set Up Dashboard

```bash
cd dashboard
npm install
cp .env.example .env.local
# Edit .env.local with your API server URL
npm run dev
```

## Environment Variables

Create `.env` files in each project directory:

**API Server (`api-server/.env`):**
```env
# Database
DATABASE_URL=postgresql://username:password@your-neon-db.neon.tech/database?sslmode=require

# Server
PORT=3001
NODE_ENV=development
```

**n8n (configure via UI):**
- Telegram Bot Token
- Statsig Server Secret Key
- API Server Base URL: `http://localhost:3001`

**Mobile App & Dashboard:**
```env
# API Server
API_BASE_URL=http://localhost:3001

# Expo (for push notifications)
EXPO_ACCESS_TOKEN=your-expo-token
```

## Bot Commands

| Command | Description |
|---------|-------------|
| `/start` | Start the bot, triggers A/B test assignment |
| `/meal <description>` | Log a new meal |
| `/today` | View today's meals |
| `/edit <id> <new description>` | Edit a meal |
| `/delete <id>` | Delete a meal |
| `/history` | View meal history (last 7 days) |

## A/B Test Details

See [EVALUATION_PLAN.md](./EVALUATION_PLAN.md) for the complete evaluation framework including:

- Primary metric: Day-3 Return Rate
- Guardrail metrics: Bot block rate, Error rate
- Decision framework: Ship, Iterate, or Kill criteria

## Assumptions and Trade-offs

### Assumptions
- Users have Telegram installed and active
- Day-3 return rate correlates with long-term retention
- 50/50 split provides adequate power for detection

### Trade-offs
- **n8n over custom server**: Chose n8n for visual workflow editing and faster iteration, sacrificing some flexibility
- **Neon DB + Express API**: Custom REST API provides full control but requires more setup than Supabase's built-in features
- **3-step onboarding**: Kept short to minimize drop-off, but may not capture all useful preferences

## Time Breakdown

| Task | Time Spent |
|------|------------|
| Phase 1: Foundation Setup | TBD |
| Phase 2: A/B Test Chatbot | TBD |
| Phase 3: Health Chatbot | TBD |
| Phase 4: Expo Mobile App | TBD |
| Phase 5: Push Notifications | TBD |
| Phase 6: Analytics Dashboard | TBD |
| Documentation & Video | TBD |
| **Total** | **TBD** |

## Future Improvements

With more time, I would add:

1. **AI-powered meal analysis** - Use vision models to analyze meal photos
2. **Calorie estimation** - Integrate nutrition API for automatic calorie tracking
3. **Personalized recommendations** - Use onboarding data for tailored tips
4. **Multi-language support** - Internationalize the bot and app
5. **Advanced analytics** - Cohort analysis, funnel visualization, statistical significance indicators

## License

MIT
