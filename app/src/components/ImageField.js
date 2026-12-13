import React from 'react';
import { View, Text, Image, StyleSheet, Platform, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../theme';
import { fileUrl } from '../api';
import { Bouncy } from './ui';

/**
 * value: { uri, mimeType, fileName, file } (new image) or null
 * existingId: id of an image already saved on the server
 */
export default function ImageField({ label, emoji = '📷', value, existingId, onChange, onRemove, round, height = 150 }) {
  const preview = value?.uri || (existingId ? fileUrl(existingId) : null);

  const pick = async (camera) => {
    try {
      if (camera && Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return;
      }
      const opts = { mediaTypes: ['images'], quality: 0.7, allowsEditing: Platform.OS !== 'web', aspect: round ? [1, 1] : undefined };
      const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (!r.canceled && r.assets?.[0]) {
        const a = r.assets[0];
        onChange({ uri: a.uri, mimeType: a.mimeType || 'image/jpeg', fileName: a.fileName || `${Date.now()}.jpg`, file: a.file });
      }
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <View style={{ marginBottom: 14, flex: 1, minWidth: 150 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Bouncy onPress={() => pick(false)} hoverLift={false}>
        {preview ? (
          <Image source={{ uri: preview }} resizeMode="cover" style={[styles.preview, { height }, round && styles.round]} />
        ) : (
          <LinearGradient colors={['#F5F0FF', '#FDF2F8']} style={[styles.placeholder, { height }, round && styles.round]}>
            <Text style={{ fontSize: round ? 34 : 30 }}>{emoji}</Text>
            <Text style={styles.hint}>Tap to upload</Text>
          </LinearGradient>
        )}
      </Bouncy>
      <View style={styles.row}>
        <Pressable onPress={() => pick(false)} style={styles.mini}><Text style={styles.miniText}>🖼️ Gallery</Text></Pressable>
        {Platform.OS !== 'web' && (
          <Pressable onPress={() => pick(true)} style={styles.mini}><Text style={styles.miniText}>📸 Camera</Text></Pressable>
        )}
        {preview && onRemove ? (
          <Pressable onPress={onRemove} style={[styles.mini, { backgroundColor: '#FEE2E2' }]}><Text style={[styles.miniText, { color: colors.red }]}>🗑️</Text></Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6, marginLeft: 2 },
  preview: { width: '100%', borderRadius: radius.md, backgroundColor: colors.lavender },
  placeholder: { width: '100%', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: '#DDD6FE' },
  round: { width: 130, height: 130, borderRadius: 65, alignSelf: 'center' },
  hint: { color: colors.sub, fontSize: 11, marginTop: 6, fontWeight: '600', textAlign: 'center', paddingHorizontal: 10 },
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 8, gap: 6 },
  mini: { backgroundColor: colors.lavender, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  miniText: { fontSize: 12, fontWeight: '700', color: colors.purple },
});
