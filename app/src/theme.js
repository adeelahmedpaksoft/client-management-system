import { Platform } from 'react-native';

export const colors = {
  bg: '#F8F7FF',
  white: '#FFFFFF',
  text: '#1F1B2E',
  sub: '#6B7280',
  muted: '#9CA3AF',
  border: '#ECE9F7',
  purple: '#7C3AED',
  violet: '#8B5CF6',
  pink: '#EC4899',
  orange: '#F97316',
  amber: '#F59E0B',
  green: '#10B981',
  teal: '#14B8A6',
  blue: '#3B82F6',
  sky: '#0EA5E9',
  red: '#EF4444',
  whatsapp: '#25D366',
  lavender: '#F3EEFF',
};

export const gradients = {
  primary: ['#7C3AED', '#EC4899'],
  sunset: ['#F97316', '#EC4899'],
  ocean: ['#0EA5E9', '#6366F1'],
  mint: ['#10B981', '#14B8A6'],
  gold: ['#F59E0B', '#F97316'],
  whatsapp: ['#25D366', '#128C7E'],
  danger: ['#F43F5E', '#EF4444'],
  soft: ['#FFFFFF', '#F5F0FF'],
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28 };

export const shadow = Platform.select({
  web: { boxShadow: '0 8px 24px rgba(124,58,237,0.10)' },
  default: {
    shadowColor: '#7C3AED',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});

export const softShadow = Platform.select({
  web: { boxShadow: '0 2px 10px rgba(31,27,46,0.06)' },
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});

export const VISA_CATEGORIES = [
  { label: 'Tourist', emoji: '✈️' },
  { label: 'Work', emoji: '💼' },
  { label: 'Study', emoji: '🎓' },
  { label: 'Business', emoji: '🏢' },
  { label: 'Family', emoji: '👨‍👩‍👧' },
  { label: 'Immigration', emoji: '🏠' },
  { label: 'Umrah / Hajj', emoji: '🕋' },
  { label: 'Medical', emoji: '🏥' },
  { label: 'Transit', emoji: '🔁' },
  { label: 'Other', emoji: '📝' },
];

export const COUNTRIES = [
  ['United Kingdom', '🇬🇧'], ['USA', '🇺🇸'], ['Canada', '🇨🇦'], ['Australia', '🇦🇺'],
  ['Germany', '🇩🇪'], ['France', '🇫🇷'], ['Italy', '🇮🇹'], ['Spain', '🇪🇸'],
  ['Saudi Arabia', '🇸🇦'], ['UAE', '🇦🇪'], ['Qatar', '🇶🇦'], ['Turkey', '🇹🇷'],
  ['Malaysia', '🇲🇾'], ['China', '🇨🇳'], ['Japan', '🇯🇵'], ['New Zealand', '🇳🇿'],
  ['Schengen', '🇪🇺'], ['Oman', '🇴🇲'], ['Azerbaijan', '🇦🇿'], ['Thailand', '🇹🇭'],
];

export const flagOf = (country) => COUNTRIES.find(([c]) => c.toLowerCase() === String(country).toLowerCase())?.[1] || '🌍';
export const visaEmoji = (v) => VISA_CATEGORIES.find((x) => x.label === v)?.emoji || '🛂';
