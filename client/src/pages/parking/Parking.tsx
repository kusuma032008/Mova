import React, { useState, useEffect } from 'react';
import axios from 'axios';
import RouteMap from '../../components/mobility/RouteMap';
import { MapPin, CircleDot, DollarSign, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface ParkingSpot {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  capacity: number;
  current_occupancy: number;
  price: number;
  is_active: boolean;
  estimatedDistanceKm?: number;
  estimatedWalkingMinutes?: number;
  availabilityPercent?: number;
  recommendationScore?: number;
}

export const Parking: React.FC = () => {
  const [spots, setSpots] = useState<ParkingSpot[]>([]);
  const [loading, setLoading] = useState(false);
  const [recommended, setRecommended] = useState<ParkingSpot | null>(null);

  useEffect(() => {
    fetchParking();
  }, []);

  const fetchParking = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/parking');
      if (res.data && res.data.success) {
        setSpots(res.data.data || []);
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
      const res = await axios.post('/api/parking/recommend', {
        destinationLat: 37.7749,
        destinationLng: -122.4194,
        preference: 'balanced'
      });
      if (res.data && res.data.success) {
        setRecommended(res.data.data.recommendedParking);
        setSpots(res.data.data.options || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getOccupancyColor = (current: number, capacity: number) => {
    const percent = (current / capacity) * 100;
    if (percent < 50) return 'bg-emerald-500';
    if (percent < 85) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Parking Intelligence</h1>
          <p className="text-slate-400 text-sm font-sans">AI-driven spot recommendation and walking ETAs to destinations.</p>
        </div>

        <button
          onClick={getRecommendation}
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-md shadow-brand-500/15"
        >
          Compute Best Parking
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Spot List Panel */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="font-bold text-sm text-slate-300">Monitored Facilities</h3>
          
          {loading && spots.length === 0 ? (
            <div className="flex justify-center py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"></div>
            </div>
          ) : (
            <div className="space-y-3">
              {spots.map((spot) => {
                const isBest = recommended?.id === spot.id;
                const fillPercent = Math.round((spot.current_occupancy / spot.capacity) * 100);
                return (
                  <div
                    key={spot.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                      isBest 
                        ? 'border-brand-500 bg-brand-500/5' 
                        : 'border-slate-800 bg-slate-900/10'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm text-white">{spot.name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Capacity: {spot.capacity} spots</p>
                      </div>

                      {isBest && (
                        <span className="px-2 py-0.5 rounded text-[8px] bg-brand-500/10 border border-brand-500/30 text-brand-400 font-bold uppercase tracking-wider">
                          Best Match
                        </span>
                      )}
                    </div>

                    {/* Progress occupancy bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400">Occupancy</span>
                        <span className="font-bold text-slate-300">{spot.current_occupancy} / {spot.capacity} ({fillPercent}%)</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${getOccupancyColor(spot.current_occupancy, spot.capacity)}`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px] border-t border-slate-800/80 pt-2 text-center">
                      <div>
                        <span className="block text-slate-500">Price/Hr</span>
                        <span className="font-bold text-emerald-400">${spot.price}</span>
                      </div>
                      <div>
                        <span className="block text-slate-500">Distance</span>
                        <span className="font-bold text-slate-200">
                          {spot.estimatedDistanceKm !== undefined ? `${spot.estimatedDistanceKm} km` : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-500">Walking</span>
                        <span className="font-bold text-slate-200">
                          {spot.estimatedWalkingMinutes !== undefined ? `${spot.estimatedWalkingMinutes} min` : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Maps and AI Recommendations panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="h-[320px]">
            <RouteMap 
              mode="parking"
              spots={spots}
              recommendedSpotId={recommended?.id}
              onSpotClick={(spot) => setRecommended(spot)}
            />
          </div>

          {/* AI Recommendation Panel */}
          {recommended && (
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                <CheckCircle2 className="text-emerald-400" size={18} />
                <h3 className="font-bold text-sm text-white">Recommended Facility</h3>
              </div>

              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-white">{recommended.name}</h4>
                  <p className="text-xs text-slate-400 leading-normal">
                    This parking spot matches your travel goal. It is only {recommended.estimatedWalkingMinutes} minutes walking distance to your destination and costs ${recommended.price} per hour.
                  </p>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center shrink-0">
                  <span className="block text-[8px] text-slate-500 uppercase font-bold tracking-wider">AI Suitability</span>
                  <span className="text-lg font-black text-brand-400">{recommended.recommendationScore}%</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Parking;
