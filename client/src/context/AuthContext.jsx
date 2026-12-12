import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getAdminToken,
  getGuestToken,
  getInviteToken,
  setAdminToken,
  setGuestToken,
  setInviteToken
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [bootstrap, setBootstrap] = useState(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [guestUnlocked, setGuestUnlocked] = useState(false);
  const [adminToken, setAdminTokenState] = useState(() => getAdminToken());

  const refreshBootstrap = useCallback(async () => {
    try {
      const info = await apiRequest('/api/public/bootstrap');
      setBootstrap(info);

      // Check URL ?invite=TOKEN if present
      const params = new URLSearchParams(window.location.search);
      const urlInvite = params.get('invite');
      if (urlInvite) {
        setInviteToken(urlInvite);
        try {
          const res = await apiRequest('/api/public/guest/unlock', {
            method: 'POST',
            body: { inviteToken: urlInvite }
          });
          if (res.guestToken) {
            setGuestToken(res.guestToken);
            setGuestUnlocked(true);
          }
        } catch {
          // Invalid invite token falls back to gate
        }
      } else if (info.guestAccessMode === 'public' || getAdminToken()) {
        setGuestUnlocked(true);
      } else if (getGuestToken() || getInviteToken()) {
        // Verify existing token against /api/wedding/home
        try {
          await apiRequest('/api/wedding/home');
          setGuestUnlocked(true);
        } catch {
          setGuestToken('');
          setGuestUnlocked(false);
        }
      } else {
        setGuestUnlocked(false);
      }
    } catch {
      // ignore initial error
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const unlockGuest = async ({ password = '', inviteToken = '' }) => {
    const res = await apiRequest('/api/public/guest/unlock', {
      method: 'POST',
      body: { password, inviteToken }
    });
    if (res.guestToken) {
      setGuestToken(res.guestToken);
      if (inviteToken) setInviteToken(inviteToken);
      setGuestUnlocked(true);
    }
    return res;
  };

  const loginAdmin = async (username, password) => {
    const res = await apiRequest('/api/admin/login', {
      method: 'POST',
      body: { username, password }
    });
    setAdminToken(res.token);
    setAdminTokenState(res.token);
    setGuestUnlocked(true);
    return res;
  };

  const logoutAdmin = () => {
    setAdminToken('');
    setAdminTokenState('');
  };

  return (
    <AuthContext.Provider
      value={{
        bootstrap,
        loadingBootstrap,
        guestUnlocked,
        isAdmin: Boolean(adminToken),
        refreshBootstrap,
        unlockGuest,
        loginAdmin,
        logoutAdmin
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
