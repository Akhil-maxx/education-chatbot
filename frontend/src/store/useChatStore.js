import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';

const API_URL = 'http://localhost:5000/api/chat';

export const useChatStore = create((set, get) => ({
  chats: [],
  activeChatId: null,
  messages: [],
  loading: false,
  streamingMessage: '',
  error: null,

  fetchChats: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;

    try {
      const response = await fetch(API_URL, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        set({ chats: data });
      }
    } catch (err) {
      console.error('Fetch chats error:', err);
    }
  },

  setActiveChat: async (chatId) => {
    set({ activeChatId: chatId, messages: [], streamingMessage: '' });
    if (!chatId) return;

    const token = useAuthStore.getState().token;
    try {
      const response = await fetch(`${API_URL}/${chatId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        set({ messages: data });
      }
    } catch (err) {
      console.error('Fetch messages error:', err);
    }
  },

  createNewChat: async () => {
    const token = useAuthStore.getState().token;
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ title: 'New Chat' }),
      });
      const data = await response.json();
      if (response.ok) {
        set((state) => ({
          chats: [data, ...state.chats],
          activeChatId: data._id,
          messages: [],
        }));
        return data._id;
      }
    } catch (err) {
      console.error('Create chat error:', err);
    }
    return null;
  },

  deleteChat: async (chatId) => {
    const token = useAuthStore.getState().token;
    try {
      const response = await fetch(`${API_URL}/${chatId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        set((state) => {
          const filtered = state.chats.filter((c) => c._id !== chatId);
          const nextActive = state.activeChatId === chatId ? (filtered[0]?._id || null) : state.activeChatId;
          return {
            chats: filtered,
            activeChatId: nextActive,
          };
        });
        const currentActive = get().activeChatId;
        if (currentActive) {
          get().setActiveChat(currentActive);
        } else {
          set({ messages: [] });
        }
      }
    } catch (err) {
      console.error('Delete chat error:', err);
    }
  },

  sendMessage: async (text) => {
    if (!text.trim()) return;

    set({ loading: true, error: null });
    const token = useAuthStore.getState().token;
    let chatId = get().activeChatId;

    try {
      const response = await fetch(`${API_URL}/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ text, chatId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send message');
      }

      set((state) => {
        const updatedChats = [...state.chats];
        const chatExists = updatedChats.some((c) => c._id === data.chatId);
        
        if (!chatExists) {
          updatedChats.unshift({
            _id: data.chatId,
            title: text.length > 30 ? text.substring(0, 30) + '...' : text,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }

        return {
          activeChatId: data.chatId,
          chats: updatedChats,
          messages: [...state.messages, data.userMessage, data.botMessage],
          loading: false,
        };
      });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  sendMessageStream: async (text) => {
    if (!text.trim()) return;

    set({ loading: true, streamingMessage: '', error: null });
    const token = useAuthStore.getState().token;
    let chatId = get().activeChatId;

    if (!chatId) {
      chatId = await get().createNewChat();
    }

    if (!chatId) {
      set({ loading: false, error: 'Could not create chat session' });
      return;
    }

    const userMsg = { sender: 'user', text, timestamp: new Date() };
    set((state) => ({
      messages: [...state.messages, userMsg],
    }));

    try {
      const streamUrl = `${API_URL}/message/stream?text=${encodeURIComponent(text)}&chatId=${chatId}&token=${token}`;
      const eventSource = new EventSource(streamUrl);

      let accumulatedText = '';

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        accumulatedText += data.text;
        set({ streamingMessage: accumulatedText });
      };

      eventSource.onerror = (err) => {
        console.error('EventSource stream error:', err);
        eventSource.close();
        set({ loading: false });
      };

      eventSource.addEventListener('end', async () => {
        eventSource.close();

        const botMsg = { sender: 'bot', text: accumulatedText, timestamp: new Date() };
        set((state) => ({
          messages: [...state.messages, botMsg],
          streamingMessage: '',
          loading: false,
        }));

        try {
          await fetch(`${API_URL}/message/stream/save`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              chatId,
              userText: text,
              botText: accumulatedText,
            }),
          });
          get().fetchChats();
        } catch (saveError) {
          console.error('Failed to save streamed dialogue:', saveError);
        }
      });

    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },
}));
