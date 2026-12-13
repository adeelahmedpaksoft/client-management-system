import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Platform, useWindowDimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import AppShell from '../components/AppShell';
import ClientSection from '../components/ClientSection';
import { Avatar, Bouncy, FadeIn, GradientButton, SectionTitle, Card } from '../components/ui';
import { colors, gradients, radius, flagOf, visaEmoji } from '../theme';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { countdownLabel, fmtDate, greeting } from '../utils';

function CountUp({ value, style }) {
  const v = useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = v.addListener(({ value: x }) => setN(Math.round(x)));
    Animated.timing(v, { toValue: value || 0, duration: 900, useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [value, v]);
  return <Text style={style}>{n}</Text>;
}

function StatCard({ emoji, label, value, g, delay, width }) {
  return (
    <FadeIn delay={delay} style={{ width }}>
      <Bouncy hoverLift>
        <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.stat}>
          <View style={styles.statEmojiBox}>
            <Text style={{ fontSize: 24 }}>{emoji}</Text>
          </View>
          <CountUp value={value} style={styles.statValue} />
          <Text style={styles.statLabel}>{label}</Text>
          <Text style={styles.statBg}>{emoji}</Text>
        </LinearGradient>
      </Bouncy>
    </FadeIn>
  );
}

export default function DashboardScreen({ navigation }) {
  const { admin } = useAuth();
  const { width } = useWindowDimensions();
  const [stats, setStats] = useState(null);

  useFocusEffect(
    useCallback(() => {
      api.get('/clients/stats').then(setStats).catch(() => {});
    }, [])
  );

  const usable = Math.min(width >= 960 ? width - 260 : width, 1200) - 36;
  const cols = usable > 760 ? 4 : 2;
  const statW = Math.floor((usable - (cols - 1) * 14) / cols) - 1;

  return (
    <AppShell title="Dashboard" subtitle={`${greeting()}, ${admin?.name?.split(' ')[0] || ''}`}>
      {/* HERO */}
      <FadeIn>
        <LinearGradient colors={['#7C3AED', '#A855F7', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroHi}>Welcome, {admin?.name?.split(' ')[0]} 👋</Text>
            <Text style={styles.heroSub}>Here's an overview of your clients and appointments ✨</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
              <GradientButton title="New Client" emoji="➕" small colors={['#FFFFFF33', '#FFFFFF22']} onPress={() => navigation.navigate('ClientForm', { id: undefined })} />
              <GradientButton title="Reminders" emoji="🔔" small colors={['#FFFFFF33', '#FFFFFF22']} onPress={() => navigation.navigate('Notifications')} />
            </View>
          </View>
          {width > 600 && <Text style={{ fontSize: 80 }}>🌍</Text>}
        </LinearGradient>
      </FadeIn>

      {/* STATS */}
      <View style={styles.stats}>
        <StatCard emoji="👥" label="Total Clients" value={stats?.totalClients} g={gradients.primary} delay={80} width={statW} />
        <StatCard emoji="📅" label="Appointments this week" value={stats?.upcomingThisWeek} g={gradients.sunset} delay={160} width={statW} />
        <StatCard emoji="✨" label="New this month" value={stats?.addedThisMonth} g={gradients.ocean} delay={240} width={statW} />
        <StatCard emoji="🌍" label="Countries" value={stats?.topCountries?.length} g={gradients.mint} delay={320} width={statW} />
      </View>

      {/* UPCOMING */}
      {stats?.upcoming?.length ? (
        <FadeIn delay={350} style={{ marginBottom: 24 }}>
          <SectionTitle emoji="⏰" title="Upcoming Appointments" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>
            {stats.upcoming.map((a) => {
              const cd = countdownLabel(a.date);
              return (
                <Bouncy key={a.appointmentId} onPress={() => navigation.navigate('ClientDetail', { id: a._id })} style={styles.appt}>
                  <View style={[styles.apptBadge, { backgroundColor: cd.color }]}>
                    <Text style={styles.apptBadgeText}>{cd.emoji} {cd.text}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                    <Avatar fileId={a.photo} name={a.fullName} size={44} />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.apptName} numberOfLines={1}>{a.fullName}</Text>
                      <Text style={styles.apptMeta}>{fmtDate(a.date)}</Text>
                    </View>
                  </View>
                  <Text style={styles.apptVisa}>{visaEmoji(a.visaCategory)} {a.visaCategory}</Text>
                  <Text style={styles.apptCountries} numberOfLines={1}>{(a.countries || []).map((c) => `${flagOf(c)} ${c}`).join('  ')}</Text>
                </Bouncy>
              );
            })}
          </ScrollView>
        </FadeIn>
      ) : null}

      {stats?.topCountries?.length ? (
        <FadeIn delay={400} style={{ marginBottom: 24 }}>
          <Card>
            <SectionTitle emoji="📊" title="Top Countries" />
            {stats.topCountries.map((c, i) => {
              const max = stats.topCountries[0].count || 1;
              const bar = [gradients.primary, gradients.ocean, gradients.sunset, gradients.mint, gradients.gold][i % 5];
              return (
                <View key={c.country} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={{ width: 150, fontWeight: '700', color: colors.text }} numberOfLines={1}>{flagOf(c.country)} {c.country}</Text>
                  <View style={{ flex: 1, height: 12, backgroundColor: colors.lavender, borderRadius: 6, overflow: 'hidden' }}>
                    <LinearGradient colors={bar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${(c.count / max) * 100}%`, height: '100%' }} />
                  </View>
                  <Text style={{ width: 34, textAlign: 'right', fontWeight: '800', color: colors.sub }}>{c.count}</Text>
                </View>
              );
            })}
          </Card>
        </FadeIn>
      ) : null}

      {/* CLIENT SECTION + FAST SEARCH */}
      <ClientSection title="Clients" limit={40} />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 22, flexDirection: 'row', alignItems: 'center', marginBottom: 18, overflow: 'hidden' },
  heroHi: { color: '#fff', fontSize: 22, fontWeight: '900' },
  heroSub: { color: '#F5F3FF', marginTop: 6, fontSize: 14 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 24 },
  stat: { borderRadius: radius.lg, padding: 16, minHeight: 130, overflow: 'hidden' },
  statEmojiBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  statValue: { color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 10 },
  statLabel: { color: 'rgba(255,255,255,0.92)', fontWeight: '700', fontSize: 13 },
  statBg: { position: 'absolute', right: -10, bottom: -14, fontSize: 80, opacity: 0.15 },
  appt: { width: 240, backgroundColor: '#fff', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  apptBadge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  apptBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  apptName: { fontWeight: '800', color: colors.text },
  apptMeta: { color: colors.sub, fontSize: 12 },
  apptVisa: { marginTop: 10, fontWeight: '700', color: colors.purple },
  apptCountries: { marginTop: 4, color: colors.sub, fontSize: 12 },
});
