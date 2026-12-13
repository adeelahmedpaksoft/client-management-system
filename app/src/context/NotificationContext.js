import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { api } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);
const POLL_MS = 60 * 1000; // check every minute

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

async function registerNative() {
  if (Platform.OS === 'web') return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('appointments', {
        name: 'Appointments',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7C3AED',
      });
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted' || !Device.isDevice) return null;
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) return null; // a push token is available once the EAS project is set up
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch (e) {
    console.log('Push setup skipped:', e?.message);
    return null;
  }
}

async function showLocal(title, body) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
      new window.Notification(title, { body });
    }
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: Platform.OS === 'android' ? { channelId: 'appointments' } : null,
    });
  } catch {}
}

export function NotificationProvider({ children }) {
  const { token } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const seen = useRef(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const r = await api.get('/notifications');
      setItems(r.items);
      setUnread(r.unread);
      const ids = new Set(r.items.map((n) => n._id));
      if (seen.current) {
        const fresh = r.items.filter((n) => !n.read && !seen.current.has(n._id));
        fresh.slice(0, 3).forEach((n) => showLocal(n.title, n.body));
        if (fresh.length) toast(fresh[0].body, 'info', fresh[0].title);
      } else {
        // first load: summary of unread reminders
        const un = r.items.filter((n) => !n.read);
        if (un.length) toast(`You have ${un.length} unread appointment reminder(s)`, 'info', '🔔 Notifications');
      }
      seen.current = ids;
    } catch {}
  }, [token, toast]);

  useEffect(() => {
    if (!token) {
      seen.current = null;
      setItems([]);
      setUnread(0);
      return;
    }
    refresh();
    const t = setInterval(refresh, POLL_MS);
    registerNative().then((pushToken) => pushToken && api.post('/auth/push-token', { token: pushToken }).catch(() => {}));
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'default') {
      window.Notification.requestPermission().catch(() => {});
    }
    return () => clearInterval(t);
  }, [token, refresh]);

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    setItems((xs) => xs.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };
  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read`);
    setItems((xs) => xs.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
  };
  const remove = async (id) => {
    await api.del(`/notifications/${id}`);
    setItems((xs) => xs.filter((n) => n._id !== id));
    refresh();
  };

  return (
    <NotificationContext.Provider value={{ items, unread, refresh, markAllRead, markRead, remove }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
