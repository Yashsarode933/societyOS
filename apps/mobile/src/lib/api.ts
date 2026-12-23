import axios from 'axios';
import { Platform } from 'react-native';

// Android emulator reaches the host machine via 10.0.2.2; iOS simulator uses localhost.
const LOCAL_API_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || LOCAL_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth token storage - will be set by AuthContext
let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

export default api;