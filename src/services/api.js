import axios from 'axios';
import { API_BASE_URL, AUTH_TOKEN_KEY } from '../config/constants';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint =
      url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && onUnauthorized) {
      onUnauthorized();
    }

    return Promise.reject(error);
  }
);

// Auth
export const login = (username, password) =>
  api.post('/auth/login', { username, password });

export const register = (username, password) =>
  api.post('/auth/register', { username, password });

export const getMe = () => api.get('/auth/me');

// 1. Get a random cat for swiping
export const getRandomCat = () => api.get('/home/me/next');

// 2. Like a cat
export const sendLike = (catId) => api.post(`/home/me/like/${catId}`);

// 3. Dislike a cat
export const sendDislike = (catId) => api.post(`/home/me/dislike/${catId}`);

// 4. Get all matches
export const getMatches = () => api.get('/matches/me');

// Cat helpers
export const getCatById = (catId) => api.get(`/cat/${catId}`);
export const getMyCat = () => api.get('/cat/me');

// 5. Send message to a match (triggers Ollama)
// Backend expects: PUT /conversations/{conversationId} with body { messageText, authorId, targetedProfile }
export const sendMessage = ({ conversationId, messageText, authorId, targetedProfile }) =>
  api.put(`/conversations/${conversationId}`, { messageText, authorId, targetedProfile });

export default api;