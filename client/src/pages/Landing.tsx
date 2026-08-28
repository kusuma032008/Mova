import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Shield, Users, MapPin, Truck, Building2, ShieldAlert, Cpu } from 'lucide-react';

export const Landing: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden selection:bg-brand-500">
      {/* Glow effects */}
      <div className="absolute top-0 left-1/4 h-[400px] w-[500px] rounded-full bg-brand-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 h-[400px] w-[500px] rounded-full bg-emergency-500/5 blur-[120px] pointer-events-none" />

      {/* Navigation Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 font-extrabold text-white shadow-lg">
              MM
            </div>
            <span className="font-bold text-lg tracking-tight">MobiMind AI</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-slate-400 hover:text-white text-sm font-semibold transition-all">
              Sign In
            </Link>
            <Link to="/signup" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-sm font-semibold text-white transition-all shadow-md shadow-brand-500/10">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-24 text-center space-y-8 relative z-10 flex-1 flex flex-col justify-center items-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold uppercase tracking-wider">
          <Cpu size={14} className="animate-spin-slow" />
          <span>Intelligent Transit Optimization</span>
        </div>
        
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-4xl leading-tight">
          Navigate Smarter with <br />
          <span className="bg-gradient-to-r from-brand-400 via-brand-500 to-brand-300 bg-clip-text text-transparent">
            Your AI Mobility Copilot
          </span>
        </h1>

        <p className="text-slate-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
          MobiMind AI analyzes weather, traffic, road hazards, and safety risks to recommend optimal transit decisions for commuters, cargo delivery fleets, campus managers, and emergency response teams.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Link to="/signup" className="w-full sm:w-auto px-8 py-4 rounded-xl bg-brand-600 hover:bg-brand-500 font-bold text-white shadow-lg shadow-brand-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
            Enter Command Center
          </Link>
          <Link to="/login" className="w-full sm:w-auto px-8 py-4 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/60 font-semibold text-slate-300 hover:text-white transition-all">
            Operator Access
          </Link>
        </div>
      </section>

      {/* Target Domains grid */}
      <section className="border-t border-slate-900 bg-slate-900/20 py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto space-y-4 mb-16">
            <h2 className="text-2xl md:text-3xl font-bold">Unified Mobility Intelligence</h2>
            <p className="text-slate-400 text-sm">
              We bridge four distinct routing verticals into one shared intelligence engine to deliver absolute transit coordination.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Journeys */}
            <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-950/40 flex flex-col justify-between h-56 hover:border-brand-500/30 transition-all">
              <div>
                <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-400 mb-4">
                  <Compass size={20} />
                </div>
                <h3 className="font-bold text-base text-white mb-2">Personal Journey</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Weather-aware commuter routing with multi-modal transfers and safety score estimates.
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">Mode 01</span>
            </div>

            {/* Logistics */}
            <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-950/40 flex flex-col justify-between h-56 hover:border-brand-500/30 transition-all">
              <div>
                <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-400 mb-4">
                  <Truck size={20} />
                </div>
                <h3 className="font-bold text-base text-white mb-2">Fleet Management</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Route order optimization, vehicle capacity matching, and delivery window tracking.
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">Mode 02</span>
            </div>

            {/* Campus */}
            <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-950/40 flex flex-col justify-between h-56 hover:border-brand-500/30 transition-all">
              <div>
                <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-400 mb-4">
                  <Building2 size={20} />
                </div>
                <h3 className="font-bold text-base text-white mb-2">Campus Mobility</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Gate congestion prediction, shuttle utilization metrics, and parking spot recommendations.
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">Mode 03</span>
            </div>

            {/* Emergency */}
            <div className="p-6 rounded-2xl border border-slate-800/80 bg-slate-950/40 flex flex-col justify-between h-56 hover:border-emergency-500/30 transition-all">
              <div>
                <div className="h-10 w-10 rounded-lg bg-emergency-500/10 flex items-center justify-center text-emergency-400 mb-4">
                  <ShieldAlert size={20} />
                </div>
                <h3 className="font-bold text-base text-white mb-2">Emergency Routing</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Ambulance dispatcher console with live rerouting capability and hospital availability ranks.
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold text-emergency-400 tracking-wider">Mode 04</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} MobiMind AI. Designed for Principal Smart City Hackathons.</p>
        <p className="mt-1 text-slate-600">Decision Support System. Always verify road conditions in live operations.</p>
      </footer>
    </div>
  );
};

export default Landing;
