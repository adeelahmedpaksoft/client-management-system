import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, Pressable } from 'react-native';
import AppShell from '../components/AppShell';
import { Card, FadeIn, GradientButton, Input, Loader, SectionTitle, OutlineButton } from '../components/ui';
import ImageField from '../components/ImageField';
import DateField from '../components/DateField';
import AppointmentEditor from '../components/AppointmentEditor';
import { api, appendImage } from '../api';
import { colors, gradients, flagOf, visaEmoji } from '../theme';
import { useToast } from '../context/ToastContext';
import { fmtDate, toISODate, countdownLabel } from '../utils';

const EMPTY = { firstName: '', middleName: '', surname: '', phone: '', email: '', address: '', dateOfBirth: '', passportNumber: '', idCardNumber: '' };
const IMG = ['photo', 'passportPhoto', 'idCardPhoto', 'idCardBackPhoto'];

export default function ClientFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const toast = useToast();
  const { width } = useWindowDimensions();
  const twoCol = width >= 760;
  const [f, setF] = useState(EMPTY);
  const [imgs, setImgs] = useState({}); // newly picked images
  const [existing, setExisting] = useState({}); // ids already on the server
  const [removed, setRemoved] = useState({});
  const [appts, setAppts] = useState([]);
  const [editing, setEditing] = useState(null); // index | 'new' | null
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // reset the form every time
    setF(EMPTY); setImgs({}); setExisting({}); setRemoved({}); setAppts([]); setEditing(null);
    if (!id) { setLoading(false); return; }
    setLoading(true);
    api.get(`/clients/${id}`)
      .then((c) => {
        setF({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, c[k] || ''])), dateOfBirth: toISODate(c.dateOfBirth) });
        setExisting(Object.fromEntries(IMG.map((k) => [k, c[k]])));
        setAppts(c.appointments || []);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, toast]);

  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const setImg = (k) => (v) => { setImgs((s) => ({ ...s, [k]: v })); setRemoved((s) => ({ ...s, [k]: false })); };
  const rmImg = (k) => () => { setImgs((s) => ({ ...s, [k]: null })); setExisting((s) => ({ ...s, [k]: null })); setRemoved((s) => ({ ...s, [k]: true })); };

  const save = async () => {
    if (!f.firstName.trim() || !f.surname.trim() || !f.phone.trim()) return toast('First name, surname and phone are required', 'error');
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return toast('Email address is not valid', 'error');
    setSaving(true);
    try {
      const form = new FormData();
      Object.entries(f).forEach(([k, v]) => form.append(k, v ?? ''));
      form.append('appointments', JSON.stringify(appts));
      for (const k of IMG) {
        if (imgs[k]) await appendImage(form, k, imgs[k]);
        else if (removed[k]) form.append(`remove_${k}`, 'true');
      }
      const c = id ? await api.putForm(`/clients/${id}`, form) : await api.postForm('/clients', form);
      toast(id ? 'Client updated ✏️' : 'Client saved 🎉', 'success');
      navigation.replace('ClientDetail', { id: c._id });
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AppShell title="Client" back><Loader /></AppShell>;

  // Note: rows are plain Views (not a nested component) so inputs keep focus while typing
  const rowStyle = { flexDirection: twoCol ? 'row' : 'column', gap: twoCol ? 14 : 0 };
  const flex = twoCol ? { flex: 1 } : null;

  return (
    <AppShell title={id ? 'Client Edit ✏️' : 'New Client ➕'} subtitle="Fill in all details — data is saved to MongoDB" back>
      <FadeIn>
        <Card style={styles.section}>
          <SectionTitle emoji="📸" title="Client Photo" />
          <ImageField round emoji="🧑" value={imgs.photo} existingId={existing.photo} onChange={setImg('photo')} onRemove={rmImg('photo')} />
        </Card>
      </FadeIn>

      <FadeIn delay={80}>
        <Card style={styles.section}>
          <SectionTitle emoji="👤" title="Personal Details" />
          <View style={rowStyle}>
            <Input style={flex} emoji="🙂" label="First Name *" value={f.firstName} onChangeText={set('firstName')} placeholder="Muhammad" />
            <Input style={flex} emoji="🔤" label="Middle Name" value={f.middleName} onChangeText={set('middleName')} placeholder="Ali" />
            <Input style={flex} emoji="👪" label="Surname *" value={f.surname} onChangeText={set('surname')} placeholder="Khan" />
          </View>
          <View style={rowStyle}>
            <Input style={flex} emoji="📱" label="Phone Number *" value={f.phone} onChangeText={set('phone')} placeholder="+923001234567" keyboardType="phone-pad" />
            <Input style={flex} emoji="📧" label="Email" value={f.email} onChangeText={set('email')} placeholder="client@email.com" autoCapitalize="none" keyboardType="email-address" />
          </View>
          <View style={rowStyle}>
            <DateField style={flex} label="Date of Birth" emoji="🎂" value={f.dateOfBirth} onChange={set('dateOfBirth')} maximumDate={new Date()} />
            <Input style={flex} emoji="🏠" label="Address" value={f.address} onChangeText={set('address')} placeholder="House #, Street, City" />
          </View>
        </Card>
      </FadeIn>

      <FadeIn delay={160}>
        <Card style={styles.section}>
          <SectionTitle emoji="🛂" title="Passport" />
          <Input emoji="🔢" label="Passport Number" value={f.passportNumber} onChangeText={(t) => set('passportNumber')(t.toUpperCase())} placeholder="AB1234567" autoCapitalize="characters" />
          <ImageField label="Passport Photo" emoji="🛂" value={imgs.passportPhoto} existingId={existing.passportPhoto} onChange={setImg('passportPhoto')} onRemove={rmImg('passportPhoto')} height={190} />
        </Card>
      </FadeIn>

      <FadeIn delay={240}>
        <Card style={styles.section}>
          <SectionTitle emoji="🪪" title="ID Card" />
          <Input emoji="🔢" label="ID Card Number" value={f.idCardNumber} onChangeText={set('idCardNumber')} placeholder="35202-1234567-1" />
          <View style={{ flexDirection: twoCol ? 'row' : 'column', gap: 14 }}>
            <ImageField label="ID Card (Front)" emoji="🪪" value={imgs.idCardPhoto} existingId={existing.idCardPhoto} onChange={setImg('idCardPhoto')} onRemove={rmImg('idCardPhoto')} />
            <ImageField label="ID Card (Back)" emoji="🔄" value={imgs.idCardBackPhoto} existingId={existing.idCardBackPhoto} onChange={setImg('idCardBackPhoto')} onRemove={rmImg('idCardBackPhoto')} />
          </View>
        </Card>
      </FadeIn>

      <FadeIn delay={320}>
        <Card style={styles.section}>
          <SectionTitle
            emoji="🗓️"
            title="Appointments"
            right={editing === null ? <GradientButton title="Add" emoji="➕" small colors={gradients.sunset} onPress={() => setEditing('new')} /> : null}
          />
          {appts.length === 0 && editing === null ? <Text style={{ color: colors.sub }}>No appointments yet. Tap "Add" 👆</Text> : null}
          {appts.map((a, i) =>
            editing === i ? (
              <AppointmentEditor
                key={i}
                initial={a}
                onCancel={() => setEditing(null)}
                onSave={(v) => { setAppts((xs) => xs.map((x, j) => (j === i ? v : x))); setEditing(null); }}
                submitLabel="Update"
              />
            ) : (
              <View key={i} style={styles.appt}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.apptTitle}>{visaEmoji(a.visaCategory)} {a.visaCategory} • {fmtDate(a.date)}</Text>
                  <Text style={styles.apptSub}>{(a.countries || []).map((c) => `${flagOf(c)} ${c}`).join('  ')}</Text>
                  <Text style={[styles.apptSub, { color: countdownLabel(a.date).color, fontWeight: '800' }]}>{countdownLabel(a.date).emoji} {countdownLabel(a.date).text}</Text>
                </View>
                <Pressable onPress={() => setEditing(i)} style={styles.smallBtn}><Text>✏️</Text></Pressable>
                <Pressable onPress={() => setAppts((xs) => xs.filter((_, j) => j !== i))} style={[styles.smallBtn, { backgroundColor: '#FEE2E2' }]}><Text>🗑️</Text></Pressable>
              </View>
            )
          )}
          {editing === 'new' && (
            <AppointmentEditor
              onCancel={() => setEditing(null)}
              onSave={(v) => { setAppts((xs) => [...xs, v]); setEditing(null); }}
              submitLabel="Add Appointment"
            />
          )}
        </Card>
      </FadeIn>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
        <OutlineButton title="Cancel" onPress={() => navigation.goBack()} style={{ flex: 1 }} color={colors.sub} />
        <GradientButton title={id ? 'Update Client' : 'Save Client'} emoji="💾" onPress={save} loading={saving} style={{ flex: 2 }} />
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 16 },
  appt: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FDF2F8', borderRadius: 14, padding: 12, marginBottom: 10, gap: 8 },
  apptTitle: { fontWeight: '800', color: colors.text },
  apptSub: { color: colors.sub, marginTop: 3, fontSize: 12 },
  smallBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
