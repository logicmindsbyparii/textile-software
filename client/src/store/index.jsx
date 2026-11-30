import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { createFreshEmptyData, createInitialDemoData } from './initialData';
import { createStoreActions } from './actions';
import * as selectors from './selectors';
import { CURRENT_VERSION, migrateState } from './migrations';

const STORE_KEY = 'tanabana_store_v2';
const AUTH_KEY = 'tanabana_active_user_v2';
// Raw copy of the data saved just before a version upgrade (safety net)
const BACKUP_KEY_PREFIX = 'tanabana_store_backup_before_v';

const StoreContext = createContext(null);

const loadInitialState = () => {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users)) {
        if (Number(parsed.version || 1) < CURRENT_VERSION) {
          const backupKey = BACKUP_KEY_PREFIX + CURRENT_VERSION;
          try {
            if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw);
          } catch {
            // storage full: still migrate in memory
          }
        }
        return migrateState(parsed);
      }
    }
  } catch (err) {
    console.error('Failed to read TanaBana store:', err);
  }
  return createInitialDemoData();
};

const loadActiveUser = (users) => {
  try {
    const rawId = localStorage.getItem(AUTH_KEY);
    if (rawId) {
      const found = (users || []).find((u) => u.id === rawId);
      if (found) return found;
    }
  } catch {
    // ignore
  }
  return null;
};

export const StoreProvider = ({ children }) => {
  const [state, setState] = useState(loadInitialState);
  const [currentUserId, setCurrentUserId] = useState(() => {
    const user = loadActiveUser(loadInitialState().users);
    return user ? user.id : null;
  });

  const currentUser = useMemo(
    () => (state.users || []).find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }, [state]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(AUTH_KEY, currentUserId);
      } else {
        localStorage.removeItem(AUTH_KEY);
      }
    } catch {
      // ignore
    }
  }, [currentUserId]);

  const showToast = (message, type = 'success') => {
    if (!message) return;
    if (type === 'danger' || type === 'error') {
      toast.error(message);
      return;
    }
    if (type === 'warning') {
      toast(message, {
        style: { borderColor: '#C77700', color: '#1B2430' },
      });
      return;
    }
    if (type === 'info') {
      toast(message, {
        style: { borderColor: '#2B6CB0', color: '#1B2430' },
      });
      return;
    }
    toast.success(message);
  };

  const clearToast = () => {
    toast.dismiss();
  };

  const login = (userId, pin) => {
    const user = (state.users || []).find((u) => u.id === userId);
    if (!user) return { ok: false, error: 'Please select a user card first.' };
    if (String(user.pin) !== String(pin)) {
      return { ok: false, error: 'Wrong PIN. Please check your 4-digit PIN and try again.' };
    }
    setCurrentUserId(user.id);
    showToast(`Welcome, ${user.name}`);
    return { ok: true, user };
  };

  const logout = () => {
    setCurrentUserId(null);
    clearToast();
  };

  const actions = createStoreActions({ state, setState, currentUser, showToast });

  const exportBackupJson = () => JSON.stringify(state, null, 2);

  const restoreBackupJson = (jsonString) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can restore backup.' };
    try {
      const parsed = JSON.parse(jsonString);
      if (
        !parsed ||
        !Array.isArray(parsed.users) ||
        !Array.isArray(parsed.parties) ||
        !Array.isArray(parsed.yarnPurchases) ||
        !Array.isArray(parsed.karigarEntries) ||
        !Array.isArray(parsed.orders)
      ) {
        return { ok: false, error: 'This file is not a valid TanaBana backup file.' };
      }
      setState(migrateState(parsed));
      showToast('Saved successfully');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not read this backup file. Please choose a valid JSON file.' };
    }
  };

  const clearDemoDataAndStartFresh = () => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can clear data.' };
    setState((prev) => createFreshEmptyData(prev));
    showToast('All demo entries cleared. Ready for fresh start.');
    return { ok: true };
  };

  const loadSampleDemoData = () => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can reload demo data.' };
    setState(createInitialDemoData());
    showToast('Sample demo data loaded.');
    return { ok: true };
  };

  const computed = useMemo(
    () => ({
      yarnStock: selectors.selectYarnStock(state),
      partyWiseYarn: selectors.selectPartyWiseYarn(state),
      clothStock: selectors.selectClothStock(state),
      sareeStock: selectors.selectSareeStock(state),
      homeMetrics: selectors.selectHomeMetrics(state),
    }),
    [state]
  );

  return (
    <StoreContext.Provider
      value={{
        state,
        currentUser,
        isAdmin,
        showToast,
        clearToast,
        login,
        logout,
        actions,
        selectors,
        computed,
        exportBackupJson,
        restoreBackupJson,
        clearDemoDataAndStartFresh,
        loadSampleDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};
