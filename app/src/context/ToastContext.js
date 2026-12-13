import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import { Animated, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients, shadow } from '../theme';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const y = useRef(new Animated.Value(-140)).current;
  const timer = useRef();

  const hide = useCallback(() => {
    Animated.timing(y, { toValue: -140, duration: 250, useNativeDriver: Platform.OS !== 'web' }).start(() => setToast(null));
  }, [y]);

  const show = useCallback(
    (message, type = 'success', title) => {
      clearTimeout(timer.current);
      setToast({ message, type, title });
      y.setValue(-140);
      Animated.spring(y, { toValue: 0, useNativeDriver: Platform.OS !== 'web', friction: 7 }).start();
      timer.current = setTimeout(hide, type === 'error' ? 4500 : 3000);
    },
    [y, hide]
  );

  const g = toast?.type === 'error' ? gradients.danger : toast?.type === 'info' ? gradients.ocean : toast?.type === 'warn' ? gradients.gold : gradients.mint;
  const icon = toast?.type === 'error' ? '❌' : toast?.type === 'info' ? '🔔' : toast?.type === 'warn' ? '⚠️' : '✅';

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View style={[styles.wrap, { transform: [{ translateY: y }] }]} pointerEvents="box-none">
          <Pressable onPress={hide}>
            <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.toast, shadow]}>
              <Text style={styles.icon}>{icon}</Text>
              <Text style={styles.text}>
                {toast.title ? <Text style={{ fontWeight: '800' }}>{toast.title}{'\n'}</Text> : null}
                {toast.message}
              </Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 18, left: 0, right: 0, alignItems: 'center', zIndex: 9999 },
  toast: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderRadius: 18, maxWidth: 480, marginHorizontal: 16, marginTop: Platform.OS === 'web' ? 0 : 30 },
  icon: { fontSize: 22, marginRight: 10 },
  text: { color: '#fff', fontSize: 15, fontWeight: '600', flexShrink: 1 },
});
