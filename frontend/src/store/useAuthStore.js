import { create } from 'zustand';

const API_URL = 'http://localhost:5000/api/auth';

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('user')) || null,
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email, role: data.role }));
      localStorage.setItem('token', data.token);

      set({
        user: { name: data.name, email: data.email, role: data.role },
        token: data.token,
        loading: false,
      });
      return true;
    } catch (err) {
      set({ error: err.message, loading: false });
      return false;
    }
  },

  register: async (name, email, password, role) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email, role: data.role }));
      localStorage.setItem('token', data.token);

      set({
        user: { name: data.name, email: data.email, role: data.role },
        token: data.token,
        loading: false,
      });
      return true;
    } catch (err) {
      set({ error: err.message, loading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    set({ user: null, token: null, error: null });
  },

  checkAuth: async () => {
    const token = get().token;
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        get().logout();
      } else {
        const data = await response.json();
        const updatedUser = { name: data.name, email: data.email, role: data.role };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        set({ user: updatedUser });
      }
    } catch (err) {
      console.error('Check auth error:', err);
    }
  },
}));
