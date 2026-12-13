import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, ScrollView, useWindowDimensions, Platform, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, gradients, softShadow } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Avatar, Pulse, Bouncy } from './ui';
import { confirmAsync } from '../utils';

const MENU = [
  { route: 'Dashboard', label: 'Dashboard', emoji: '🏠' },
  { route: 'Clients', label: 'Clients', emoji: '👥' },
  { route: 'ClientForm', label: 'Add Client', emoji: '➕' },
  { route: 'Notifications', label: 'Notifications', emoji: '🔔' },
];

function SidebarContent({ onNavigate, active }) {
  const { admin, logout } = useAuth();
  const { unread } = useNotifications();
  return (
    <LinearGradient colors={['#FFFFFF', '#F7F2FF']} style={styles.sidebar}>
      <View style={styles.brand}>
        <LinearGradient colors={gradients.primary} style={styles.logo}>
          <Text style={{ fontSize: 22 }}>🗂️</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTitle}>Client Management</Text>
          <Text style={styles.brandSub}>System ✨</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }}>
        {MENU.map((m) => {
          const on = active === m.route;
          return (
            <Bouncy key={m.route} onPress={() => onNavigate(m.route)} hoverLift={false} style={{ marginBottom: 6 }}>
              {on ? (
                <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.item}>
                  <Text style={styles.itemEmoji}>{m.emoji}</Text>
                  <Text style={[styles.itemText, { color: '#fff' }]}>{m.label}</Text>
                  {m.route === 'Notifications' && unread > 0 && <Text style={[styles.badge, { backgroundColor: '#fff', color: colors.pink }]}>{unread}</Text>}
                </LinearGradient>
              ) : (
                <View style={styles.item}>
                  <Text style={styles.itemEmoji}>{m.emoji}</Text>
                  <Text style={styles.itemText}>{m.label}</Text>
                  {m.route === 'Notifications' && unread > 0 && <Text style={styles.badge}>{unread}</Text>}
                </View>
              )}
            </Bouncy>
          );
        })}
      </ScrollView>

      <View style={styles.profile}>
        <Avatar name={admin?.name} size={42} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.profName} numberOfLines={1}>{admin?.name}</Text>
          <Text style={styles.profMail} numberOfLines={1}>{admin?.email}</Text>
        </View>
      </View>
      <Bouncy
        onPress={async () => (await confirmAsync('Logout?', 'Are you sure you want to log out?')) && logout()}
        style={styles.logout}
        hoverLift={false}
      >
        <Text style={{ color: colors.red, fontWeight: '800' }}>🚪  Logout</Text>
      </Bouncy>
    </LinearGradient>
  );
}

export default function AppShell({ title, subtitle, children, scroll = true, headerRight, back }) {
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const nav = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { unread } = useNotifications();
  const [drawer, setDrawer] = useState(false);
  const slide = useRef(new Animated.Value(-300)).current;

  useEffect(() => {
    if (drawer) Animated.spring(slide, { toValue: 0, useNativeDriver: Platform.OS !== 'web', friction: 9 }).start();
  }, [drawer, slide]);

  const closeDrawer = (cb) =>
    Animated.timing(slide, { toValue: -300, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start(() => {
      setDrawer(false);
      cb && cb();
    });

  const go = (r) => {
    const doIt = () => (r === 'ClientForm' ? nav.navigate('ClientForm', { id: undefined }) : nav.navigate(r));
    wide ? doIt() : closeDrawer(doIt);
  };

  const active = route.name === 'ClientDetail' ? 'Clients' : route.name === 'ClientForm' && route.params?.id ? 'Clients' : route.name;
  const Body = scroll ? ScrollView : View;

  return (
    <View style={[styles.root, { paddingTop: wide ? 0 : insets.top }]}>
      {wide && <SidebarContent onNavigate={go} active={active} />}

      <View style={{ flex: 1 }}>
        <View style={[styles.header, softShadow]}>
          {back ? (
            <Pressable onPress={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Dashboard'))} style={styles.iconBtn}>
              <Text style={{ fontSize: 20 }}>⬅️</Text>
            </Pressable>
          ) : !wide ? (
            <Pressable onPress={() => setDrawer(true)} style={styles.iconBtn}>
              <Text style={{ fontSize: 22 }}>☰</Text>
            </Pressable>
          ) : null}
          <View style={{ flex: 1, marginLeft: 6 }}>
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
          </View>
          {headerRight}
          <Pressable onPress={() => nav.navigate('Notifications')} style={styles.iconBtn}>
            <Pulse active={unread > 0}>
              <Text style={{ fontSize: 22 }}>🔔</Text>
            </Pulse>
            {unread > 0 && (
              <View style={styles.dot}>
                <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <Body style={{ flex: 1 }} contentContainerStyle={scroll ? [styles.content, { paddingBottom: 40 + insets.bottom }] : undefined}>
          {children}
        </Body>
      </View>

      {!wide && (
        <Modal transparent visible={drawer} animationType="fade" onRequestClose={() => closeDrawer()}>
          <Pressable style={styles.backdrop} onPress={() => closeDrawer()} />
          <Animated.View style={[styles.drawer, { paddingTop: insets.top, transform: [{ translateX: slide }] }]}>
            <SidebarContent onNavigate={go} active={active} />
          </Animated.View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  sidebar: { width: 260, padding: 16, borderRightWidth: 1, borderRightColor: colors.border, height: '100%' },
  brand: { flexDirection: 'row', alignItems: 'center', marginBottom: 26, marginTop: 6 },
  logo: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  brandTitle: { fontWeight: '900', fontSize: 15, color: colors.text },
  brandSub: { fontWeight: '700', fontSize: 12, color: colors.purple },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 14, borderRadius: 14 },
  itemEmoji: { fontSize: 18, marginRight: 12 },
  itemText: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 },
  badge: { backgroundColor: colors.pink, color: '#fff', fontWeight: '800', fontSize: 11, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  profile: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  profName: { fontWeight: '800', color: colors.text },
  profMail: { fontSize: 12, color: colors.sub },
  logout: { marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: '#FEF2F2', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#fff', zIndex: 5 },
  iconBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lavender, marginLeft: 6 },
  title: { fontSize: 20, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 12, color: colors.sub, marginTop: 2 },
  dot: { position: 'absolute', top: 2, right: 2, backgroundColor: colors.pink, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  content: { padding: 18, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(31,27,46,0.4)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 280, backgroundColor: '#fff' },
});
