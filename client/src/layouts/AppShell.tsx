import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Compass,
  Sliders,
  MapPin,
  History,
  User,
  Truck,
  Building2,
  ShieldAlert,
  RotateCcw,
  Menu,
  X,
  Radio
} from 'lucide-react';

export const AppShell: React.FC = () => {
  const { profile, resetMovaData, updatePreferences } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!profile) return null;

  // Derive the active simulated mode (default to standard 'user' commuter)
  const currentRole = profile.preferences?.simulatedRole || 'user';

  // Navigation Items
  const navItems = [
    { name: 'Journey Assistant', path: '/app/journey', icon: Compass, roles: ['user', 'fleet_manager', 'campus_admin', 'emergency_operator', 'admin'] },
    { name: 'What-If Simulator', path: '/app/simulator', icon: Sliders, roles: ['user', 'fleet_manager', 'campus_admin', 'emergency_operator', 'admin'] },
    { name: 'Parking Intelligence', path: '/app/parking', icon: MapPin, roles: ['user', 'fleet_manager', 'campus_admin', 'emergency_operator', 'admin'] },
    { name: 'Mobility History', path: '/app/history', icon: History, roles: ['user', 'fleet_manager', 'campus_admin', 'emergency_operator', 'admin'] },
    { name: 'My Mova', path: '/app/profile', icon: User, roles: ['user', 'fleet_manager', 'campus_admin', 'emergency_operator', 'admin'] },
    
    // Subsystem channels
    { name: 'Fleet Management', path: '/app/fleet', icon: Truck, roles: ['fleet_manager', 'admin'] },
    { name: 'Campus Mobility', path: '/app/campus', icon: Building2, roles: ['campus_admin', 'admin'] },
    { name: 'Emergency Console', path: '/app/emergency', icon: ShieldAlert, roles: ['emergency_operator', 'admin'] },
  ];

  // Filters navigation by simulated role
  const filteredNavItems = navItems.filter(item => item.roles.includes(currentRole));

  const handleResetData = async () => {
    const confirmed = window.confirm(
      'Resetting will remove your local Mova identity and may prevent access to data previously associated with this device.\n\nDo you want to continue?'
    );
    if (confirmed) {
      await resetMovaData();
      navigate('/app/journey');
    }
  };

  const handleRoleSwitch = async (role: string) => {
    await updatePreferences({ simulatedRole: role });
    // Redirect to home base of role
    if (role === 'fleet_manager') navigate('/app/fleet');
    else if (role === 'campus_admin') navigate('/app/campus');
    else if (role === 'emergency_operator') navigate('/app/emergency');
    else navigate('/app/journey');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 font-normal">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-900/60 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800 bg-slate-900/20">
          <Link to="/app" className="flex items-center gap-2" onClick={() => setSidebarOpen(false)}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 font-extrabold text-white shadow-lg shadow-brand-500/25">
              MM
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">Mova AI</span>
              <span className="block text-[10px] text-brand-400 font-semibold tracking-wider uppercase">Your AI Copilot</span>
            </div>
          </Link>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-4 my-3 rounded-xl border border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 border border-brand-500/30">
              <User size={18} className="text-slate-300" />
              <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-950 bg-emerald-500 animate-pulse" />
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-sm truncate text-white">{profile.full_name || 'Traveler'}</p>
              <p className="text-[10px] uppercase font-bold tracking-wider text-brand-400 truncate">
                {currentRole.replace('_', ' ')} Mode
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-brand-600/20 text-white border border-brand-500/30 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-brand-400' : 'text-slate-400'} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Hackathon Developer Override Panel */}
        <div className="p-4 border-t border-slate-800/60 bg-slate-950/30 space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            <Radio size={12} className="text-brand-500 animate-pulse" />
            <span>Developer Sandbox</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px]">
            <button onClick={() => handleRoleSwitch('user')} className={`px-2 py-1.5 rounded bg-slate-800/50 hover:bg-slate-800 border text-left truncate ${currentRole === 'user' ? 'text-brand-400 font-bold border-brand-500/30' : 'text-slate-400 border-transparent'}`}>
              Commuter
            </button>
            <button onClick={() => handleRoleSwitch('fleet_manager')} className={`px-2 py-1.5 rounded bg-slate-800/50 hover:bg-slate-800 border text-left truncate ${currentRole === 'fleet_manager' ? 'text-brand-400 font-bold border-brand-500/30' : 'text-slate-400 border-transparent'}`}>
              Fleet Mgr
            </button>
            <button onClick={() => handleRoleSwitch('campus_admin')} className={`px-2 py-1.5 rounded bg-slate-800/50 hover:bg-slate-800 border text-left truncate ${currentRole === 'campus_admin' ? 'text-brand-400 font-bold border-brand-500/30' : 'text-slate-400 border-transparent'}`}>
              Campus Admin
            </button>
            <button onClick={() => handleRoleSwitch('emergency_operator')} className={`px-2 py-1.5 rounded bg-slate-800/50 hover:bg-slate-800 border text-left truncate ${currentRole === 'emergency_operator' ? 'text-brand-400 font-bold border-brand-500/30' : 'text-slate-400 border-transparent'}`}>
              Ambulance Op
            </button>
          </div>
        </div>

        {/* Sidebar Footer - Reset Data */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/40">
          <button 
            onClick={handleResetData}
            className="flex w-full items-center justify-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-slate-800/80 hover:border-rose-500/30 transition-all"
          >
            <RotateCcw size={16} />
            <span>Reset Mova Data</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header Bar */}
        <header className="flex h-16 items-center justify-between px-6 border-b border-slate-800 bg-slate-900/30 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden text-slate-400 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-semibold text-slate-500">Mova Copilot Connected</span>
              <span className="mx-2 h-1.5 w-1.5 inline-block rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentRole === 'emergency_operator' && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-400 text-xs font-bold uppercase tracking-wider animate-pulse">
                <ShieldAlert size={14} />
                <span>Active Emergency Line</span>
              </div>
            )}
          </div>
        </header>

        {/* Page Yield Outlet */}
        <main className="flex-1 overflow-y-auto bg-slate-950 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppShell;
