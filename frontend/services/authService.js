import { apiRequest } from './api';
import { setStoredSession, clearStoredSession } from '../utils/auth';

export async function registerUser({ name, email, password, chatbotName }) {
  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, chatbotName }),
  });
  setStoredSession(data.token, data.user);
  return data;
}

export async function loginUser({ email, password }) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setStoredSession(data.token, data.user);
  return data;
}

export async function fetchCurrentUser() {
  const data = await apiRequest('/auth/me');
  setStoredSession(null, data.user);
  return data.user;
}

export async function updateUserPreferences(preferences) {
  const data = await apiRequest('/user/preferences', {
    method: 'PUT',
    body: JSON.stringify(preferences),
  });
  setStoredSession(null, data.user);
  return data;
}

export function logoutUser() {
  clearStoredSession();
}
