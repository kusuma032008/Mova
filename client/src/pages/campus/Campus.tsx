import React, { useEffect, useState } from 'react';
import axios from 'axios';
import RouteMap from '../../components/mobility/RouteMap';
import { Building2, Bot, AlertTriangle, ArrowRight, ShieldCheck, TrendingUp, Users } from 'lucide-react';

interface GateMetric {
  gate: string;
  level: string;
  delayMinutes: number;
  lat: number;
  lng: number;
}

interface ParkingMetric {
  name: string;
  occupancyPercent: number;
}

interface ShuttleMetric {
  id: string;
  name: string;
  status: string;
  occupancy: string;
}

export const Campus: React.FC = () => {
  const [gates, setGates] = useState<GateMetric[]>([]);
  const [parking, setParking] = useState<ParkingMetric[]>([]);
  const [shuttles, setShuttles] = useState<ShuttleMetric[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<any>(null);
  const [aiRec, setAiRec] = useState<any>(null);

  useEffect(() => {
    loadCampusMetrics();
  }, []);

  const loadCampusMetrics = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/campus/dashboard');
      if (res.data && res.data.success) {
        setGates(res.data.data.gateCongestion || []);
        setParking(res.data.data.parkingOccupancy || []);
        setShuttles(res.data.data.shuttleUtilization || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getPrediction = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/campus/predict', { campus: 'Central Campus' });
      if (res.data && res.data.success) {
        setPrediction(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getRecommendation = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/campus/recommend', {
        metrics: { gates, parking, shuttles }
      });
      if (res.data && res.data.success) {
        setAiRec(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Campus Mobility Management</h1>
          <p className="text-slate-400 text-sm font-sans">Gate congestion tracking, shuttle bus utilization, and predictive demand analytics.</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={getPrediction}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300"
          >
            Predict Demand Peak
          </button>
          
          <button
            onClick={getRecommendation}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-md shadow-brand-500/15"
          >
            Ask AI Copilot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Campus Overview stats on Left */}
        <div className="space-y-6">
          
          {/* Gate Congestion */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2 flex justify-between items-center">
              <span>Gate Congestion delays</span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Live</span>
            </h3>

            <div className="space-y-3">
              {gates.map((g, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs p-2.5 bg-slate-900/40 rounded-xl border border-slate-800">
                  <div>
                    <span className="font-bold text-slate-200 block">{g.gate}</span>
                    <span className="text-[10px] text-slate-400">Delay: {g.delayMinutes} mins</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-[4px] text-[9px] font-bold uppercase ${
                    g.level === 'Severe' 
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  }`}>
                    {g.level}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Shuttle utilization */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2">Shuttle Utilization</h3>
            
            <div className="space-y-3">
              {shuttles.map((sh) => (
                <div key={sh.id} className="flex justify-between items-center text-xs p-2.5 bg-slate-900/40 rounded-xl border border-slate-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-200 block">{sh.name}</span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Users size={12} />
                      <span>{sh.occupancy}</span>
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-[4px] bg-brand-500/10 text-brand-400 border border-brand-500/20 text-[9px] font-bold uppercase">
                    {sh.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Maps and Predictions in Center/Right */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Map Preview */}
          <div className="h-[250px]">
            <RouteMap 
              coordinates={gates.map(g => ({ lat: g.lat, lng: g.lng }))} 
              originLabel="Main Entrance" 
              destinationLabel="Campus Hub" 
            />
          </div>

          {/* Prediction Alerts */}
          {prediction && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs flex gap-3 items-start">
              <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <AlertTriangle size={16} />
              </div>
              <div className="space-y-1 text-slate-300">
                <h4 className="font-bold text-slate-200">Congestion Warning Peak Hours</h4>
                <p>Demand peak predicted at <b className="text-amber-400">{prediction.predictedPeakHour}</b> ({prediction.predictedPassengerDemandPercent}% load capacity). Congestion hotspots: {prediction.hotspots?.join(', ')}.</p>
                <p className="text-[10px] text-slate-500 mt-1">{prediction.alerts?.[0]}</p>
              </div>
            </div>
          )}

          {/* AI Recommendation panel */}
          {aiRec && (
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                <Bot className="text-brand-400" size={18} />
                <h3 className="font-bold text-sm text-white">AI Transit recommendation</h3>
              </div>

              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <div className="space-y-1">
                  <span className="inline-flex px-2 py-0.5 rounded text-[8px] bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold uppercase tracking-wider">
                    Priority: {aiRec.priority}
                  </span>
                  <h4 className="font-bold text-sm text-white mt-1">{aiRec.recommendation}</h4>
                  <p className="text-xs text-slate-400 leading-normal">{aiRec.reason}</p>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center shrink-0">
                  <span className="block text-[8px] text-slate-500 uppercase font-bold tracking-wider">Expected Impact</span>
                  <span className="text-xs font-semibold text-slate-300 block max-w-[120px] leading-relaxed mt-1">
                    {aiRec.expectedImpact}
                  </span>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default Campus;
