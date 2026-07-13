import { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import { defaultProfile } from '../data/defaultProfile.js';
import { defaultPortfolio } from '../data/defaultPortfolio.js';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, clearStorage } from '../lib/storage.js';

const AppContext = createContext(null);

const defaultSettings = {
  theme: 'dark',
  provider: import.meta.env.VITE_AI_PROVIDER || '',
  model: '',
  apiKey: import.meta.env.VITE_AI_KEY || '',
  fallbackProvider1: import.meta.env.VITE_FALLBACK_PROVIDER1 || '',
  fallbackKey1: import.meta.env.VITE_FALLBACK_KEY1 || '',
  fallbackProvider2: import.meta.env.VITE_FALLBACK_PROVIDER2 || '',
  fallbackKey2: import.meta.env.VITE_FALLBACK_KEY2 || '',
  abbreviated: true,
};

function initState() {
  const savedSettings = loadFromStorage(STORAGE_KEYS.SETTINGS, null);
  // Env vars always take priority for AI keys — user can override in Settings
  const envDefaults = {
    provider: import.meta.env.VITE_AI_PROVIDER || '',
    apiKey: import.meta.env.VITE_AI_KEY || '',
    fallbackProvider1: import.meta.env.VITE_FALLBACK_PROVIDER1 || '',
    fallbackKey1: import.meta.env.VITE_FALLBACK_KEY1 || '',
    fallbackProvider2: import.meta.env.VITE_FALLBACK_PROVIDER2 || '',
    fallbackKey2: import.meta.env.VITE_FALLBACK_KEY2 || '',
  };

  let settings;
  if (savedSettings) {
    settings = { ...defaultSettings, ...savedSettings };
    // Only fill empty fields from env — don't override user's manual Settings edits
    if (!settings.provider && envDefaults.provider) settings.provider = envDefaults.provider;
    if (!settings.apiKey && envDefaults.apiKey) settings.apiKey = envDefaults.apiKey;
    if (!settings.fallbackProvider1 && envDefaults.fallbackProvider1) settings.fallbackProvider1 = envDefaults.fallbackProvider1;
    if (!settings.fallbackKey1 && envDefaults.fallbackKey1) settings.fallbackKey1 = envDefaults.fallbackKey1;
    if (!settings.fallbackProvider2 && envDefaults.fallbackProvider2) settings.fallbackProvider2 = envDefaults.fallbackProvider2;
    if (!settings.fallbackKey2 && envDefaults.fallbackKey2) settings.fallbackKey2 = envDefaults.fallbackKey2;
  } else {
    settings = defaultSettings;
  }

  return {
    profile: loadFromStorage(STORAGE_KEYS.PROFILE, null),
    portfolio: loadFromStorage(STORAGE_KEYS.PORTFOLIO, defaultPortfolio),
    chat: loadFromStorage(STORAGE_KEYS.CHAT, []),
    scenarios: loadFromStorage(STORAGE_KEYS.SCENARIOS, []),
    settings,
    savedProfiles: loadFromStorage(STORAGE_KEYS.SAVED_PROFILES, []),
    toasts: [],
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_PROFILE':
      return { ...state, profile: { ...action.payload, lastUpdated: new Date().toISOString() } };
    case 'UPDATE_PROFILE': {
      const updated = { ...state.profile, [action.field]: action.value, lastUpdated: new Date().toISOString() };
      // Auto-recalculate currentNW when individual investment fields change
      const nwFields = ['indiaStocks', 'indiaBonds', 'indiaOther', 'cashSavings', 'usStocks', 'usBonds', 'usdInr'];
      if (nwFields.includes(action.field)) {
        const usdInr = updated.usdInr || 85;
        updated.currentNW = (updated.indiaStocks || 0) + (updated.indiaBonds || 0) + (updated.indiaOther || 0) + (updated.cashSavings || 0) + ((updated.usStocks || 0) + (updated.usBonds || 0)) * usdInr;
        updated.usPortfolioUSD = (updated.usStocks || 0) + (updated.usBonds || 0);
      }
      // Auto-recalculate passive income
      const passiveFields = ['currentDividendIncome', 'currentRentalIncome', 'currentInterestIncome'];
      if (passiveFields.includes(action.field)) {
        updated.currentPassiveIncome = (updated.currentDividendIncome || 0) + (updated.currentRentalIncome || 0) + (updated.currentInterestIncome || 0);
      }
      return { ...state, profile: updated };
    }
    case 'SET_PORTFOLIO':
      return { ...state, portfolio: action.payload };
    case 'UPDATE_PORTFOLIO_ITEM': {
      const newPortfolio = state.portfolio.map(item =>
        item.id === action.id ? { ...item, ...action.updates } : item
      );
      return { ...state, portfolio: newPortfolio };
    }
    case 'ADD_CHAT_MESSAGE':
      return { ...state, chat: [...state.chat, action.payload] };
    case 'CLEAR_CHAT':
      return { ...state, chat: [] };
    case 'SAVE_SCENARIO':
      return { ...state, scenarios: [...state.scenarios, action.payload] };
    case 'DELETE_SCENARIO':
      return { ...state, scenarios: state.scenarios.filter(s => s.id !== action.id) };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts.slice(-2), { id: Date.now(), ...action.payload }] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.id) };
    case 'SAVE_PROFILE_SLOT': {
      const slot = {
        id: action.id || `profile_${Date.now()}`,
        name: action.name,
        savedAt: new Date().toISOString(),
        profile: { ...state.profile },
        portfolio: [...state.portfolio],
      };
      const existing = state.savedProfiles.filter(p => p.id !== slot.id);
      return { ...state, savedProfiles: [...existing, slot] };
    }
    case 'LOAD_PROFILE_SLOT': {
      const slot = state.savedProfiles.find(p => p.id === action.id);
      if (!slot) return state;
      return { ...state, profile: slot.profile, portfolio: slot.portfolio || state.portfolio };
    }
    case 'DELETE_PROFILE_SLOT':
      return { ...state, savedProfiles: state.savedProfiles.filter(p => p.id !== action.id) };
    case 'RESET_ALL':
      // Clear all localStorage
      Object.values(STORAGE_KEYS).forEach(k => clearStorage(k));
      return {
        profile: null,
        portfolio: defaultPortfolio,
        chat: [],
        scenarios: [],
        settings: { ...defaultSettings },
        savedProfiles: [],
        toasts: [],
      };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, initState);
  const saveTimerRef = useRef({});

  const debouncedSave = useCallback((key, value) => {
    if (saveTimerRef.current[key]) clearTimeout(saveTimerRef.current[key]);
    saveTimerRef.current[key] = setTimeout(() => saveToStorage(key, value), 500);
  }, []);

  useEffect(() => {
    if (state.profile) debouncedSave(STORAGE_KEYS.PROFILE, state.profile);
  }, [state.profile, debouncedSave]);

  useEffect(() => {
    debouncedSave(STORAGE_KEYS.PORTFOLIO, state.portfolio);
  }, [state.portfolio, debouncedSave]);

  useEffect(() => {
    debouncedSave(STORAGE_KEYS.CHAT, state.chat);
  }, [state.chat, debouncedSave]);

  useEffect(() => {
    debouncedSave(STORAGE_KEYS.SCENARIOS, state.scenarios);
  }, [state.scenarios, debouncedSave]);

  useEffect(() => {
    debouncedSave(STORAGE_KEYS.SETTINGS, state.settings);
  }, [state.settings, debouncedSave]);

  useEffect(() => {
    debouncedSave(STORAGE_KEYS.SAVED_PROFILES, state.savedProfiles);
  }, [state.savedProfiles, debouncedSave]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
  }, [state.settings.theme]);

  const addToast = useCallback((message, type = 'info') => {
    dispatch({ type: 'ADD_TOAST', payload: { message, toastType: type } });
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch, addToast }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export { defaultSettings };
