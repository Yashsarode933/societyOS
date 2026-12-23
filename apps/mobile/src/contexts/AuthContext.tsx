import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { API_BASE_URL, setAuthToken } from '../lib/api';

// In-memory fallback for when SecureStore is unavailable (Expo Go / web)
const memoryStorage: Record<string, string> = {};

// SecureStore in native builds; in-memory fallback for Expo Go / web
const storeItem = async (key: string, value: string) => {
  try {
    await SecureStore.setItemAsync(key, value);
    return;
  } catch {
    memoryStorage[key] = value;
  }
};

const getItem = async (key: string): Promise<string | null> => {
  try {
    const value = await SecureStore.getItemAsync(key);
    if (value !== null) return value;
  } catch {
    // no-op
  }
  return memoryStorage[key] ?? null;
};

const removeItem = async (key: string) => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // no-op — SecureStore unavailable
  } finally {
    // always drop the fallback copy, whatever SecureStore did
    delete memoryStorage[key];
  }
};

interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  tenantId: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, tenantSlug: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  tenantSlug: string;
  inviteToken?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Mock user for demo/testing without API
const MOCK_USER: User = {
  id: '1',
  email: 'resident@example.com',
  firstName: 'John',
  lastName: 'Doe',
  role: 'RESIDENT',
  tenantId: '1',
};

const MOCK_TOKEN = 'mock-demo-token-for-testing';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAuthState = async () => {
      try {
        const storedToken = await getItem('authToken');
        const storedUser = await getItem('authUser');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setAuthToken(storedToken);
          setUser(JSON.parse(storedUser));
          axios.defaults.headers.common.Authorization = `Bearer ${storedToken}`;
        }
      } catch (error) {
        console.error('Failed to load auth state:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadAuthState();
  }, []);

  const login = async (email: string, password: string, tenantSlug: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, { email, password, tenantSlug });
      const result = response.data.data;
      // MFA flow is not implemented in the mobile app yet
      if (result.mfaRequired) {
        const mfaError = new Error('MFA is not supported in the mobile app yet');
        mfaError.name = 'MfaNotSupported';
        throw mfaError;
      }
      const { user, accessToken: token } = result;
      setUser(user);
      setToken(token);
      setAuthToken(token);
      axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      await storeItem('authToken', token);
      await storeItem('authUser', JSON.stringify(user));
    } catch (error: any) {
      // Fall back to mock only when the API is unreachable (network error,
      // no response). A real 4xx/5xx answer means the user's credentials or
      // society are wrong — surface that, never silently log in as a fake user.
      if (error.response || error.name === 'MfaNotSupported') throw error;
      console.warn('API not available, using mock login');
      setUser(MOCK_USER);
      setToken(MOCK_TOKEN);
      setAuthToken(MOCK_TOKEN);
      axios.defaults.headers.common.Authorization = `Bearer ${MOCK_TOKEN}`;
      await storeItem('authToken', MOCK_TOKEN);
      await storeItem('authUser', JSON.stringify(MOCK_USER));
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/register`, data);
      const result = response.data.data;
      // MFA flow is not implemented in the mobile app yet
      if (result.mfaRequired) {
        const mfaError = new Error('MFA is not supported in the mobile app yet');
        mfaError.name = 'MfaNotSupported';
        throw mfaError;
      }
      const { user, accessToken: token } = result;
      setUser(user);
      setToken(token);
      setAuthToken(token);
      axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      await storeItem('authToken', token);
      await storeItem('authUser', JSON.stringify(user));
    } catch (error: any) {
      // Fall back to mock only when the API is unreachable; real API errors
      // (4xx/5xx) mean the registration genuinely failed — surface them.
      if (error.response || error.name === 'MfaNotSupported') throw error;
      console.warn('API not available, using mock register');
      const mockUser = { ...MOCK_USER, email: data.email, firstName: data.firstName };
      setUser(mockUser);
      setToken(MOCK_TOKEN);
      setAuthToken(MOCK_TOKEN);
      axios.defaults.headers.common.Authorization = `Bearer ${MOCK_TOKEN}`;
      await storeItem('authToken', MOCK_TOKEN);
      await storeItem('authUser', JSON.stringify(mockUser));
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
    delete axios.defaults.headers.common.Authorization;
    await removeItem('authToken');
    await removeItem('authUser');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};