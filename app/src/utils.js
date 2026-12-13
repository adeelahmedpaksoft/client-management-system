import { Alert, Platform } from 'react-native';

export const isWeb = Platform.OS === 'web';

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const toISODate = (d) => {
  if (!d) return '';
  const x = new Date(d);
  if (isNaN(x)) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
};

export const daysUntil = (d) => {
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  const b = new Date(d);
  b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
};

export const countdownLabel = (d) => {
  const n = daysUntil(d);
  if (n < 0) return { text: `${-n} days ago`, color: '#9CA3AF', emoji: '⌛' };
  if (n === 0) return { text: 'Today!', color: '#EF4444', emoji: '🚨' };
  if (n === 1) return { text: 'Tomorrow', color: '#F97316', emoji: '⏰' };
  if (n <= 7) return { text: `${n} days left`, color: '#F59E0B', emoji: '⏳' };
  return { text: `${n} days left`, color: '#10B981', emoji: '📅' };
};

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning ☀️';
  if (h < 17) return 'Good Afternoon 🌤️';
  return 'Good Evening 🌙';
};

export function confirmAsync(title, message) {
  if (isWeb) return Promise.resolve(window.confirm(`${title}\n\n${message || ''}`));
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Yes', style: 'destructive', onPress: () => resolve(true) },
    ])
  );
}
