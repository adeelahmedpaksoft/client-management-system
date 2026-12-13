import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Easing, Pressable, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, shadow } from '../theme';
import { Input, GradientButton, FadeIn } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';

const ND = Platform.OS !== 'web';
const FLOATERS = ['🛂', '✈️', '🌍', '📁', '🗓️', '💼', '🎓', '🔔', '🪪', '⭐'];

function Floater({ emoji, i, w, h }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 2600 + i * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 2600 + i * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ])
    ).start();
  }, [v, i]);
  const left = ((i * 97) % 90) + '%';
  const top = ((i * 61) % 85) + '%';
  return (
    <Animated.Text
      style={{
        position: 'absolute', left, top, fontSize: 26 + (i % 3) * 8, opacity: 0.35,
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '8deg'] }) },
        ],
      }}
    >
      {emoji}
    </Animated.Text>
  );
}

function AuthLayout({ emoji, title, subtitle, children }) {
  const { width, height } = useWindowDimensions();
  const logo = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(logo, { toValue: 1, friction: 4, useNativeDriver: ND }).start();
  }, [logo]);
  return (
    <LinearGradient colors={['#F5F0FF', '#FFFFFF', '#FDF2F8']} style={{ flex: 1 }}>
      {FLOATERS.map((e, i) => (
        <Floater key={i} emoji={e} i={i} w={width} h={height} />
      ))}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
          <Animated.View style={{ alignItems: 'center', transform: [{ scale: logo }] }}>
            <LinearGradient colors={gradients.primary} style={[styles.logo, shadow]}>
              <Text style={{ fontSize: 40 }}>{emoji}</Text>
            </LinearGradient>
          </Animated.View>
          <FadeIn delay={120}>
            <Text style={styles.app}>Client Management System</Text>
          </FadeIn>
          <FadeIn delay={220} style={[styles.card, shadow]}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {children}
          </FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const toast = useToast();
  const [identifier, setId] = useState('');
  const [password, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!identifier || !password) return toast('Enter your email/phone and password', 'error');
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      toast('Welcome! 🎉', 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout emoji="🗂️" title="Welcome back 👋" subtitle="Log in to your admin account">
      <Input emoji="📧" label="Email or Mobile Number" value={identifier} onChangeText={setId} placeholder="admin@email.com / 03001234567" autoCapitalize="none" keyboardType="email-address" />
      <Input
        emoji="🔒"
        label="Password"
        value={password}
        onChangeText={setPw}
        placeholder="••••••••"
        secureTextEntry={!show}
        onSubmitEditing={submit}
        right={<Pressable onPress={() => setShow(!show)}><Text style={{ fontSize: 18 }}>{show ? '🙈' : '👁️'}</Text></Pressable>}
      />
      <Pressable onPress={() => navigation.navigate('Forgot')} style={{ alignSelf: 'flex-end', marginBottom: 18 }}>
        <Text style={styles.link}>Forgot password? 🤔</Text>
      </Pressable>
      <GradientButton title="Login" emoji="🚀" onPress={submit} loading={loading} />
      <View style={styles.row}>
        <Text style={styles.muted}>New admin? </Text>
        <Pressable onPress={() => navigation.navigate('Register')}>
          <Text style={styles.link}>Register ✨</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });

  const submit = async () => {
    if (!f.name || !f.email || !f.phone || !f.password) return toast('Please fill in all fields', 'error');
    if (f.password !== f.confirm) return toast('Passwords do not match', 'error');
    setLoading(true);
    try {
      await register({ name: f.name, email: f.email.trim(), phone: f.phone, password: f.password });
      toast('Account created! 🎉', 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout emoji="🧑‍💼" title="New Admin Account" subtitle="Each admin's data is completely separate and private 🔐">
      <Input emoji="👤" label="Full Name" value={f.name} onChangeText={set('name')} placeholder="Muhammad Ali" />
      <Input emoji="📧" label="Email" value={f.email} onChangeText={set('email')} placeholder="admin@email.com" autoCapitalize="none" keyboardType="email-address" />
      <Input emoji="📱" label="Mobile Number" value={f.phone} onChangeText={set('phone')} placeholder="+923001234567" keyboardType="phone-pad" />
      <Input emoji="🔒" label="Password" value={f.password} onChangeText={set('password')} placeholder="At least 6 characters" secureTextEntry />
      <Input emoji="✅" label="Confirm Password" value={f.confirm} onChangeText={set('confirm')} placeholder="Type it again" secureTextEntry onSubmitEditing={submit} />
      <GradientButton title="Register" emoji="✨" onPress={submit} loading={loading} colors={gradients.sunset} />
      <View style={styles.row}>
        <Text style={styles.muted}>Already have an account? </Text>
        <Pressable onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>Login 🚀</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

export function ForgotScreen({ navigation }) {
  const { saveSession } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [identifier, setId] = useState('');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const send = async () => {
    if (!identifier) return toast('Enter your email or mobile number', 'error');
    setLoading(true);
    try {
      const r = await api.post('/auth/forgot', { identifier: identifier.trim() });
      if (r.devOtp) setDevOtp(r.devOtp);
      toast(identifier.includes('@') ? 'OTP sent to your email 📧' : 'OTP sent to your mobile 📱', 'success');
      setStep(2);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    if (otp.length < 6 || pw.length < 6) return toast('Enter the 6-digit OTP and a new password (6+ characters)', 'error');
    setLoading(true);
    try {
      const r = await api.post('/auth/reset', { identifier: identifier.trim(), otp, newPassword: pw });
      toast(r.message, 'success');
      await saveSession(r);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout emoji="🔑" title="Password Reset" subtitle={step === 1 ? 'Enter your email or mobile number and we\'ll send you an OTP' : 'Enter the OTP and your new password'}>
      {step === 1 ? (
        <>
          <Input emoji="📨" label="Email or Mobile Number" value={identifier} onChangeText={setId} placeholder="admin@email.com / +923001234567" autoCapitalize="none" onSubmitEditing={send} />
          <GradientButton title="Send OTP" emoji="📤" onPress={send} loading={loading} colors={gradients.ocean} />
        </>
      ) : (
        <>
          {devOtp ? (
            <View style={styles.dev}>
              <Text style={{ color: '#92400E', fontWeight: '700' }}>🧪 Test mode OTP: {devOtp}</Text>
            </View>
          ) : null}
          <Input emoji="🔢" label="6-digit OTP" value={otp} onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))} placeholder="123456" keyboardType="number-pad" />
          <Input emoji="🔒" label="New Password" value={pw} onChangeText={setPw} placeholder="At least 6 characters" secureTextEntry onSubmitEditing={reset} />
          <GradientButton title="Change Password" emoji="✅" onPress={reset} loading={loading} colors={gradients.mint} />
          <Pressable onPress={send} style={{ alignSelf: 'center', marginTop: 14 }}>
            <Text style={styles.link}>Resend OTP 🔁</Text>
          </Pressable>
        </>
      )}
      <View style={styles.row}>
        <Pressable onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>⬅️ Back to login</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, paddingVertical: 50 },
  logo: { width: 84, height: 84, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  app: { fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 14, marginBottom: 18, textAlign: 'center' },
  card: { width: '100%', maxWidth: 440, backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 24, fontWeight: '900', color: colors.text },
  subtitle: { color: colors.sub, marginTop: 4, marginBottom: 20 },
  link: { color: colors.purple, fontWeight: '800' },
  muted: { color: colors.sub },
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
  dev: { backgroundColor: '#FEF3C7', padding: 10, borderRadius: 12, marginBottom: 14 },
});
