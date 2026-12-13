import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppShell from '../components/AppShell';
import { Avatar, Bouncy, Card, Chip, EmptyState, FadeIn, GradientButton, SectionTitle } from '../components/ui';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { colors, gradients } from '../theme';

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  return `${Math.floor(s / 86400)} days ago`;
};

const DAY_OPTIONS = [0, 1, 2, 3, 5, 7, 14, 30];

export default function NotificationsScreen({ navigation }) {
  const { items, unread, refresh, markAllRead, markRead, remove } = useNotifications();
  const { admin, setAdmin } = useAuth();
  const toast = useToast();
  const [days, setDays] = useState(admin?.reminderDays || [7, 3, 1, 0]);
  const [saving, setSaving] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const toggleDay = (d) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d].sort((a, b) => b - a)));
  const saveDays = async () => {
    setSaving(true);
    try {
      const r = await api.put('/auth/settings', { reminderDays: days });
      setAdmin(r.admin);
      toast('Reminder settings saved ⚙️', 'success');
      refresh();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Notifications 🔔"
      subtitle={unread ? `${unread} new reminders` : 'All caught up ✅'}
      headerRight={unread ? <GradientButton title="Mark all read" emoji="✔️" small colors={gradients.mint} onPress={markAllRead} /> : null}
    >
      <FadeIn>
        <Card style={{ marginBottom: 18 }}>
          <SectionTitle emoji="⚙️" title="Auto Reminder Settings" />
          <Text style={{ color: colors.sub, marginBottom: 10 }}>How many days before an appointment should you be notified? (0 = same day)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {DAY_OPTIONS.map((d) => (
              <Chip key={d} label={d === 0 ? 'Same day' : `${d} day${d > 1 ? 's' : ''} before`} emoji={d === 0 ? '🚨' : '⏰'} active={days.includes(d)} onPress={() => toggleDay(d)} />
            ))}
          </View>
          <GradientButton title="Save" emoji="💾" small onPress={saveDays} loading={saving} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
        </Card>
      </FadeIn>

      {items.length === 0 ? (
        <EmptyState emoji="🔕" title="No notifications" subtitle="When a client's appointment is coming up, an automatic reminder will appear here" />
      ) : (
        items.map((n, i) => (
          <FadeIn key={n._id} delay={Math.min(i, 10) * 40}>
            <Bouncy
              hoverLift={false}
              onPress={() => {
                if (!n.read) markRead(n._id);
                if (n.client?._id) navigation.navigate('ClientDetail', { id: n.client._id });
              }}
              style={[styles.item, !n.read && styles.unread]}
            >
              {!n.read && <View style={styles.dot} />}
              <Avatar fileId={n.client?.photo} name={n.client?.fullName || '🔔'} size={48} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.title}>{n.title}</Text>
                <Text style={styles.body}>{n.body}</Text>
                <Text style={styles.time}>🕒 {timeAgo(n.createdAt)}</Text>
              </View>
              <Pressable onPress={() => remove(n._id)} style={styles.del}>
                <Text>🗑️</Text>
              </Pressable>
            </Bouncy>
          </FadeIn>
        ))
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  unread: { backgroundColor: '#FBF7FF', borderColor: '#DDD6FE' },
  dot: { position: 'absolute', top: 10, left: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.pink, zIndex: 2 },
  title: { fontWeight: '900', color: colors.text, fontSize: 15 },
  body: { color: colors.text, marginTop: 3 },
  time: { color: colors.muted, fontSize: 12, marginTop: 5 },
  del: { padding: 8, borderRadius: 10, backgroundColor: '#FEF2F2', marginLeft: 8 },
});
