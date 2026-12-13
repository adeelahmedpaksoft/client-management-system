import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Platform } from 'react-native';
import { colors, radius, VISA_CATEGORIES, COUNTRIES } from '../theme';
import { Chip, GradientButton, OutlineButton, Input } from './ui';
import DateField from './DateField';

export default function AppointmentEditor({ initial, onSave, onCancel, saving, submitLabel = 'Appointment Save' }) {
  const [date, setDate] = useState(initial?.date ? String(initial.date).slice(0, 10) : '');
  const [visaCategory, setVisa] = useState(initial?.visaCategory || '');
  const [countries, setCountries] = useState(initial?.countries || []);
  const [notes, setNotes] = useState(initial?.notes || '');
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');

  const toggle = (c) => setCountries((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  const addCustom = () => {
    const c = custom.trim();
    if (c && !countries.includes(c)) setCountries([...countries, c]);
    setCustom('');
  };

  const submit = () => {
    if (!date) return setErr('📅 Please select an appointment date');
    if (!visaCategory) return setErr('🛂 Please select a visa category');
    if (!countries.length) return setErr('🌍 Please select at least one country');
    setErr('');
    onSave({ ...(initial?._id ? { _id: initial._id } : {}), date, visaCategory, countries, notes, status: initial?.status || 'upcoming' });
  };

  const customOnes = countries.filter((c) => !COUNTRIES.some(([n]) => n === c));

  return (
    <View style={styles.box}>
      <DateField label="Appointment Date" emoji="🗓️" value={date} onChange={setDate} />

      <Text style={styles.label}>🛂 Visa Category</Text>
      <View style={styles.wrap}>
        {VISA_CATEGORIES.map((v) => (
          <Chip key={v.label} label={v.label} emoji={v.emoji} active={visaCategory === v.label} onPress={() => setVisa(v.label)} color={colors.pink} />
        ))}
      </View>

      <Text style={[styles.label, { marginTop: 8 }]}>🌍 Countries (you can select more than one)</Text>
      <View style={styles.wrap}>
        {COUNTRIES.map(([c, f]) => (
          <Chip key={c} label={c} emoji={f} active={countries.includes(c)} onPress={() => toggle(c)} color={colors.blue} />
        ))}
        {customOnes.map((c) => (
          <Chip key={c} label={c} emoji="🌍" active onRemove onPress={() => toggle(c)} color={colors.teal} />
        ))}
      </View>
      <View style={styles.customRow}>
        <TextInput
          value={custom}
          onChangeText={setCustom}
          onSubmitEditing={addCustom}
          placeholder="Type another country..."
          placeholderTextColor={colors.muted}
          style={[styles.customInput, Platform.OS === 'web' && { outlineStyle: 'none' }]}
        />
        <GradientButton title="Add" emoji="➕" small onPress={addCustom} />
      </View>

      <Input label="📝 Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Embassy, time, documents..." multiline style={{ marginTop: 12 }} />

      {err ? <Text style={styles.err}>{err}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {onCancel ? <OutlineButton title="Cancel" onPress={onCancel} style={{ flex: 1 }} color={colors.sub} /> : null}
        <GradientButton title={submitLabel} emoji="💾" onPress={submit} loading={saving} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#FDFBFF', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  customInput: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text },
  err: { color: colors.red, fontWeight: '700', marginBottom: 10 },
});
