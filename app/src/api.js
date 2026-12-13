import { Platform, Linking } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

// After deploying, set EXPO_PUBLIC_API_URL in .env (e.g. https://cms-api.onrender.com)
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');

let authToken = null;
let onUnauthorized = null;
export const setAuthToken = (t) => (authToken = t);
export const getAuthToken = () => authToken;
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, body: payload });
  } catch {
    throw new Error('Could not reach the server 📡 Check your internet or API URL');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
  if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  postForm: (p, form) => request(p, { method: 'POST', form }),
  putForm: (p, form) => request(p, { method: 'PUT', form }),
};

// Image URL (from GridFS). Token goes in the query so <Image> also works on web
export const fileUrl = (id) => (id ? `${API_URL}/api/files/${id}?token=${authToken}` : null);

/** Appends a picked image to FormData (web: Blob, mobile: {uri,name,type}) */
export async function appendImage(form, field, img) {
  if (!img?.uri) return;
  const name = img.fileName || `${field}.jpg`;
  const type = img.mimeType || 'image/jpeg';
  if (Platform.OS === 'web') {
    const blob = img.file || (await (await fetch(img.uri)).blob());
    form.append(field, blob, name);
  } else {
    form.append(field, { uri: img.uri, name, type });
  }
}

/** PDF / ZIP download — browser download on web, save/share sheet on mobile */
export async function downloadFile(path, filename, mimeType) {
  const url = `${API_URL}/api${path}`;
  if (Platform.OS === 'web') {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 4000);
    return;
  }
  const dest = new File(Paths.cache, filename);
  const file = await File.downloadFileAsync(url, dest, {
    headers: { Authorization: `Bearer ${authToken}` },
    idempotent: true,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: filename, UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : 'public.zip-archive' });
  }
  return file.uri;
}

/** On mobile, share the PDF file directly to WhatsApp (or any app) */
export async function sharePdfFile(clientId, filename) {
  return downloadFile(`/clients/${clientId}/pdf`, filename, 'application/pdf');
}

export async function openWhatsApp(text, phone) {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(text);
  const web = `https://wa.me/${digits}?text=${encoded}`;
  if (Platform.OS === 'web') {
    window.open(web, '_blank');
    return;
  }
  const app = `whatsapp://send?${digits ? `phone=${digits}&` : ''}text=${encoded}`;
  try {
    await Linking.openURL(app);
  } catch {
    await Linking.openURL(web);
  }
}
