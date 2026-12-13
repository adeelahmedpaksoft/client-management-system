import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, TextInput, View, StyleSheet, ActivityIndicator, Image, Platform, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadow, softShadow } from '../theme';
import { fileUrl } from '../api';
import { initials } from '../utils';

const ND = Platform.OS !== 'web';

/** Fades in while sliding up (delay for staggering) */
export function FadeIn({ children, delay = 0, style, from = 18 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 450, delay, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Small "bounce" on press */
export function Bouncy({ children, onPress, style, disabled, hoverLift = true }) {
  const s = useRef(new Animated.Value(1)).current;
  const [hover, setHover] = useState(false);
  const to = (val) => Animated.spring(s, { toValue: val, useNativeDriver: ND, friction: 5, tension: 180 }).start();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => to(0.95)}
      onPressOut={() => to(1)}
      onHoverIn={() => { setHover(true); hoverLift && to(1.03); }}
      onHoverOut={() => { setHover(false); to(1); }}
      style={Platform.OS === 'web' ? { cursor: disabled ? 'default' : 'pointer' } : undefined}
    >
      <Animated.View style={[style, { transform: [{ scale: s }] }, hover && hoverLift && shadow]}>{children}</Animated.View>
    </Pressable>
  );
}

export function GradientButton({ title, emoji, onPress, loading, colors: g = gradients.primary, style, small, disabled }) {
  return (
    <Bouncy onPress={onPress} disabled={loading || disabled} style={[{ borderRadius: radius.md, opacity: disabled ? 0.5 : 1 }, style]}>
      <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.btn, small && styles.btnSmall]}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={[styles.btnText, small && { fontSize: 13 }]}>
            {emoji ? `${emoji}  ` : ''}
            {title}
          </Text>
        )}
      </LinearGradient>
    </Bouncy>
  );
}

export function OutlineButton({ title, emoji, onPress, color = colors.purple, style, small }) {
  return (
    <Bouncy onPress={onPress} style={[styles.outline, small && styles.btnSmall, { borderColor: color + '55' }, style]}>
      <Text style={[styles.outlineText, { color }, small && { fontSize: 13 }]}>
        {emoji ? `${emoji}  ` : ''}
        {title}
      </Text>
    </Bouncy>
  );
}

export function Input({ label, emoji, style, inputStyle, right, multiline, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrap, focus && styles.inputFocus, multiline && { alignItems: 'flex-start' }]}>
        {emoji ? <Text style={styles.inputEmoji}>{emoji}</Text> : null}
        <TextInput
          placeholderTextColor={colors.muted}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          multiline={multiline}
          style={[styles.input, multiline && { minHeight: 70, textAlignVertical: 'top', paddingTop: 12 }, Platform.OS === 'web' && { outlineStyle: 'none' }, inputStyle]}
          {...props}
        />
        {right}
      </View>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, softShadow, style]}>{children}</View>;
}

export function SectionTitle({ emoji, title, right, style }) {
  return (
    <View style={[styles.sectionRow, style]}>
      <Text style={styles.sectionTitle}>
        {emoji ? `${emoji}  ` : ''}
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Chip({ label, emoji, active, onPress, color = colors.purple, onRemove }) {
  return (
    <Bouncy onPress={onPress} hoverLift={false} style={[styles.chip, active ? { backgroundColor: color, borderColor: color } : { borderColor: colors.border }]}>
      <Text style={[styles.chipText, active && { color: '#fff' }]}>
        {emoji ? `${emoji} ` : ''}
        {label}
        {onRemove ? '  ✕' : ''}
      </Text>
    </Bouncy>
  );
}

/** Client photo (GridFS) or colourful initials */
export function Avatar({ fileId, name, size = 56, ring = true, uri }) {
  const src = uri || fileUrl(fileId);
  const [err, setErr] = useState(false);
  const palette = [gradients.primary, gradients.ocean, gradients.sunset, gradients.mint, gradients.gold];
  const g = palette[(name || '').length % palette.length];
  const inner = size - (ring ? 6 : 0);
  const body =
    src && !err ? (
      <Image source={{ uri: src }} onError={() => setErr(true)} style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: colors.lavender }} />
    ) : (
      <LinearGradient colors={g} style={{ width: inner, height: inner, borderRadius: inner / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: inner * 0.36 }}>{initials(name)}</Text>
      </LinearGradient>
    );
  if (!ring) return body;
  return (
    <LinearGradient colors={gradients.primary} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ backgroundColor: '#fff', borderRadius: size / 2, padding: 1.5 }}>{body}</View>
    </LinearGradient>
  );
}

export function Loader({ text = 'Loading...' }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: ND })).start();
  }, [spin]);
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <Animated.Text style={{ fontSize: 40, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        🌀
      </Animated.Text>
      <Text style={{ color: colors.sub, marginTop: 10 }}>{text}</Text>
    </View>
  );
}

export function EmptyState({ emoji = '🗂️', title, subtitle, action }) {
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(b, { toValue: 1, duration: 900, useNativeDriver: ND }),
        Animated.timing(b, { toValue: 0, duration: 900, useNativeDriver: ND }),
      ])
    ).start();
  }, [b]);
  return (
    <View style={{ alignItems: 'center', padding: 36 }}>
      <Animated.Text style={{ fontSize: 56, transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }] }}>{emoji}</Animated.Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 10 }}>{title}</Text>
      {subtitle ? <Text style={{ color: colors.sub, marginTop: 6, textAlign: 'center' }}>{subtitle}</Text> : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  );
}

/** Pulsing wrapper (for the notifications badge) */
export function Pulse({ children, active }) {
  const p = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1.25, duration: 600, useNativeDriver: ND }),
        Animated.timing(p, { toValue: 1, duration: 600, useNativeDriver: ND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, p]);
  return <Animated.View style={{ transform: [{ scale: p }] }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  btn: { paddingVertical: 15, paddingHorizontal: 22, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 14 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 0.3 },
  outline: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', backgroundColor: '#fff' },
  outlineText: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6, marginLeft: 2 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12 },
  inputFocus: { borderColor: colors.violet, backgroundColor: '#FDFCFF' },
  inputEmoji: { fontSize: 18, marginRight: 8 },
  input: { flex: 1, paddingVertical: 13, fontSize: 15, color: colors.text },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: colors.border },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#fff', marginRight: 8, marginBottom: 8 },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.text },
});
