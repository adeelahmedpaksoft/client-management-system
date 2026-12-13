import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, useWindowDimensions, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../api';
import { colors, gradients, radius, shadow, flagOf, visaEmoji } from '../theme';
import { Avatar, Bouncy, FadeIn, EmptyState, GradientButton, Loader, SectionTitle } from './ui';
import { countdownLabel, fmtDate } from '../utils';

/** Fast search bar + client cards (photo + name). Tapping a card opens full details */
export default function ClientSection({ title = 'Clients', limit = 60, sidebarWidth = 0 }) {
  const nav = useNavigation();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState(false);
  const reqId = useRef(0);

  const load = useCallback(
    async (query) => {
      const id = ++reqId.current;
      try {
        const r = await api.get(`/clients?limit=${limit}&q=${encodeURIComponent(query || '')}`);
        if (id === reqId.current) {
          setItems(r.items);
          setTotal(r.total);
        }
      } catch {
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [limit]
  );

  // Refresh when coming back to the screen
  useFocusEffect(
    useCallback(() => {
      load(q);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load])
  );

  // Debounced server search (250ms)
  useEffect(() => {
    const t = setTimeout(() => load(q), 250);
    return () => clearTimeout(t);
  }, [q, load]);

  // Instant local filter (results show before the server responds)
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    const plain = s.replace(/[^0-9a-z]/g, '');
    return items.filter(
      (c) =>
        c.fullName?.toLowerCase().includes(s) ||
        c.passportNumber?.toLowerCase().includes(s) ||
        c.phone?.includes(s) ||
        (plain && (c.idCardNumber || '').toLowerCase().replace(/[^0-9a-z]/g, '').includes(plain))
    );
  }, [items, q]);

  const usable = Math.min(width >= 960 ? width - 260 : width, 1200) - 36;
  const cols = usable > 1000 ? 5 : usable > 760 ? 4 : usable > 520 ? 3 : 2;
  const cardW = Math.floor((usable - (cols - 1) * 14) / cols) - 1;

  return (
    <View>
      {/* SEARCH */}
      <View style={[styles.search, focus && styles.searchFocus, focus && shadow]}>
        <Text style={{ fontSize: 20, marginRight: 10 }}>🔍</Text>
        <TextInput
          value={q}
          onChangeText={setQ}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholder="Search by name, ID card or passport number..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' }]}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {q ? (
          <Pressable onPress={() => setQ('')} style={styles.clear}>
            <Text style={{ fontSize: 14 }}>✖️</Text>
          </Pressable>
        ) : null}
      </View>

      <SectionTitle
        emoji="👥"
        title={`${title}`}
        right={
          <LinearGradient colors={gradients.primary} style={styles.count}>
            <Text style={styles.countText}>{q ? `${shown.length} found` : `${total} total`}</Text>
          </LinearGradient>
        }
      />

      {loading ? (
        <Loader />
      ) : shown.length === 0 ? (
        q ? (
          <EmptyState emoji="🕵️" title="No clients found" subtitle={`Nothing matches "${q}"`} />
        ) : (
          <EmptyState
            emoji="🧳"
            title="No clients yet"
            subtitle="Add your first client"
            action={<GradientButton title="Add Client" emoji="➕" onPress={() => nav.navigate('ClientForm', { id: undefined })} />}
          />
        )
      ) : (
        <View style={styles.grid}>
          {shown.map((c, i) => {
            const cd = c.nextAppointment ? countdownLabel(c.nextAppointment.date) : null;
            return (
              <FadeIn key={c._id} delay={Math.min(i, 12) * 45} style={{ width: cardW }}>
                <Bouncy onPress={() => nav.navigate('ClientDetail', { id: c._id })} style={styles.card}>
                  <LinearGradient colors={['#F5F0FF', '#FFF']} style={styles.cardTop} />
                  <View style={{ alignItems: 'center', marginTop: -6 }}>
                    <Avatar fileId={c.photo} name={c.fullName} size={cardW > 170 ? 84 : 70} />
                  </View>
                  <Text style={styles.name} numberOfLines={2}>{c.fullName}</Text>
                  <Text style={styles.meta} numberOfLines={1}>🛂 {c.passportNumber || '—'}</Text>
                  {cd ? (
                    <View style={[styles.appt, { backgroundColor: cd.color + '18' }]}>
                      <Text style={[styles.apptText, { color: cd.color }]} numberOfLines={1}>
                        {cd.emoji} {cd.text} {visaEmoji(c.nextAppointment.visaCategory)} {c.nextAppointment.countries?.slice(0, 2).map(flagOf).join('')}
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.meta, { marginTop: 6 }]}>📅 {fmtDate(c.createdAt)}</Text>
                  )}
                </Bouncy>
              </FadeIn>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, borderWidth: 2, borderColor: colors.border, marginBottom: 20 },
  searchFocus: { borderColor: colors.violet },
  searchInput: { flex: 1, paddingVertical: 15, fontSize: 15, color: colors.text },
  clear: { padding: 6, borderRadius: 10, backgroundColor: colors.lavender },
  count: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  countText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 12, paddingTop: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', alignItems: 'stretch' },
  cardTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 56 },
  name: { textAlign: 'center', fontWeight: '800', fontSize: 15, color: colors.text, marginTop: 10, minHeight: 20 },
  meta: { textAlign: 'center', fontSize: 12, color: colors.sub, marginTop: 4 },
  appt: { marginTop: 8, borderRadius: 10, paddingVertical: 5, paddingHorizontal: 6 },
  apptText: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
});
