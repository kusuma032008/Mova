import React, { useState } from 'react';
import axios from 'axios';
import RouteMap from '../../components/mobility/RouteMap';
import { Sliders, Sun, CloudRain, ShieldAlert, Bot, ArrowRight, Activity, TrendingUp } from 'lucide-react';

interface SimulatedRoute {
  id: string;
  name: string;
  distanceKm: number;
  durationMinutes: number;
  estimatedCost: number;
  safetyScore: number;
  trafficScore: number;
  weatherRiskScore: number;
  reliabilityScore: number;
  mobilityScore: number;
  explanation: string;
  coordinates: { lat: number; lng: number }[];
}

export const Simulator: React.FC = () => {
  const [weather, setWeather] = useState<'sunny' | 'cloudy' | 'rain' | 'heavy rain' | 'storm'>('sunny');
  const [traffic, setTraffic] = useState<'low' | 'medium' | 'high' | 'gridlock'>('medium');
  const [closedRoads, setClosedRoads] = useState<string[]>([]);
  const [accidents, setAccidents] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [beforeRoutes, setBeforeRoutes] = useState<SimulatedRoute[]>([]);
  const [afterRoutes, setAfterRoutes] = useState<SimulatedRoute[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);

  const toggleRoadClosure = (road: string) => {
    if (closedRoads.includes(road)) {
      setClosedRoads(closedRoads.filter(r => r !== road));
    } else {
      setClosedRoads([...closedRoads, road]);
    }
  };

  const toggleAccident = (loc: string) => {
    if (accidents.includes(loc)) {
      setAccidents(accidents.filter(a => a !== loc));
    } else {
      setAccidents([...accidents, loc]);
    }
  };

  const runSimulation = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/routes/simulate', {
        origin: 'College',
        destination: 'Railway Station',
        transportMode: 'car',
        preference: 'balanced',
        baseScenario: {
          weather: 'sunny',
          trafficLevel: 'medium',
          roadClosures: [],
          accidents: []
        },
        modifiedScenario: {
          weather,
          trafficLevel: traffic,
          roadClosures: closedRoads,
          accidents
        }
      });

      if (res.data && res.data.success) {
        setBeforeRoutes(res.data.data.before || []);
        setAfterRoutes(res.data.data.after || []);
        setAnalysis(res.data.data.analysis);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getRouteBefore = (id: string) => beforeRoutes.find(r => r.id === id);
  const getRouteAfter = (id: string) => afterRoutes.find(r => r.id === id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">What-If Mobility Simulator</h1>
        <p className="text-slate-400 text-sm font-sans">Perturb system conditions and model safety/congestion degradation on transit networks.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Scenario Editor Panel */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6 self-start">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sliders size={18} className="text-brand-400" />
            <h3 className="font-bold text-base text-white">Scenario Variables</h3>
          </div>

          <div className="space-y-4">
            {/* Weather */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Weather State</label>
              <select
                value={weather}
                onChange={(e) => setWeather(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              >
                <option value="sunny">Sunny (Standard)</option>
                <option value="cloudy">Cloudy</option>
                <option value="rain">Rain (Light delay)</option>
                <option value="heavy rain">Heavy Rain (Safety risk)</option>
                <option value="storm">Severe Storm (Gridlock risk)</option>
              </select>
            </div>

            {/* Traffic Level */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Traffic Congestion</label>
              <select
                value={traffic}
                onChange={(e) => setTraffic(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              >
                <option value="low">Low Traffic</option>
                <option value="medium">Medium Traffic</option>
                <option value="high">High Traffic Surge</option>
                <option value="gridlock">Total Gridlock</option>
              </select>
            </div>

            {/* Road Closures */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Simulate Road Closures</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {['Highway', 'Broadway', 'Expressway'].map((road) => {
                  const active = closedRoads.includes(road);
                  return (
                    <button
                      key={road}
                      onClick={() => toggleRoadClosure(road)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        active 
                          ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {road}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Accidents */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Simulate Road Accidents</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {['Highway', 'Downtown', 'Broadway'].map((loc) => {
                  const active = accidents.includes(loc);
                  return (
                    <button
                      key={loc}
                      onClick={() => toggleAccident(loc)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        active 
                          ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Accident on {loc}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            onClick={runSimulation}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-md shadow-brand-500/15"
          >
            {loading ? 'Recalculating routing outcomes...' : 'Compute Simulation'}
          </button>
        </div>

        {/* Comparison Dashboard Area */}
        <div className="lg:col-span-2 space-y-6">
          {beforeRoutes.length > 0 ? (
            <div className="space-y-6">
              
              {/* Before/After side-by-side metric tiles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Route A Before/After */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-xs text-slate-300">Route A: Express Highway</h3>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Before vs After</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-500">Normal State</span>
                      <span className="block text-lg font-bold text-slate-200">{getRouteBefore('route_a')?.durationMinutes} min</span>
                      <span className="text-[9px] text-emerald-400 font-semibold">Score: {getRouteBefore('route_a')?.mobilityScore}</span>
                    </div>

                    <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-500">Perturbed State</span>
                      <span className="block text-lg font-bold text-rose-400">{getRouteAfter('route_a')?.durationMinutes} min</span>
                      <span className="text-[9px] text-rose-400 font-semibold">Score: {getRouteAfter('route_a')?.mobilityScore}</span>
                    </div>
                  </div>
                </div>

                {/* Route B Before/After */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-xs text-slate-300">Route B: Local Streets</h3>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Before vs After</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-500">Normal State</span>
                      <span className="block text-lg font-bold text-slate-200">{getRouteBefore('route_b')?.durationMinutes} min</span>
                      <span className="text-[9px] text-emerald-400 font-semibold">Score: {getRouteBefore('route_b')?.mobilityScore}</span>
                    </div>

                    <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-500">Perturbed State</span>
                      <span className="block text-lg font-bold text-slate-200">{getRouteAfter('route_b')?.durationMinutes} min</span>
                      <span className="text-[9px] text-amber-400 font-semibold">Score: {getRouteAfter('route_b')?.mobilityScore}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Leaflet Map Preview */}
              <div className="h-[260px]">
                <RouteMap 
                  coordinates={getRouteAfter(analysis?.recommendedRouteId || 'route_b')?.coordinates} 
                  originLabel="College Start" 
                  destinationLabel="Station Terminal" 
                />
              </div>

              {/* AI Simulation reasoning */}
              {analysis && (
                <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                    <Bot className="text-brand-400" size={18} />
                    <h3 className="font-bold text-sm text-white">Simulation Impact Diagnosis</h3>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{analysis.impactSummary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <span className="block font-bold text-slate-400 text-[10px] uppercase">Route Alterations</span>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {analysis.routeChanges?.map((ch: any, idx: number) => (
                          <li key={idx}>
                            <b>{ch.routeId === 'route_a' ? 'Route A' : 'Route B'}:</b> {ch.reason} ({ch.newDurationMinutes} min ETA)
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block font-bold text-slate-400 text-[10px] uppercase">Safety Advisory</span>
                      <ul className="list-disc pl-4 space-y-1 text-rose-400">
                        {analysis.warnings?.map((w: string, idx: number) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 flex justify-between items-center text-[10px] text-slate-500">
                    <span>Target route recommendation: <b className="text-brand-400 uppercase">{analysis.recommendedRouteId}</b></span>
                    <span>State: Disruption Applied</span>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="glass-panel p-16 text-center rounded-2xl border border-slate-800 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-slate-500">
                <Sun size={22} className="animate-pulse" />
              </div>
              <h3 className="font-bold text-base text-white">Execute a simulation scenario</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">Toggle storms, accidents, or closed street corridors on the left to verify route scoring adjustments.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Simulator;
