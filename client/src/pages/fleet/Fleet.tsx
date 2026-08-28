import React, { useEffect, useState } from 'react';
import axios from 'axios';
import RouteMap from '../../components/mobility/RouteMap';
import { Truck, Navigation, Plus, Check, Award, BarChart3, Bot, AlertTriangle } from 'lucide-react';

interface Vehicle {
  id: string;
  name: string;
  vehicle_type: string;
  capacity: number;
  status: string;
  fuel_type: string;
}

interface Delivery {
  id: string;
  recipient_name: string;
  destination_text: string;
  priority: string;
  package_size: number;
  status: string;
  latitude: number;
  longitude: number;
}

export const Fleet: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(false);
  const [optimization, setOptimization] = useState<any>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<{ lat: number; lng: number }[]>([]);

  // Form states for vehicle creation
  const [vName, setVName] = useState('');
  const [vType, setVType] = useState('Van');
  const [vCapacity, setVCapacity] = useState(500);

  // Form states for delivery creation
  const [dRecipient, setDRecipient] = useState('');
  const [dDestination, setDDestination] = useState('');
  const [dPriority, setDPriority] = useState('normal');

  useEffect(() => {
    loadFleetData();
  }, []);

  const loadFleetData = async () => {
    setLoading(true);
    try {
      const vehRes = await axios.get('/api/fleet/vehicles');
      const delRes = await axios.get('/api/fleet/deliveries');
      if (vehRes.data && vehRes.data.success) setVehicles(vehRes.data.data || []);
      if (delRes.data && delRes.data.success) setDeliveries(delRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName) return;
    try {
      const res = await axios.post('/api/fleet/vehicles', {
        vehicleName: vName,
        vehicleType: vType,
        capacity: vCapacity,
        status: 'available'
      });
      if (res.data && res.data.success) {
        setVehicles([...vehicles, res.data.data]);
        setVName('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dRecipient || !dDestination) return;
    try {
      const res = await axios.post('/api/fleet/deliveries', {
        recipientName: dRecipient,
        destination: dDestination,
        priority: dPriority,
        packageSize: 10
      });
      if (res.data && res.data.success) {
        setDeliveries([...deliveries, res.data.data]);
        setDRecipient('');
        setDDestination('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const triggerOptimization = async () => {
    if (vehicles.length === 0 || deliveries.length === 0) {
      alert('Add at least 1 vehicle and 1 delivery to run optimization');
      return;
    }
    setLoading(true);
    try {
      const activeVehicle = vehicles[0];
      const res = await axios.post('/api/fleet/optimize', {
        vehicleId: activeVehicle.id,
        deliveries: deliveries.map(d => ({
          id: d.id,
          destination: d.destination_text,
          lat: d.latitude || 37.7749,
          lng: d.longitude || -122.4194,
          priority: d.priority
        }))
      });

      if (res.data && res.data.success) {
        setOptimization(res.data.data);
        setRouteCoordinates(res.data.data.routePath || []);
        // Mark deliveries as optimized locally
        setDeliveries(deliveries.map(d => ({ ...d, status: 'optimized' })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Fleet Management</h1>
        <p className="text-slate-400 text-sm font-sans">Route optimization, delivery sequencing, and vehicle utilization diagnostics.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Form controls */}
        <div className="space-y-6 self-start">
          
          {/* Vehicles Form */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2">Add Fleet Vehicle</h3>
            <form onSubmit={handleAddVehicle} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400">Vehicle Identifier</label>
                <input 
                  type="text" 
                  value={vName} 
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="Delivery Van G-10" 
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 outline-none text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-400">Vehicle Type</label>
                  <select 
                    value={vType} 
                    onChange={(e) => setVType(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    <option value="Van">Electric Van</option>
                    <option value="Truck">Heavy Truck</option>
                    <option value="Motorcycle">Motorbike</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400">Cargo Limit (Kg)</label>
                  <input 
                    type="number" 
                    value={vCapacity} 
                    onChange={(e) => setVCapacity(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="w-full py-2 bg-slate-900 hover:bg-slate-850 border border-slate-850 rounded-lg text-xs font-bold text-white transition-all flex items-center justify-center gap-1">
                <Plus size={14} />
                <span>Register Vehicle</span>
              </button>
            </form>
          </div>

          {/* Deliveries Form */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2">Add Delivery Job</h3>
            <form onSubmit={handleAddDelivery} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400">Recipient Name</label>
                <input 
                  type="text" 
                  value={dRecipient} 
                  onChange={(e) => setDRecipient(e.target.value)}
                  placeholder="Apex Office Hub" 
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 outline-none text-slate-100"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">Destination Address</label>
                <input 
                  type="text" 
                  value={dDestination} 
                  onChange={(e) => setDDestination(e.target.value)}
                  placeholder="456 Mission St, San Francisco" 
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 outline-none text-slate-100"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">Priority Level</label>
                <select 
                  value={dPriority} 
                  onChange={(e) => setDPriority(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High Priority</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <button type="submit" className="w-full py-2 bg-slate-900 hover:bg-slate-850 border border-slate-850 rounded-lg text-xs font-bold text-white transition-all flex items-center justify-center gap-1">
                <Plus size={14} />
                <span>Create Delivery</span>
              </button>
            </form>
          </div>

        </div>

        {/* Center/Right Table and Optimization Outcomes */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Active Vehicles List */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="font-bold text-xs text-slate-300">Registered Vehicles ({vehicles.length})</h3>
              <div className="space-y-2 max-h-[160px] overflow-y-auto">
                {vehicles.map((v) => (
                  <div key={v.id} className="p-3 bg-slate-900/50 rounded-xl border border-slate-800/80 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-white block">{v.name}</span>
                      <span className="text-[10px] text-slate-400">{v.vehicle_type} • Limit: {v.capacity} kg</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold uppercase">
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Deliveries List */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="font-bold text-xs text-slate-300">Delivery Checklist ({deliveries.length})</h3>
              <div className="space-y-2 max-h-[160px] overflow-y-auto">
                {deliveries.map((d) => (
                  <div key={d.id} className="p-3 bg-slate-900/50 rounded-xl border border-slate-800/80 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-white block">{d.recipient_name}</span>
                      <span className="text-[10px] text-slate-400 truncate block max-w-[150px]">{d.destination_text}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase">
                      {d.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Trigger Optimization button */}
          <div className="flex justify-end">
            <button
              onClick={triggerOptimization}
              disabled={loading}
              className="px-8 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-md shadow-brand-500/15"
            >
              {loading ? 'Optimizing route sequence...' : 'Run Route Sequence Optimizer'}
            </button>
          </div>

          {/* Optimization Results Panel */}
          {optimization && (
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <BarChart3 size={18} className="text-brand-400" />
                <h3 className="font-bold text-sm text-white">Route Sequence Metrics Comparison</h3>
              </div>

              {/* Before/After stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400">Normal Routing (Ad-Hoc)</span>
                  <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Distance:</span>
                      <span className="font-bold text-slate-200">{optimization.before?.distanceKm} km</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Est. Duration:</span>
                      <span className="font-bold text-slate-200">{optimization.before?.durationMinutes} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Operating Cost:</span>
                      <span className="font-bold text-slate-200">₹{optimization.before?.estimatedCost}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-brand-400 flex items-center gap-1">
                    <Award size={14} />
                    <span>Optimized Sequence (AI recommendation)</span>
                  </span>
                  <div className="p-4 bg-brand-500/5 rounded-xl border border-brand-500/20 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Distance:</span>
                      <span className="font-bold text-emerald-400">{optimization.after?.distanceKm} km</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Est. Duration:</span>
                      <span className="font-bold text-emerald-400">{optimization.after?.durationMinutes} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Operating Cost:</span>
                      <span className="font-bold text-emerald-400">₹{optimization.after?.estimatedCost}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Map rendering polyline of optimize route */}
              <div className="h-[300px]">
                <RouteMap 
                  mode="fleet"
                  deliveries={deliveries}
                  coordinates={routeCoordinates}
                  originLabel="Depot"
                  destinationLabel="Final Delivery"
                />
              </div>

              {/* AI Explanation Box */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-brand-400 font-bold">
                  <Bot size={16} />
                  <span>AI Copilot Analysis</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{optimization.aiExplanation}</p>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default Fleet;
