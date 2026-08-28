# MobiMind AI — Hackathon Demo Script (3-5 Minutes)

This script guides presenters through a step-by-step demonstration of MobiMind AI's features.

---

## 🎙️ Introduction (30 Seconds)
*   **Action**: Open the Landing Page (`/`).
*   **Talking Points**:
    *   "Welcome to MobiMind AI — Your AI-powered Smart Mobility Copilot."
    *   "Urban mobility is too complex for simple shortest-path algorithms. MobiMind calculates a dynamic, weighted **Mobility Score** balancing time, cost, safety risk, and weather factors."
    *   "MobiMind coordinates four verticals: Commuter Journeys, Fleet Logistics, Campus Transit, and Emergency Dispatch."

---

## 🚗 Step 1: Landing & Quick Login (30 Seconds)
*   **Action**: Click "Operator Access" or "Get Started" to navigate to the Login screen. Under the "Quick Operator Login" section:
    *   Click **Commuter**.
*   **Talking Points**:
    *   "We are now entering the Sandbox workspace. The platform uses Supabase Auth for production role-aware logins."
    *   "To make evaluations simple, we have integrated a sandbox bypass panel to let us test all operator roles instantly."

---

## 🗺️ Step 2: Commuter Journey & Voice Input (60 Seconds)
*   **Action**: In the Journey Assistant view:
    *   Click the **Microphone** icon.
    *   Say: *"Take me from College Hub to Railway Station. I want the safest option."*
    *   Verify the fields auto-fill. Click **Request Route Options**.
*   **Talking Points**:
    *   "Our system supports Web Speech voice parsing. Gemini parses natural language requests, extracting coordinates and optimization goals."
    *   "Notice how candidate routes display. We see safety estimates, weather risks, and cost metrics calculated by the scoring engine."
    *   "The Leaflet Map draws route options, and our **Copilot Advisory** panel uses Gemini to explain the tradeoffs in simple terms."

---

## ⛈️ Step 3: What-If Scenario Simulator (45 Seconds)
*   **Action**: Click **What-If Simulator** in the sidebar.
    *   Set **Weather State** to **Heavy Rain**.
    *   Set **Congestion** to **Gridlock**.
    *   Click **Compute Simulation**.
*   **Talking Points**:
    *   "What happens when unexpected disruptions strike? With our Simulator, we can perturb weather and traffic levels."
    *   "We see Route A (Highway) degrade from 18 to 32 minutes due to hydroplaning risk. The AI automatically recommends Route B (Local Streets) as the safer, more reliable bypass."

---

## 📦 Step 4: Fleet & Campus Intelligence (45 Seconds)
*   **Action**: Use the bottom sandbox panel to switch to **Fleet Manager**.
    *   Click **Run Route Sequence Optimizer**.
*   **Talking Points**:
    *   "For Logistics operations, MobiMind sorts multi-stop sequences. Our Gemini optimizer groups deliveries by priority and coordinates to reduce backtracking, saving up to 20% in fuel costs."
*   **Action**: Switch to **Campus Admin**. Click **Predict Demand Peak** and **Ask AI Copilot**.
*   **Talking Points**:
    *   "Campus admins track student shuttle occupancy and gate delays. The AI predicts peak congestion times and suggests redirects."

---

## 🚨 Step 5: Flagship Emergency Dispatch (60 Seconds)
*   **Action**: Switch to **Ambulance Op**.
    *   Type `"Central Base"` in Origin.
    *   Select `"City Central Hospital"`. Click **Initiate Emergency Route**.
*   **Action**: Under the map, click **Accept Reroute** or click the **Mic** and say *"Reroute me"*.
*   **Talking Points**:
    *   "Emergency Mode shifts to a high-contrast crimson theme. The dispatcher selects ambulances, sets priority levels, and views hospital capacity ranks."
    *   "If our simulated sensor network detects a delay on the main corridor, a Reroute suggestion triggers. The operator accepts, the map updates to a local bypass, and speech feedback informs the ambulance team."
    *   "Once the ambulance arrives, clicking **Complete & Log** closes the record, logging it to our Supabase ledger."
