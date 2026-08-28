# MobiMind AI — Your AI Mobility Copilot

MobiMind AI is an intelligent, weather-aware Smart Mobility platform. It assists commuters, cargo fleets, campus managers, and emergency ambulance dispatchers in making faster, cheaper, and safer transit decisions.

---

## 🚀 Key Features

1.  **Commuter Journey Planner**: Weather-aware multi-modal routing, safety estimations, and custom travel preferences.
2.  **Voice Journey Copilot**: Natural-language intent extraction and speech-to-text routing inputs.
3.  **What-If Scenario Simulator**: Simulates weather delays, gridlock, and accident impacts on candidate routes.
4.  **Parking Intelligence**: Predicts parking occupancy levels and recommends slots based on walking distance.
5.  **Fleet Optimizer**: AI delivery stop sequencing, distance savings, and capacity dispatching.
6.  **Campus Transit Monitor**: Gate congestion delays, shuttle utilization meters, and dispatch advice.
7.  **Emergency Console**: ambulance routing, hospital capacity ranks, and voice-activated rerouting.

---

## 🛠️ Technology Stack

*   **Frontend**: React.js, Vite, TypeScript, Tailwind CSS, Leaflet Mapping.
*   **Backend**: Node.js, Express.js, TypeScript, REST API, Zod validations, Helmet.
*   **Database**: Supabase PostgreSQL (Migrations, RLS policies, custom enums).
*   **AI Integration**: `@google/genai` (structured JSON schemas, fallbacks).

---

## ⚙️ Local Development Setup

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in the project root:
```bash
cp .env.example .env
```
Fill in the configuration details. If `GEMINI_API_KEY` is not provided, MobiMind automatically runs in offline mock/simulation mode.

### 2. Install Dependencies
Run the master installer from the root workspace directory:
```bash
npm run install:all
```

### 3. Run Migrations & Seeds on Supabase
If using Supabase CLI:
```bash
supabase migration up
```
Or copy the SQL contents of [supabase/migrations/20260828000000_init_mobimind.sql](file:///c:/Users/HP/Mova/supabase/migrations/20260828000000_init_mobimind.sql) and [supabase/seed.sql](file:///c:/Users/HP/Mova/supabase/seed.sql) into the Supabase SQL editor.

### 4. Start Development Servers
Start both client and server concurrently:
```bash
npm run dev
```
*   **Client URL**: `http://localhost:5173`
*   **Server URL**: `http://localhost:5000`

---

## 🧪 Testing

Execute the test suites (validating Zod schemas and route weight scorers):
```bash
npm run test:server
```

---

## 🚨 Emergency Safety Disclaimer

> [!WARNING]
> **Advisory Operations Only**: MobiMind AI is an advisory decision-support tool. It does not replace professional emergency dispatch protocols, official navigation instructions, or medical transport personnel. Dispatchers must always verify physical road accessibility with local authorities.
