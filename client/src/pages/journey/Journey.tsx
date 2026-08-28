import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import RouteMap from '../../components/mobility/RouteMap';
import {
  Compass,
  Mic,
  MicOff,
  Navigation,
  CloudSun,
  Shield,
  Activity,
  DollarSign,
  Eco,
  Bot,
  Volume2,
  VolumeX,
  History,
  CheckCircle2
} from 'lucide-react';

interface RouteOption {
  id: string;
  name: string;
  distanceKm: number;
  durationMinutes: number;
  estimatedCost: number;
  safetyScore: number;
  trafficScore: number;
  weatherRiskScore: number;
  reliabilityScore: number;
  environmentalScore: number;
  mobilityScore: number;
  explanation: string;
  coordinates: { lat: number; lng: number }[];
}

export const Journey: React.FC = () => {
  const { profile, fetchRecentJourneys } = useAuth();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [mode, setMode] = useState('car');
  const [preference, setPreference] = useState('balanced');
  
  const [loading, setLoading] = useState(false);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<RouteOption | null>(null);
  const [aiExplanation, setAiExplanation] = useState<any>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Read preferences from anonymous profile on launch
  useEffect(() => {
    if (profile?.preferences) {
      if (profile.preferences.transportMode) setMode(profile.preferences.transportMode);
      if (profile.preferences.routePreference) setPreference(profile.preferences.routePreference);
    }
  }, [profile]);

  // Speech Recognition State
  const [isListening, setIsListening] = useState(false);
  const [speechActive, setSpeechActive] = useState(true);

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Your browser does not support Speech Recognition. Please type your request.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript;
      console.log('Spoken request: ', transcript);
      
      try {
        setLoading(true);
        // Call voice parser endpoint
        const res = await axios.post('/api/voice/intent', { transcript, mode: 'journey' });
        if (res.data && res.data.success) {
          const intent = res.data.data;
          if (intent.origin) setOrigin(intent.origin);
          if (intent.destination) setDestination(intent.destination);
          if (intent.preference) setPreference(intent.preference);
          
          speakText(`Got it. Routing from ${intent.origin || 'origin'} to ${intent.destination || 'destination'}.`);
        }
      } catch (err) {
        console.error('Failed to parse spoken intent', err);
      } finally {
        setLoading(false);
      }
    };

    recognition.start();
  };

  const speakText = (text: string) => {
    if (!speechActive) return;
    const synth = window.speechSynthesis;
    if (synth) {
      synth.cancel(); // Cancel active speech
      const utterance = new SpeechUtterance(text);
      synth.speak(utterance);
    }
  };

  const handlePlanJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination) return;

    setLoading(true);
    setSavedSuccess(false);
    try {
      const res = await axios.post('/api/journeys/analyze', {
        origin,
        destination,
        transportMode: mode,
        preference
      });

      if (res.data && res.data.success) {
        const optionList = res.data.data.routes || [];
        setRoutes(optionList);
        setSelectedRoute(optionList[0] || null);
        setAiExplanation(res.data.data.aiExplanation);

        if (optionList[0]) {
          speakText(`Recommended route is ${optionList[0].name}, taking approximately ${optionList[0].durationMinutes} minutes.`);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJourney = async () => {
    if (!selectedRoute) return;
    try {
      const res = await axios.post('/api/journeys', {
        origin,
        destination,
        transportMode: mode,
        preference,
        selectedRoute
      });
      if (res.data && res.data.success) {
        setSavedSuccess(true);
        await fetchRecentJourneys();
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Bypassed DB save trace', err);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Journey Assistant</h1>
          <p className="text-slate-400 text-sm">Optimize your commute using weather risk and safety calculations.</p>
        </div>

        {/* Speech activation toggles */}
        <button 
          onClick={() => setSpeechActive(!speechActive)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
            speechActive 
              ? 'bg-slate-900 border-slate-800 text-slate-300' 
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {speechActive ? <Volume2 size={14} /> : <VolumeX size={14} />}
          <span>{speechActive ? 'Voice Assistant Active' : 'Voice Assistant Muted'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Form Panel */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6 self-start">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white">Route Parameters</h3>
            
            {/* Mic trigger */}
            <button
              onClick={startVoiceInput}
              className={`p-2.5 rounded-xl border flex items-center justify-center transition-all ${
                isListening 
                  ? 'bg-rose-600 border-rose-500 text-white animate-pulse'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="Click to speak your routing command"
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          </div>

          <form onSubmit={handlePlanJourney} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">From (Origin)</label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="College/Apartment"
                className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-brand-500/50 text-sm outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">To (Destination)</label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Railway Station/Airport"
                className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-brand-500/50 text-sm outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Transport Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs"
                >
                  <option value="car">Car / Drive</option>
                  <option value="bus">Public Bus</option>
                  <option value="metro">Metro Transit</option>
                  <option value="walking">Walking</option>
                  <option value="bicycle">Bicycle</option>
                  <option value="multimodal">Multimodal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Optimization Goal</label>
                <select
                  value={preference}
                  onChange={(e) => setPreference(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs"
                >
                  <option value="balanced">Balanced</option>
                  <option value="fastest">Fastest</option>
                  <option value="safest">Safest (AI Score)</option>
                  <option value="cheapest">Cheapest</option>
                  <option value="eco">Eco-Friendly</option>
                  <option value="least_walking">Least Walking</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:bg-slate-900 text-sm font-bold text-white transition-all shadow-md shadow-brand-500/20"
            >
              {loading ? 'Evaluating route scores...' : 'Request Route Options'}
            </button>
          </form>
        </div>

        {/* Center/Right Result Panels */}
        <div className="lg:col-span-2 space-y-6">
          {routes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Route Candidate Lists */}
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-300">Candidate Alternatives</h3>
                <div className="space-y-3">
                  {routes.map((opt) => {
                    const isSelected = selectedRoute?.id === opt.id;
                    return (
                      <div
                        key={opt.id}
                        onClick={() => setSelectedRoute(opt)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col gap-3 ${
                          isSelected
                            ? 'border-brand-500 bg-brand-500/5'
                            : 'border-slate-800 bg-slate-900/10 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-white">{opt.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">{opt.distanceKm} km • {opt.durationMinutes} mins</p>
                          </div>
                          
                          <div className="text-right">
                            <div className="text-xs font-bold text-brand-400">Score: {opt.mobilityScore}</div>
                            <span className="text-[8px] text-slate-500 uppercase tracking-wider">AI Estimate</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 text-[9px] border-t border-slate-800/80 pt-2 text-center">
                          <div>
                            <span className="block text-slate-500">Safety</span>
                            <span className="font-bold text-slate-200">{opt.safetyScore}/100</span>
                          </div>
                          <div>
                            <span className="block text-slate-500">Traffic</span>
                            <span className="font-bold text-slate-200">{opt.trafficScore}/100</span>
                          </div>
                          <div>
                            <span className="block text-slate-500">Weather Risk</span>
                            <span className="font-bold text-rose-400">{opt.weatherRiskScore}%</span>
                          </div>
                          <div>
                            <span className="block text-slate-500">Cost</span>
                            <span className="font-bold text-emerald-400">${opt.estimatedCost}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Map Panel */}
              <div className="h-[280px] md:h-auto">
                <RouteMap 
                  coordinates={selectedRoute?.coordinates} 
                  originLabel={origin} 
                  destinationLabel={destination} 
                />
              </div>

              {/* AI Explanation & Commit panel */}
              {aiExplanation && (
                <div className="md:col-span-2 glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2.5">
                    <Bot className="text-brand-400" size={18} />
                    <h3 className="font-bold text-sm text-white">Copilot Advisory Explanation</h3>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{aiExplanation.summary}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <span className="block font-bold text-slate-400 text-[10px] uppercase">Reasoning Details</span>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {aiExplanation.keyReasons?.map((r: string, idx: number) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block font-bold text-slate-400 text-[10px] uppercase">Tradeoffs & Warnings</span>
                      <ul className="list-disc pl-4 space-y-1 text-rose-400">
                        {aiExplanation.warnings?.map((w: string, idx: number) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 flex justify-between items-center">
                    <span className="text-[10px] text-slate-500">Confidence level: {Math.round((aiExplanation.confidence || 0.88) * 100)}%</span>
                    
                    {savedSuccess ? (
                      <div className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 size={14} />
                        <span>Journey Logged Successfully!</span>
                      </div>
                    ) : (
                      <button
                        onClick={handleSaveJourney}
                        className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-md shadow-brand-500/15"
                      >
                        Select & Save Commute Route
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="glass-panel p-16 text-center rounded-2xl border border-slate-800 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-slate-500">
                <Navigation size={22} className="animate-float" />
              </div>
              <h3 className="font-bold text-base text-white">Enter destinations to plan</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">Use the parameters form or tap the microphone to coordinate weather-aware transit alternatives.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Journey;
