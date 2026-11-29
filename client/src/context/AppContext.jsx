import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getBusinessDateIST } from '@haajari/shared';
import { DICTIONARIES, LANGUAGES } from '../i18n/dictionaries.js';
import { authService, dataService } from '../services/dataService.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('haajari_lang');
      return saved && DICTIONARIES[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState('');
  const [authLoading, setAuthLoading] = useState(true);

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

  const refreshSession = useCallback(async () => {
    try {
      const res = await authService.me();
      setUser(res.user);
      setCompany(res.company || null);
      const siteList = res.sites || [];
      setSites(siteList);
      setSiteId((curr) => {
        if (curr && siteList.some((s) => s.id === curr)) return curr;
        return siteList[0]?.id || '';
      });
      return res;
    } catch {
      setUser(null);
      setCompany(null);
      setSites([]);
      setSiteId('');
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshSites = useCallback(async () => {
    try {
      const list = await dataService.getSites();
      setSites(list);
      setSiteId((curr) => {
        if (curr && list.some((s) => s.id === curr)) return curr;
        return list[0]?.id || '';
      });
    } catch {
      setSites([]);
    }
  }, []);

  const login = useCallback(
    async (payload) => {
      await authService.login(payload);
      return refreshSession();
    },
    [refreshSession]
  );

  const register = useCallback(
    async (payload) => {
      await authService.register(payload);
      return refreshSession();
    },
    [refreshSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setCompany(null);
      setSites([]);
      setSiteId('');
      setPendingPreview(null);
      setLastSavedResult(null);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const activeSite = sites.find((s) => s.id === siteId) || null;
  const t = DICTIONARIES[lang] || DICTIONARIES.en;
  const langMeta = LANGUAGES[lang] || LANGUAGES.en;

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        langMeta,
        t,
        user,
        setUser,
        company,
        setCompany,
        authLoading,
        login,
        register,
        logout,
        refreshSession,
        refreshSites,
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
