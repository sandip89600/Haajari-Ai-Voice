import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getBusinessDateIST } from '@haajari/shared';
import { DICTIONARIES, LANGUAGES } from '../i18n/dictionaries.js';
import { dataService } from '../services/dataService.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('haajari_lang');
      return saved && DICTIONARIES[saved] ? saved : 'hi';
    } catch {
      return 'hi';
    }
  });

  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState('site-skh');
  const [businessDate, setBusinessDate] = useState(() => getBusinessDateIST());
  const [pendingPreview, setPendingPreview] = useState(null);
  const [lastSavedResult, setLastSavedResult] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState(null);

  const setLang = useCallback((code) => {
    if (!DICTIONARIES[code]) return;
    setLangState(code);
    try {
      localStorage.setItem('haajari_lang', code);
    } catch {
      // ignore storage failure
    }
  }, []);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    dataService
      .getSites()
      .then((list) => {
        if (!active || !Array.isArray(list) || list.length === 0) return;
        setSites(list);
        setSiteId((curr) => (list.some((s) => s.id === curr) ? curr : list[0].id));
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load sites', 'error');
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const activeSite = sites.find((s) => s.id === siteId) || {
    id: siteId,
    name: 'Shree Krishna Heights',
  };

  const t = DICTIONARIES[lang] || DICTIONARIES.en;
  const langMeta = LANGUAGES[lang] || LANGUAGES.hi;

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        langMeta,
        t,
        sites,
        siteId,
        setSiteId,
        activeSite,
        businessDate,
        setBusinessDate,
        pendingPreview,
        setPendingPreview,
        lastSavedResult,
        setLastSavedResult,
        refreshTick,
        triggerRefresh,
        toast,
        showToast,
        dataMode: dataService.mode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
