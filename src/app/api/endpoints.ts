import { API_URL } from '../config';

export const endpoints = {
  login: `${API_URL}/Auth/login`,
  register: `${API_URL}/Auth/register`,
  logout: `${API_URL}/Auth/logout`,
  me: `${API_URL}/Auth/me`,
  connectCode: `${API_URL}/Auth/connect-code`,
  setHistory: `${API_URL}/Sets`,
  createSet: `${API_URL}/Sets/create`,
  startggLink: `${API_URL}/Startgg/link`,
  startggSync: `${API_URL}/Startgg/sync`,
  replays: `${API_URL}/Replay`,
  adminUsers: `${API_URL}/Admin/users`,
  adminUser: (id: string) => `${API_URL}/Admin/users/${id}`,
  adminSets: `${API_URL}/Admin/sets`,
  adminSet: (id: string) => `${API_URL}/Admin/sets/${id}`,
  adminReplays: `${API_URL}/Admin/replays`,
  adminReplay: (id: string) => `${API_URL}/Admin/replays/${id}`,
  replayUpload: `${API_URL}/Replay/upload`,
  analytics: `${API_URL}/Replay/analytics`,
  replayFrames: (id: string) => `${API_URL}/Replay/${id}/frames`,
  // add more as you build them out, e.g.:
  // users: `${API_URL}/users`,
  // user: (id: string) => `${API_URL}/users/${id}`,
};