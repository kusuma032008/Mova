import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppShell from './layouts/AppShell';

// App pages
import Journey from './pages/journey/Journey';
import Simulator from './pages/simulator/Simulator';
import Parking from './pages/parking/Parking';
import History from './pages/history/History';
import Profile from './pages/profile/Profile';

// Subsystem pages (accessible immediately without role locks)
import Fleet from './pages/fleet/Fleet';
import Campus from './pages/campus/Campus';
import Emergency from './pages/emergency/Emergency';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Landing / Login redirects to the core copilot interface immediately */}
          <Route path="/" element={<Navigate to="/app/journey" replace />} />
          <Route path="/login" element={<Navigate to="/app/journey" replace />} />
          <Route path="/signup" element={<Navigate to="/app/journey" replace />} />

          {/* Main Dashboard Workspace - Accessible directly */}
          <Route path="/app" element={<AppShell />}>
            {/* Redirect base /app to journey planner */}
            <Route index element={<Navigate to="/app/journey" replace />} />
            
            <Route path="journey" element={<Journey />} />
            <Route path="journey/result" element={<Journey />} />
            <Route path="simulator" element={<Simulator />} />
            <Route path="parking" element={<Parking />} />
            <Route path="history" element={<History />} />
            <Route path="profile" element={<Profile />} />

            {/* Fleet Management Area */}
            <Route path="fleet" element={<Fleet />} />
            <Route path="fleet/vehicles" element={<Navigate to="/app/fleet" replace />} />
            <Route path="fleet/deliveries" element={<Navigate to="/app/fleet" replace />} />
            <Route path="fleet/optimize" element={<Navigate to="/app/fleet" replace />} />

            {/* Campus Logistics Area */}
            <Route path="campus" element={<Campus />} />
            <Route path="campus/parking" element={<Navigate to="/app/campus" replace />} />
            <Route path="campus/shuttles" element={<Navigate to="/app/campus" replace />} />
            <Route path="campus/analytics" element={<Navigate to="/app/campus" replace />} />

            {/* Emergency Ambulance Dispatch Area */}
            <Route path="emergency" element={<Emergency />} />
            <Route path="emergency/active" element={<Navigate to="/app/emergency" replace />} />
            <Route path="emergency/hospitals" element={<Navigate to="/app/emergency" replace />} />
            <Route path="emergency/history" element={<Navigate to="/app/history" replace />} />

            {/* Admin Console Route */}
            <Route 
              path="admin" 
              element={
                <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
                  <h1 className="text-xl font-bold text-white">System Admin Sandbox</h1>
                  <p className="text-xs text-slate-400">All subsystems are reporting active nominal states. RLS shields active.</p>
                </div>
              } 
            />
          </Route>

          {/* 404 Route redirect to home */}
          <Route path="*" element={<Navigate to="/app/journey" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
