import React, { useState, useEffect } from 'react';
import axios from 'axios';
import RouteMap from '../../components/mobility/RouteMap';
import { ShieldAlert, Bot, Mic, MicOff, Star, HeartPulse, ShieldCheck, RefreshCw, Volume2, VolumeX } from 'lucide-react';

interface Hospital {
  name: string;
  emergencyAvailability: string;
  distanceKm: number;
  etaMinutes: number;
  suitability: string;
  capacityStatus: string;
}

export const Emergency: React.FC = () => {
  const [origin, setOrigin] = useState('');
  const [hospital, setHospital] = useState('City Central Hospital');
  const [emType, setEmType] = useState('cardiac');
  
  const [activeIncident, setActiveIncident] = useState<any>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(false);
  const [routeDelayApplied, setRouteDelayApplied] = useState(false);

  // Speech and Voice Copilot States
  const [isListening, setIsListening] = useState(false);
  const [speechMuted, setSpeechMuted] = useState(false);
  const [voiceLog, setVoiceLog] = useState<string[]>(['Voice Copilot initialized. Say "Find an alternative route" or "What\'s the traffic ahead?"']);

  useEffect(() => {
    loadHospitals();
  }, []);

  const loadHospitals = async () => {
    try {
      const res = await axios.post('/api/emergency/hospitals', { originLat: 37.7749, originLng: -122.4194 });
      if (res.data && res.data.success) {
        setHospitals(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin) return;

    setLoading(true);
    try {
      const res = await axios.post('/api/emergency/start', {
        origin,
        hospital,
        emergencyType: emType,
        priority: 'critical'
      });

      if (res.data && res.data.success) {
        setActiveIncident(res.data.data);
        speakText(`Emergency routing activated. Recommended destination is ${hospital}.`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeechCommand = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Your browser does not support Speech Recognition. Please type or use buttons.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      setVoiceLog(prev => [...prev, `Operator: "${text}"`]);

      try {
        setLoading(true);
        // Call voice controller endpoint to analyze dispatcher commands
        const res = await axios.post('/api/voice/intent', { transcript: text, mode: 'emergency' });
        if (res.data && res.data.success) {
          const result = res.data.data;
          
          if (result.intent === 'reroute' || result.intent === 'alternative') {
            triggerReroute();
          } else if (result.intent === 'status' || result.intent === 'eta') {
            const reply = `Emergency route is active. Current ETA is approximately ${routeDelayApplied ? '14' : '8'} minutes.`;
            setVoiceLog(prev => [...prev, `MobiMind: "${reply}"`]);
            speakText(reply);
          } else {
            const reply = `Acknowledged. Standing by for instructions.`;
            setVoiceLog(prev => [...prev, `MobiMind: "${reply}"`]);
            speakText(reply);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    recognition.start();
  };

  const speakText = (text: string) => {
    if (speechMuted) return;
    const synth = window.speechSynthesis;
    if (synth) {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      synth.speak(utterance);
    }
  };

  const triggerReroute = () => {
    setRouteDelayApplied(true);
    const msg = 'Reroute confirmed. Diverting from highway congestion to Route B local. ETA is 9 minutes.';
    setVoiceLog(prev => [...prev, `MobiMind: "${msg}"`]);
    speakText(msg);
  };

  const handleCompleteIncident = async () => {
    if (!activeIncident) return;
    try {
      await axios.post(`/api/emergency/${activeIncident.id}/complete`);
      setActiveIncident(null);
      setRouteDelayApplied(false);
      setOrigin('');
      setVoiceLog(['Voice Copilot initialized. Standing by.']);
      speakText('Incident logged and completed. Standing by.');
    } catch (err) {
      console.error(err);
      setActiveIncident(null);
      setRouteDelayApplied(false);
    }
  };

  // Coordinates formatting based on state
  const getCoordinates = () => {
    if (routeDelayApplied) {
      // Local street coordinates (Route B)
      return [
        { lat: 37.7749, lng: -122.4194 },
        { lat: 37.7720, lng: -122.4180 },
        { lat: 37.7680, lng: -122.4150 },
        { lat: 37.7650, lng: -122.4120 },
        { lat: 37.7659, lng: -122.4184 }
      ];
    }
    // Highway route coordinates (Route A)
    return [
      { lat: 37.7749, lng: -122.4194 },
      { lat: 37.7760, lng: -122.4150 },
      { lat: 37.7780, lng: -122.4100 },
      { lat: 37.7820, lng: -122.4080 },
      { lat: 37.7858, lng: -122.4064 }
    ];
  };

  return (
    <div className="space-y-6">
      
      {/* Disclaimer and Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-emergency-600/10 border border-emergency-500/20 p-4 rounded-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-emergency-500 animate-pulse" size={24} />
            <h1 className="text-2xl font-black text-white tracking-tight">EMERGENCY ASSISTANT MODE</h1>
          </div>
          <p className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">
            Decision-support system — verify route conditions with operational dispatch systems.
          </p>
        </div>

        <button
          onClick={() => setSpeechMuted(!speechMuted)}
          className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-rose-500/5 transition-all"
        >
          {speechMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <span>{speechMuted ? 'Muted' : 'Voice Feedback Active'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Dispatch Control Form / Active Details */}
        <div className="space-y-6 self-start">
          
          {!activeIncident ? (
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2">Start Ambulance Dispatch</h3>
              <form onSubmit={handleStartEmergency} className="space-y-4 text-xs">
                
                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Origin (Ambulance Base)</label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Station 4 Central"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 outline-none text-slate-100"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Hospital Target</label>
                  <select
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    <option value="City Central Hospital">City Central Hospital (Trauma Hub)</option>
                    <option value="Mercy Memorial Hospital">Mercy Memorial Hospital</option>
                    <option value="Valley Medical Center">Valley Medical Center</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Incident Severity Type</label>
                  <select
                    value={emType}
                    onChange={(e) => setEmType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    <option value="cardiac">Cardiac Arrest</option>
                    <option value="accident">Motor Vehicle Collision</option>
                    <option value="trauma">Severe Trauma Injury</option>
                    <option value="respiratory">Respiratory Fail</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-emergency-600 hover:bg-emergency-500 font-bold text-sm text-white rounded-xl shadow-lg shadow-emergency-500/20"
                >
                  Initiate Emergency Route
                </button>
              </form>
            </div>
          ) : (
            <div className="glass-panel p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-4">
              <div className="flex justify-between items-center border-b border-rose-500/10 pb-2">
                <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">Active Emergency Dispatch</span>
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              </div>

              <div className="text-xs space-y-2 text-slate-300">
                <p><b>Origin:</b> {activeIncident.origin_text || origin}</p>
                <p><b>Target:</b> {activeIncident.destination_text || hospital}</p>
                <p><b>ETA:</b> <span className="font-bold text-white">{routeDelayApplied ? '9 minutes (diverted)' : '8 minutes'}</span></p>
                <p><b>Severity:</b> <span className="uppercase text-rose-400 font-bold">{emType}</span></p>
              </div>

              {/* Congestion warning trigger */}
              {!routeDelayApplied && (
                <div className="p-3 bg-rose-950/20 border border-rose-500/30 rounded-xl text-xs text-rose-400 space-y-2">
                  <div className="font-bold flex items-center gap-1">
                    <ShieldAlert size={14} />
                    <span>REROUTE SUGGESTED</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">Incident ahead on highway causes a 12-minute delay. Select alternative bypass.</p>
                  <button
                    onClick={triggerReroute}
                    className="w-full py-1.5 bg-rose-600 hover:bg-rose-500 rounded font-bold text-white text-[10px]"
                  >
                    Accept Reroute (Route B Bypass)
                  </button>
                </div>
              )}

              <button
                onClick={handleCompleteIncident}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-white"
              >
                Complete & Log Dispatch
              </button>
            </div>
          )}

        </div>

        {/* Center Map / Reroute Alerts & Voice Copilot */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Map Preview */}
          <div className="h-[280px]">
            <RouteMap 
              coordinates={getCoordinates()} 
              originLabel="Ambulance Base" 
              destinationLabel={hospital}
              emergencyMode={true}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Hospital availability table */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="font-bold text-xs text-slate-300">Hospital Capability Ranks</h3>
              <div className="space-y-2">
                {hospitals.map((h, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-900/40 rounded-xl border border-slate-800 text-[10px] space-y-1">
                    <div className="flex justify-between items-center font-bold text-slate-200">
                      <span>{h.name}</span>
                      <span className={h.capacityStatus.includes('Full') ? 'text-rose-400' : 'text-emerald-400'}>{h.emergencyAvailability}</span>
                    </div>
                    <div className="text-slate-400">ETA: {h.etaMinutes} min • {h.suitability}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Voice dispatcher console */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-300">Copilot Speech Log</span>
                <button
                  onClick={handleSpeechCommand}
                  className={`p-1.5 rounded-lg border transition-all ${
                    isListening
                      ? 'bg-rose-600 border-rose-500 text-white animate-pulse'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                  title="Dispatch speak control"
                >
                  {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[100px] text-[10px] text-slate-400 font-sans pr-2">
                {voiceLog.map((log, idx) => (
                  <p key={idx} className={log.startsWith('Operator') ? 'text-brand-400' : 'text-slate-300'}>
                    {log}
                  </p>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800/80 text-[9px] text-slate-500 text-center">
                Tap microphone to issue speech instructions. Speak clearly.
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default Emergency;
