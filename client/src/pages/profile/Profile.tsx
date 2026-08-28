import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { User, ShieldAlert, Award, Check, MapPin, Trash2, RefreshCw, Cpu } from 'lucide-react';

export const Profile: React.FC = () => {
  const { 
    profile, 
    anonymousId, 
    isOffline, 
    savedPlaces, 
    addSavedPlace, 
    removeSavedPlace, 
    updatePreferences, 
    resetMovaData 
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.full_name || 'Traveler');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceLat, setNewPlaceLat] = useState('37.7749');
  const [newPlaceLng, setNewPlaceLng] = useState('-122.4194');
  const [newPlaceType, setNewPlaceType] = useState<'home' | 'work' | 'college' | 'hospital' | 'favorite'>('favorite');

  if (!profile || !anonymousId) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({ 
      simulatedRole: profile.preferences?.simulatedRole || 'user'
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handlePreferenceChange = async (key: string, value: any) => {
    await updatePreferences({ [key]: value });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleAddPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceName.trim()) return;

    await addSavedPlace(
      newPlaceName,
      parseFloat(newPlaceLat) || 37.7749,
      parseFloat(newPlaceLng) || -122.4194,
      'Coordinate Marker',
      newPlaceType
    );

    setNewPlaceName('');
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      'Resetting will remove your local Mova identity and may prevent access to data previously associated with this device.\n\nDo you want to continue?'
    );
    if (confirmed) {
      await resetMovaData();
      window.location.reload();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">My Mova</h1>
          <p className="text-slate-400 text-sm">Manage your anonymous device identity, offline cache, and navigation presets.</p>
        </div>
        
        {/* Sync Status Badge */}
        <div className="flex items-center">
          {isOffline ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <span>Offline / Cached Mode</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Synced with Supabase</span>
            </div>
          )}
        </div>
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
          <Check size={14} />
          <span>Mova configurations synchronized successfully.</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Profile Card */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-5 flex flex-col justify-between">
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/10 border border-brand-500/30">
              <User size={28} className="text-brand-400" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-white">{displayName}</h3>
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Anonymous Device Profile</p>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3 text-xs">
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-500">Mova ID</span>
              <span className="font-mono text-slate-300 font-bold">{anonymousId.substring(0, 8)}••••••••</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-500">Workspace Mode</span>
              <span className="text-brand-400 font-semibold uppercase">{String(profile.preferences?.simulatedRole || 'user').replace('_', ' ')}</span>
            </div>
          </div>

          <button 
            onClick={handleReset}
            className="w-full mt-2 py-2.5 rounded-xl border border-slate-800 hover:border-rose-500/30 bg-slate-900/30 hover:bg-rose-500/5 text-rose-400 hover:text-rose-300 text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw size={13} />
            <span>Reset Mova Data</span>
          </button>
        </div>

        {/* Preferences Form */}
        <div className="md:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          
          <div className="space-y-4">
            <h3 className="font-bold text-base text-white border-b border-slate-800 pb-3">Travel Preferences</h3>
            
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">Target Optimization Rule</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'balanced', name: 'Balanced Optimization', desc: 'Balances travel speed, cost, and safety.' },
                  { id: 'fastest', name: 'Fastest Transit', desc: 'Prioritizes shortest estimated travel duration.' },
                  { id: 'safest', name: 'Safety Aware', desc: 'Avoids heavy congestion and weather risks.' },
                  { id: 'cheapest', name: 'Lowest Cost', desc: 'Avoids toll roads and high-fare transit.' }
                ].map((pref) => (
                  <button 
                    key={pref.id}
                    type="button"
                    onClick={() => handlePreferenceChange('routePreference', pref.id)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between h-20 transition-all ${
                      profile.preferences?.routePreference === pref.id
                        ? 'border-brand-500 bg-brand-500/5'
                        : 'border-slate-800 bg-slate-900/20 hover:bg-slate-900/40'
                    }`}
                  >
                    <span className="font-bold text-xs text-white">{pref.name}</span>
                    <span className="text-[10px] text-slate-400">{pref.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">Default Transport Mode</label>
                <select
                  value={profile.preferences?.transportMode || 'car'}
                  onChange={(e) => handlePreferenceChange('transportMode', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 outline-none"
                >
                  <option value="walking">Walking</option>
                  <option value="bicycle">Bicycle</option>
                  <option value="motorcycle">Motorcycle</option>
                  <option value="car">Car (Personal)</option>
                  <option value="bus">Bus</option>
                  <option value="metro">Metro</option>
                  <option value="multimodal">Multimodal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">Measurement Units</label>
                <select
                  value={profile.preferences?.units || 'metric'}
                  onChange={(e) => handlePreferenceChange('units', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 outline-none"
                >
                  <option value="metric">Metric (km, °C)</option>
                  <option value="imperial">Imperial (miles, °F)</option>
                </select>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-xs font-semibold text-slate-300 block">AI Voice Co-Driver</label>
                <span className="text-[10px] text-slate-500">Enable voice feedback during navigation updates.</span>
              </div>
              <input
                type="checkbox"
                checked={profile.preferences?.voiceEnabled !== false}
                onChange={(e) => handlePreferenceChange('voiceEnabled', e.target.checked)}
                className="w-4 h-4 accent-brand-500 rounded bg-slate-900 border-slate-800"
              />
            </div>

          </div>

        </div>

      </div>

      {/* Saved Places (Bookmarks) Section */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
        <div>
          <h3 className="font-bold text-base text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <MapPin size={18} className="text-brand-400" />
            <span>Saved Places & Bookmarks</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">Bookmark locations for quick routing access across Mova screens.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Bookmark list */}
          <div className="md:col-span-2 space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {savedPlaces.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
                No bookmarked places found. Create your first marker below.
              </div>
            ) : (
              savedPlaces.map((place) => (
                <div key={place.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-900/20 hover:bg-slate-900/40 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-bold text-xs uppercase">
                      {place.type.substring(0, 2)}
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-white">{place.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Lat: {place.latitude.toFixed(4)}, Lng: {place.longitude.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => removeSavedPlace(place.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800/80 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Bookmark addition form */}
          <form onSubmit={handleAddPlace} className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 space-y-3">
            <h4 className="font-bold text-xs text-slate-300">Add New Place</h4>
            
            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-semibold uppercase">Label *</label>
              <input 
                type="text" 
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder="Home, Office, Gym"
                className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-brand-500/50"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold uppercase">Latitude</label>
                <input 
                  type="text" 
                  value={newPlaceLat}
                  onChange={(e) => setNewPlaceLat(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white outline-none font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold uppercase">Longitude</label>
                <input 
                  type="text" 
                  value={newPlaceLng}
                  onChange={(e) => setNewPlaceLng(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white outline-none font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-semibold uppercase block">Marker Type</label>
              <select
                value={newPlaceType}
                onChange={(e) => setNewPlaceType(e.target.value as any)}
                className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-300 outline-none"
              >
                <option value="home">Home</option>
                <option value="work">Work</option>
                <option value="college">College</option>
                <option value="hospital">Hospital</option>
                <option value="favorite">Favorite</option>
              </select>
            </div>

            <button 
              type="submit"
              className="w-full py-2 bg-brand-600 hover:bg-brand-500 font-bold text-xs text-white rounded-lg shadow transition-all"
            >
              Add Bookmark
            </button>
          </form>

        </div>
      </div>

    </div>
  );
};

export default Profile;
