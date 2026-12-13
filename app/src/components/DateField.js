import React, { useState } from 'react';
import { View, Text, Pressable, Platform, StyleSheet, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, radius } from '../theme';
import { fmtDate, toISODate } from '../utils';

/** value / onChange: "YYYY-MM-DD" string. Native <input type=date> on web, picker on mobile */
export default function DateField({ label, emoji = '📅', value, onChange, minimumDate, maximumDate, style }) {
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View style={[{ marginBottom: 14 }, style]}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <View style={styles.box}>
          <Text style={{ fontSize: 18, marginRight: 8 }}>{emoji}</Text>
          {React.createElement('input', {
            type: 'date',
            value: value || '',
            min: minimumDate ? toISODate(minimumDate) : undefined,
            max: maximumDate ? toISODate(maximumDate) : undefined,
            onChange: (e) => onChange(e.target.value),
            style: { flex: 1, border: 'none', outline: 'none', fontSize: 15, padding: '13px 0', background: 'transparent', color: colors.text, fontFamily: 'inherit' },
          })}
        </View>
      </View>
    );
  }

  const current = value ? new Date(value) : new Date();
  const picker = (
    <DateTimePicker
      value={current}
      mode="date"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onChange={(e, d) => {
        if (Platform.OS === 'android') setOpen(false);
        if (e.type === 'set' && d) onChange(toISODate(d));
        else if (Platform.OS === 'ios' && d) onChange(toISODate(d));
      }}
    />
  );

  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={styles.box} onPress={() => setOpen(true)}>
        <Text style={{ fontSize: 18, marginRight: 8 }}>{emoji}</Text>
        <Text style={{ paddingVertical: 14, fontSize: 15, color: value ? colors.text : colors.muted }}>
          {value ? fmtDate(value) : 'Select a date'}
        </Text>
      </Pressable>
      {open && Platform.OS === 'android' && picker}
      {Platform.OS === 'ios' && (
        <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.sheet}>
              {picker}
              <Pressable onPress={() => setOpen(false)} style={styles.done}>
                <Text style={{ color: '#fff', fontWeight: '800' }}>Done ✅</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6, marginLeft: 2 },
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 34 },
  done: { backgroundColor: colors.purple, padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 8 },
});
