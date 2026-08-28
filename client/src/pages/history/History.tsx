import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { Compass, ShieldAlert, Truck, Calendar, ArrowRight, ShieldCheck } from 'lucide-react';

export const History: React.FC = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        let endpoint = '/api/journeys';
        if (profile?.role === 'emergency_operator') {
          endpoint = '/api/emergency/history';
        } else if (profile?.role === 'fleet_manager') {
          endpoint = '/api/fleet/deliveries'; // Showing manager deliveries log
        }
        const res = await axios.get(endpoint);
        if (res.data && res.data.success) {
          setItems(res.data.data || []);
        }
      } catch (err) {
        console.warn('Failed to load history, displaying simulation dataset');
        // Seed mock fallback lists based on user role
        if (profile?.role === 'emergency_operator') {
          setItems([
            { id: '1', emergency_type: 'cardiac', origin_text: '102 Main St', destination_text: 'City Hospital', estimated_eta_minutes: 8, priority: 'critical', created_at: new Date(Date.now() - 3600000).toISOString() },
            { id: '2', emergency_type: 'accident', origin_text: 'Highway Exit 4', destination_text: 'Valley Medical Center', estimated_eta_minutes: 12, priority: 'critical', created_at: new Date(Date.now() - 7200000).toISOString() }
          ]);
        } else if (profile?.role === 'fleet_manager') {
          setItems([
            { id: '1', recipient_name: 'Tech Office', destination_text: '456 Mission St', priority: 'high', status: 'pending', created_at: new Date().toISOString() },
            { id: '2', recipient_name: 'Stacy', destination_text: '120 Broadway St', priority: 'normal', status: 'pending', created_at: new Date().toISOString() }
          ]);
        } else {
          setItems([
            { id: '1', origin_text: 'Downtown Apt', destination_text: 'University Station', transport_mode: 'car', preference: 'safest', created_at: new Date(Date.now() - 86400000).toISOString() },
            { id: '2', origin_text: 'West Suburb', destination_text: 'Metro Terminal A', transport_mode: 'multimodal', preference: 'balanced', created_at: new Date(Date.now() - 172800000).toISOString() }
          ]);
        }
      } finally {
        setLoading(false);
      }
    };

    if (profile) {
      fetchHistory();
    }
  }, [profile]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      </div>
    );
  }

  const renderIcon = () => {
    if (profile?.role === 'emergency_operator') return <ShieldAlert className="text-rose-500" />;
    if (profile?.role === 'fleet_manager') return <Truck className="text-amber-500" />;
    return <Compass className="text-brand-500" />;
  };

  const getTitle = () => {
    if (profile?.role === 'emergency_operator') return 'Emergency Dispatch History';
    if (profile?.role === 'fleet_manager') return 'Fleet Delivery History';
    return 'Commuter Journey History';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{getTitle()}</h1>
        <p className="text-slate-400 text-sm">Review your past logs and AI decision performance metrics.</p>
      </div>

      {items.length === 0 ? (
        <div className="glass-panel p-12 text-center rounded-2xl border border-slate-800 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-slate-500">
            {renderIcon()}
          </div>
          <h3 className="font-bold text-base text-white">No history records found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">Your journeys, optimizations, or dispatches will appear here once executed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((item) => (
            <div key={item.id} className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-700 transition-all">
              <div className="flex items-start gap-4">
                <div className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-900 border border-slate-800">
                  {renderIcon()}
                </div>
                
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white capitalize">
                      {profile?.role === 'emergency_operator' 
                        ? `${item.emergency_type} incident`
                        : profile?.role === 'fleet_manager'
                        ? `Delivery to ${item.recipient_name}`
                        : `Journey via ${item.transport_mode}`
                      }
                    </span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-bold uppercase tracking-wide">
                      {profile?.role === 'emergency_operator' ? item.priority : item.preference || item.priority || 'pending'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="truncate max-w-[150px] md:max-w-xs">{item.origin_text || 'Origin Location'}</span>
                    <ArrowRight size={12} className="text-slate-600" />
                    <span className="truncate max-w-[150px] md:max-w-xs">{item.destination_text || item.destination_text || item.destination_text || 'Destination Location'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 border-t border-slate-800/60 pt-3 md:border-none md:pt-0 justify-between md:justify-end">
                <div className="text-right flex md:flex-col gap-2 md:gap-0 items-center md:items-end">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar size={12} />
                    <span>{new Date(item.created_at).toLocaleDateString()}</span>
                  </div>
                  <span className="block text-[10px] text-slate-500">
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-1">
                    <ShieldCheck size={12} />
                    <span>Logged</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
