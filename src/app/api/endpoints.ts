import { API_URL } from '../config';

export const endpoints = {
  login: `${API_URL}/Auth/login`,
  logout: `${API_URL}/Auth/logout`,
  me: `${API_URL}/Auth/me`,
  setHistory: `${API_URL}/Sets`,
  replays: `${API_URL}/Replay`,
  replayUpload: `${API_URL}/Replay/upload`,
  analytics: `${API_URL}/Replay/analytics`,
  replayFrames: (id: string) => `${API_URL}/Replay/${id}/frames`,
  // add more as you build them out, e.g.:
  // users: `${API_URL}/users`,
  // user: (id: string) => `${API_URL}/users/${id}`,
};