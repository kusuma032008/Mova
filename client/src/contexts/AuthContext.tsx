import React, { createContext, useContext, useEffect, useState } from 'react';
import supabase from '../lib/supabase';
import axios from 'axios';

export interface UserProfile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: 'user' | 'fleet_manager' | 'campus_admin' | 'emergency_operator' | 'admin';
  preferences: any;
}

interface AuthContextType {
  profile: UserProfile | null;
  anonymousId: string | null;
  loading: boolean;
  isOffline: boolean;
  savedPlaces: any[];
  recentJourneys: any[];
  updatePreferences: (preferences: any) => Promise<void>;
  addSavedPlace: (name: string, latitude: number, longitude: number, address?: string, type?: string) => Promise<void>;
  removeSavedPlace: (id: string) => Promise<void>;
  resetMovaData: () => Promise<void>;
  fetchRecentJourneys: () => Promise<void>;
  fetchSavedPlaces: () => Promise<void>;

  // Legacy / sandbox compatibility fields to prevent compilation breaks
  user: any | null;
  token: string | null;
  loginMock: (role: string) => void;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [anonymousId, setAnonymousId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<any[]>([]);
  const [recentJourneys, setRecentJourneys] = useState<any[]>([]);
  const [token, setToken] = useState<string | null>(null);

  // Sync token to Axios defaults for easy API calls
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Set API baseURL if configured
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL;
    if (apiBase) {
      axios.defaults.baseURL = apiBase;
    }
  }, []);

  // 1. Initialize anonymous auth session on mount
  useEffect(() => {
    initializeSession();
  }, []);

  const initializeSession = async () => {
    setLoading(true);
    try {
      // Check active Supabase Auth session
      let { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // Sign in anonymously
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
        session = data.session;
      }

      if (session) {
        setToken(session.access_token);
        setAnonymousId(session.user.id);

        // Fetch or create profile idempotently
        await fetchProfileWithRetry(session.user.id);
      }
    } catch (err: any) {
      console.warn('Supabase Auth or connection failed. Booting in Offline / Cached Mode.', err.message);
      setIsOffline(true);

      // Load offline cache
      const cachedProfile = localStorage.getItem('mova_cached_profile');
      const cachedPlaces = localStorage.getItem('mova_cached_saved_places');
      const cachedJourneys = localStorage.getItem('mova_cached_recent_journeys');

      if (cachedProfile) {
        const parsed = JSON.parse(cachedProfile);
        setProfile(parsed);
        setAnonymousId(parsed.id);
      } else {
        // Fallback default profile
        setProfile({
          id: 'offline-identity',
          full_name: 'Traveler',
          phone: '',
          role: 'user',
          preferences: {
            routePreference: 'balanced',
            transportMode: 'car',
            voiceEnabled: true,
            units: 'metric'
          }
        });
        setAnonymousId('offline-identity');
        setToken('offline-identity');
      }

      if (cachedPlaces) setSavedPlaces(JSON.parse(cachedPlaces));
      if (cachedJourneys) setRecentJourneys(JSON.parse(cachedJourneys));
      setLoading(false);
    }
  };

  const fetchProfileWithRetry = async (userId: string, retries = 4, delay = 500) => {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await axios.get('/api/profile');
        if (res.data && res.data.success) {
          const userProfile = res.data.data;
          setProfile(userProfile);
          setIsOffline(false);

          // Cache profile locally
          localStorage.setItem('mova_cached_profile', JSON.stringify(userProfile));

          // Fetch dependent user records
          await Promise.all([
            fetchSavedPlaces(),
            fetchRecentJourneys()
          ]);

          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn(`Attempt ${i + 1} to load profile failed, retrying...`);
      }
      if (i < retries - 1) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    // Fallback if profile retrieval times out but connection is technically open
    const cachedProfile = localStorage.getItem('mova_cached_profile');
    if (cachedProfile) {
      const parsed = JSON.parse(cachedProfile);
      setProfile(parsed);
      setAnonymousId(parsed.id);
    } else {
      setProfile({
        id: userId,
        full_name: 'Traveler',
        phone: '',
        role: 'user',
        preferences: {
          routePreference: 'balanced',
          transportMode: 'car',
          voiceEnabled: true,
          units: 'metric'
        }
      });
      setAnonymousId(userId);
    }
    setIsOffline(true);
    setLoading(false);
  };

  const fetchSavedPlaces = async () => {
    try {
      const res = await axios.get('/api/saved-places');
      if (res.data && res.data.success) {
        const places = res.data.data;
        setSavedPlaces(places);
        localStorage.setItem('mova_cached_saved_places', JSON.stringify(places));
      }
    } catch (err) {
      console.warn('Could not fetch saved places from server.');
    }
  };

  const fetchRecentJourneys = async () => {
    try {
      const res = await axios.get('/api/journeys');
      if (res.data && res.data.success) {
        const journeys = res.data.data;
        setRecentJourneys(journeys);
        localStorage.setItem('mova_cached_recent_journeys', JSON.stringify(journeys));
      }
    } catch (err) {
      console.warn('Could not fetch recent journeys from server.');
    }
  };

  const updatePreferences = async (preferences: any) => {
    if (!profile) return;

    const mergedPrefs = { ...profile.preferences, ...preferences };
    const updatedProfile = { ...profile, preferences: mergedPrefs };

    // Update local state immediately
    setProfile(updatedProfile);
    localStorage.setItem('mova_cached_profile', JSON.stringify(updatedProfile));

    try {
      if (!isOffline) {
        const res = await axios.patch('/api/preferences', { preferences: mergedPrefs });
        if (res.data && res.data.success) {
          setIsOffline(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Failed to sync preferences to Supabase.');
    }
  };

  const addSavedPlace = async (name: string, latitude: number, longitude: number, address?: string, type?: string) => {
    if (!profile) return;

    const newPlace = {
      id: 'local-place-' + Date.now(),
      name,
      latitude,
      longitude,
      address: address || '',
      type: type || 'favorite',
      created_at: new Date().toISOString()
    };

    // Optimistic UI updates
    const updatedPlaces = [newPlace, ...savedPlaces];
    setSavedPlaces(updatedPlaces);
    localStorage.setItem('mova_cached_saved_places', JSON.stringify(updatedPlaces));

    try {
      const res = await axios.post('/api/saved-places', {
        name,
        latitude,
        longitude,
        address,
        type
      });
      if (res.data && res.data.success) {
        await fetchSavedPlaces();
      }
    } catch (err) {
      console.warn('Server offline. Saved place stored in offline cache.');
    }
  };

  const removeSavedPlace = async (id: string) => {
    const updatedPlaces = savedPlaces.filter(p => p.id !== id);
    setSavedPlaces(updatedPlaces);
    localStorage.setItem('mova_cached_saved_places', JSON.stringify(updatedPlaces));

    try {
      if (!id.startsWith('local-place-')) {
        await axios.delete(`/api/saved-places/${id}`);
      }
    } catch (err) {
      console.warn('Server offline. Saved place deleted locally.');
    }
  };

  const resetMovaData = async () => {
    setLoading(true);
    try {
      // 1. Sign out of Supabase
      await supabase.auth.signOut();

      // 2. Clear localStorage
      localStorage.removeItem('mova_cached_profile');
      localStorage.removeItem('mova_cached_saved_places');
      localStorage.removeItem('mova_cached_recent_journeys');

      // 3. Reset local states
      setProfile(null);
      setSavedPlaces([]);
      setRecentJourneys([]);
      setToken(null);
      setAnonymousId(null);

      // 4. Trigger fresh anonymous auth session
      await initializeSession();
    } catch (err) {
      console.error('Failed to reset Mova session', err);
      setLoading(false);
    }
  };

  // Legacy sandbox mode stubs to satisfy dashboard modes
  const loginMock = (role: string) => {
    updatePreferences({ simulatedRole: role });
  };

  const signOutUser = async () => {
    await resetMovaData();
  };

  return (
    <AuthContext.Provider value={{
      profile,
      anonymousId,
      loading,
      isOffline,
      savedPlaces,
      recentJourneys,
      updatePreferences,
      addSavedPlace,
      removeSavedPlace,
      resetMovaData,
      fetchRecentJourneys,
      fetchSavedPlaces,
      user: profile ? { id: profile.id, email: 'anonymous@mova.ai' } : null,
      token,
      loginMock,
      signOutUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
