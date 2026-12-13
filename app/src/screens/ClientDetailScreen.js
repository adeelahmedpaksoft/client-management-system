import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Image, Modal, Pressable, useWindowDimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import AppShell from '../components/AppShell';
import AppointmentEditor from '../components/AppointmentEditor';
import { Avatar, Bouncy, Card, FadeIn, GradientButton, Loader, SectionTitle, EmptyState } from '../components/ui';
import { api, downloadFile, fileUrl, openWhatsApp, sharePdfFile } from '../api';
import { colors, gradients, radius, flagOf, visaEmoji } from '../theme';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { confirmAsync, countdownLabel, fmtDate } from '../utils';

const safeName = (s) => (s || 'client').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');

function Info({ emoji, label, value, width }) {
  return (
    <View style={[styles.info, { width }]}>
      <Text style={styles.infoLabel}>{emoji}  {label}</Text>
      <Text style={styles.infoValue} selectable>{value || '—'}</Text>
    </View>
  );
}

function ActionBtn({ emoji, label, g, onPress, busy }) {
  return (
    <Bouncy onPress={onPress} disabled={busy} style={{ flexGrow: 1, minWidth: 140 }}>
      <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.action}>
        <Text style={{ fontSize: 22 }}>{busy ? '⏳' : emoji}</Text>
        <Text style={styles.actionText}>{label}</Text>
      </LinearGradient>
    </Bouncy>
  );
}

export default function ClientDetailScreen({ route, navigation }) {
  const { id } = route.params || {};
  const toast = useToast();
  const { refresh: refreshNotifs } = useNotifications();
  const { width } = useWindowDimensions();
  const [c, setC] = useState(null);
  const [busy, setBusy] = useState('');
  const [viewer, setViewer] = useState(null);
  const [adding, setAdding] = useState(false);
  const [savingAppt, setSavingAppt] = useState(false);

  const load = useCallback(() => {
    api.get(`/clients/${id}`).then(setC).catch((e) => toast(e.message, 'error'));
  }, [id, toast]);
  useFocusEffect(load);

  if (!c) return <AppShell title="Client" back><Loader /></AppShell>;

  const usable = Math.min(width >= 960 ? width - 260 : width, 1200) - 36 - 40;
  const cols = usable > 700 ? 3 : usable > 420 ? 2 : 1;
  const infoW = Math.floor((usable - (cols - 1) * 12) / cols) - 1;

  const run = async (key, fn, okMsg) => {
    setBusy(key);
    try {
      await fn();
      okMsg && toast(okMsg, 'success');
    } catch (e) {
      toast(e.message || 'Something went wrong', 'error');
    } finally {
      setBusy('');
    }
  };

  const downloadZip = () =>
    run('zip', () => downloadFile(`/clients/${c._id}/zip`, `${safeName(c.fullName)}.zip`, 'application/zip'), 'Full folder downloaded 📦');
  const downloadPdf = () =>
    run('pdf', () => downloadFile(`/clients/${c._id}/pdf`, `${safeName(c.fullName)}.pdf`, 'application/pdf'), 'PDF downloaded 📄');

  const whatsapp = () =>
    run('wa', async () => {
      const { url } = await api.post(`/clients/${c._id}/share-link`);
      const next = (c.appointments || []).filter((a) => a.status === 'upcoming').sort((a, b) => new Date(a.date) - new Date(b.date))[0];
      const text =
        `📁 *Client Details*\n\n` +
        `👤 *Name:* ${c.fullName}\n📱 *Phone:* ${c.phone}\n` +
        (c.email ? `📧 *Email:* ${c.email}\n` : '') +
        `🛂 *Passport:* ${c.passportNumber || '-'}\n🪪 *ID Card:* ${c.idCardNumber || '-'}\n` +
        (c.dateOfBirth ? `🎂 *DOB:* ${fmtDate(c.dateOfBirth)}\n` : '') +
        (next ? `\n🗓️ *Appointment:* ${fmtDate(next.date)}\n${visaEmoji(next.visaCategory)} *Visa:* ${next.visaCategory}\n🌍 *Countries:* ${next.countries.join(', ')}\n` : '') +
        `\n📄 *Full PDF:* ${url}\n_(link valid for 7 days)_`;
      await openWhatsApp(text);
    });

  const sharePdf = () => run('share', () => sharePdfFile(c._id, `${safeName(c.fullName)}.pdf`));

  const del = async () => {
    if (!(await confirmAsync('Delete client?', `All data and documents for ${c.fullName} will be permanently deleted.`))) return;
    run('del', async () => {
      await api.del(`/clients/${c._id}`);
      toast('Client deleted 🗑️', 'success');
      navigation.navigate('Clients');
    });
  };

  const addAppt = async (a) => {
    setSavingAppt(true);
    try {
      setC(await api.post(`/clients/${c._id}/appointments`, a));
      setAdding(false);
      toast('Appointment added 🗓️', 'success');
      refreshNotifs();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSavingAppt(false);
    }
  };
  const setStatus = async (a, status) => {
    try {
      setC(await api.put(`/clients/${c._id}/appointments/${a._id}`, { status }));
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const delAppt = async (a) => {
    if (!(await confirmAsync('Appointment delete?', `${fmtDate(a.date)} - ${a.visaCategory}`))) return;
    setC(await api.del(`/clients/${c._id}/appointments/${a._id}`));
  };

  const docs = [
    ['passportPhoto', '🛂 Passport'],
    ['idCardPhoto', '🪪 ID Card (Front)'],
    ['idCardBackPhoto', '🔄 ID Card (Back)'],
  ].filter(([k]) => c[k]);
  const appts = [...(c.appointments || [])].sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <AppShell title={c.fullName} subtitle="Full client details" back>
      {/* HERO */}
      <FadeIn>
        <LinearGradient colors={['#7C3AED', '#C026D3', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Pressable onPress={() => c.photo && setViewer({ uri: fileUrl(c.photo), title: c.fullName })}>
            <View style={styles.heroAvatar}>
              <Avatar fileId={c.photo} name={c.fullName} size={width > 600 ? 120 : 96} ring={false} />
            </View>
          </Pressable>
          <Text style={styles.heroName}>{c.fullName}</Text>
          <View style={styles.pills}>
            <Text style={styles.pill}>🛂 {c.passportNumber || '—'}</Text>
            <Text style={styles.pill}>🪪 {c.idCardNumber || '—'}</Text>
            <Text style={styles.pill}>📱 {c.phone}</Text>
          </View>
        </LinearGradient>
      </FadeIn>

      {/* ACTIONS */}
      <FadeIn delay={80} style={styles.actions}>
        <ActionBtn emoji="📦" label="Download All Details" g={gradients.primary} onPress={downloadZip} busy={busy === 'zip'} />
        <ActionBtn emoji="📄" label="PDF Download" g={gradients.ocean} onPress={downloadPdf} busy={busy === 'pdf'} />
        <ActionBtn emoji="💬" label="WhatsApp Share" g={gradients.whatsapp} onPress={whatsapp} busy={busy === 'wa'} />
        {Platform.OS !== 'web' && <ActionBtn emoji="📤" label="PDF File Share" g={gradients.mint} onPress={sharePdf} busy={busy === 'share'} />}
        <ActionBtn emoji="✏️" label="Edit" g={gradients.gold} onPress={() => navigation.navigate('ClientForm', { id: c._id })} />
        <ActionBtn emoji="🗑️" label="Delete" g={gradients.danger} onPress={del} busy={busy === 'del'} />
      </FadeIn>

      {/* DETAILS */}
      <FadeIn delay={160}>
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle emoji="👤" title="Personal Details" />
          <View style={styles.infoGrid}>
            <Info width={infoW} emoji="🙂" label="First Name" value={c.firstName} />
            <Info width={infoW} emoji="🔤" label="Middle Name" value={c.middleName} />
            <Info width={infoW} emoji="👪" label="Surname" value={c.surname} />
            <Info width={infoW} emoji="📱" label="Phone" value={c.phone} />
            <Info width={infoW} emoji="📧" label="Email" value={c.email} />
            <Info width={infoW} emoji="🎂" label="Date of Birth" value={c.dateOfBirth ? fmtDate(c.dateOfBirth) : ''} />
            <Info width={infoW} emoji="🛂" label="Passport Number" value={c.passportNumber} />
            <Info width={infoW} emoji="🪪" label="ID Card Number" value={c.idCardNumber} />
            <Info width={infoW} emoji="🕒" label="Added On" value={fmtDate(c.createdAt)} />
          </View>
          <Info width="100%" emoji="🏠" label="Address" value={c.address} />
        </Card>
      </FadeIn>

      {/* APPOINTMENTS */}
      <FadeIn delay={220}>
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle
            emoji="🗓️"
            title="Appointments"
            right={!adding ? <GradientButton title="Add" emoji="➕" small colors={gradients.sunset} onPress={() => setAdding(true)} /> : null}
          />
          {adding && <AppointmentEditor onSave={addAppt} onCancel={() => setAdding(false)} saving={savingAppt} submitLabel="Add Appointment" />}
          {!appts.length && !adding ? <Text style={{ color: colors.sub }}>No appointments 🙂</Text> : null}
          {appts.map((a) => {
            const cd = countdownLabel(a.date);
            const done = a.status !== 'upcoming';
            return (
              <View key={a._id} style={[styles.appt, done && { opacity: 0.6 }]}>
                <View style={[styles.apptStrip, { backgroundColor: done ? colors.muted : cd.color }]} />
                <View style={{ flex: 1, padding: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <Text style={styles.apptDate}>🗓️ {fmtDate(a.date)}</Text>
                    <Text style={[styles.tag, { backgroundColor: (done ? colors.muted : cd.color) + '22', color: done ? colors.sub : cd.color }]}>
                      {a.status === 'done' ? '✅ Done' : a.status === 'cancelled' ? '❌ Cancelled' : `${cd.emoji} ${cd.text}`}
                    </Text>
                  </View>
                  <Text style={styles.apptVisa}>{visaEmoji(a.visaCategory)} {a.visaCategory} Visa</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {a.countries.map((ct) => (
                      <Text key={ct} style={styles.country}>{flagOf(ct)} {ct}</Text>
                    ))}
                  </View>
                  {a.notes ? <Text style={styles.notes}>📝 {a.notes}</Text> : null}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                    {a.status !== 'done' && <Pressable onPress={() => setStatus(a, 'done')} style={styles.mini}><Text style={styles.miniT}>✅ Done</Text></Pressable>}
                    {a.status !== 'upcoming' && <Pressable onPress={() => setStatus(a, 'upcoming')} style={styles.mini}><Text style={styles.miniT}>🔁 Upcoming</Text></Pressable>}
                    {a.status !== 'cancelled' && <Pressable onPress={() => setStatus(a, 'cancelled')} style={styles.mini}><Text style={styles.miniT}>❌ Cancel</Text></Pressable>}
                    <Pressable onPress={() => delAppt(a)} style={[styles.mini, { backgroundColor: '#FEE2E2' }]}><Text style={[styles.miniT, { color: colors.red }]}>🗑️</Text></Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      </FadeIn>

      {/* DOCUMENTS */}
      <FadeIn delay={280}>
        <Card>
          <SectionTitle emoji="📂" title="Documents" />
          {docs.length === 0 ? (
            <EmptyState emoji="📭" title="No documents uploaded" subtitle="Edit the client to add passport / ID card photos" />
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {docs.map(([k, label]) => (
                <Bouncy key={k} onPress={() => setViewer({ uri: fileUrl(c[k]), title: label })} style={[styles.doc, { width: cols === 1 ? '100%' : infoW }]}>
                  <Image source={{ uri: fileUrl(c[k]) }} style={styles.docImg} resizeMode="cover" />
                  <Text style={styles.docLabel}>{label}  🔍</Text>
                </Bouncy>
              ))}
            </View>
          )}
        </Card>
      </FadeIn>

      {/* FULL-SCREEN IMAGE VIEWER */}
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)}>
          <Text style={styles.viewerTitle}>{viewer?.title}</Text>
          {viewer && <Image source={{ uri: viewer.uri }} style={{ width: '92%', height: '78%' }} resizeMode="contain" />}
          <Text style={{ color: '#fff', marginTop: 12 }}>✖️ Tap to close</Text>
        </Pressable>
      </Modal>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 24, alignItems: 'center', marginBottom: 16 },
  heroAvatar: { padding: 5, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 999 },
  heroName: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 12, textAlign: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  pill: { backgroundColor: 'rgba(255,255,255,0.22)', color: '#fff', fontWeight: '700', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  action: { borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '800', marginTop: 4, fontSize: 13, textAlign: 'center' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  info: { backgroundColor: '#FAF7FF', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.border },
  infoLabel: { fontSize: 12, color: colors.sub, fontWeight: '700' },
  infoValue: { fontSize: 15, color: colors.text, fontWeight: '700', marginTop: 4 },
  appt: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginTop: 10, overflow: 'hidden' },
  apptStrip: { width: 6 },
  apptDate: { fontWeight: '900', color: colors.text, fontSize: 15 },
  tag: { fontWeight: '800', fontSize: 12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  apptVisa: { marginTop: 6, fontWeight: '800', color: colors.purple },
  country: { backgroundColor: '#EFF6FF', color: colors.blue, fontWeight: '700', fontSize: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  notes: { marginTop: 8, color: colors.sub },
  mini: { backgroundColor: colors.lavender, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  miniT: { fontWeight: '700', fontSize: 12, color: colors.purple },
  doc: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  docImg: { width: '100%', height: 170, backgroundColor: colors.lavender },
  docLabel: { padding: 10, fontWeight: '800', color: colors.text },
  viewer: { flex: 1, backgroundColor: 'rgba(15,10,30,0.92)', alignItems: 'center', justifyContent: 'center' },
  viewerTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 12 },
});
