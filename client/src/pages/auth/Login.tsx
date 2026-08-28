import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, UserRole } from '../../contexts/AuthContext';
import supabase from '../../lib/supabase';
import { ShieldCheck, UserCheck, ShieldAlert, Cpu } from 'lucide-react';

export const Login: React.FC = () => {
  const { loginMock } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sandbox bypass is enabled ONLY if VITE_DEMO_MODE is explicitly configured
  const demoModeEnabled = import.meta.env.VITE_DEMO_MODE === 'true';

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please supply both email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Successful login - context auto-listens and fetches profile
      navigate('/app/journey');
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (role: UserRole) => {
    if (!demoModeEnabled) return;
    loginMock(role);
    // Redirect to home base of role
    if (role === 'fleet_manager') navigate('/app/fleet');
    else if (role === 'campus_admin') navigate('/app/campus');
    else if (role === 'emergency_operator') navigate('/app/emergency');
    else navigate('/app/journey');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 h-[350px] w-[350px] rounded-full bg-brand-500/10 blur-[80px] pointer-events-none" />

      <div className="w-full max-w-md glass-panel p-8 rounded-2xl border border-slate-800 shadow-2xl relative z-10 space-y-6">
        
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 font-extrabold text-white text-xl shadow-lg shadow-brand-500/20">
            MM
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Sign In to MobiMind AI</h2>
          <p className="text-xs text-slate-400">Unlock your AI-powered Smart Mobility Copilot</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleCredentialsLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@mobimind.ai"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500/50 text-sm outline-none transition-all text-white"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500/50 text-sm outline-none transition-all text-white"
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:bg-slate-800 disabled:text-slate-500 font-bold text-sm text-white transition-all shadow-md shadow-brand-500/15"
          >
            {loading ? 'Validating credentials...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Don't have an account? <Link to="/signup" className="text-brand-400 hover:underline">Sign up</Link>
        </p>

        {/* Quick Sandbox Login Buttons - Gated behind demoModeEnabled */}
        {demoModeEnabled && (
          <>
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-800/80"></div>
              <span className="flex-shrink mx-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider">Quick Operator Login</span>
              <div className="flex-grow border-t border-slate-800/80"></div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button 
                onClick={() => handleQuickLogin('user')}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/60 text-slate-300 hover:text-white font-medium transition-all"
              >
                <Cpu size={14} className="text-brand-400" />
                <span>Commuter</span>
              </button>
              
              <button 
                onClick={() => handleQuickLogin('fleet_manager')}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/60 text-slate-300 hover:text-white font-medium transition-all"
              >
                <UserCheck size={14} className="text-amber-400" />
                <span>Fleet Manager</span>
              </button>

              <button 
                onClick={() => handleQuickLogin('campus_admin')}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/60 text-slate-300 hover:text-white font-medium transition-all"
              >
                <ShieldCheck size={14} className="text-emerald-400" />
                <span>Campus Admin</span>
              </button>

              <button 
                onClick={() => handleQuickLogin('emergency_operator')}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/60 text-slate-300 hover:text-white font-medium transition-all"
              >
                <ShieldAlert size={14} className="text-rose-500 animate-pulse" />
                <span>Emergency Op</span>
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default Login;
