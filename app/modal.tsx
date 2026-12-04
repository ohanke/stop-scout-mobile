import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useStore } from '../src/store/useStore';

export default function ModalScreen() {
  const user = useStore((state) => state.user);
  const favoritesCount = useStore((state) => state.favoriteStops.length);
  const logout = useStore((state) => state.logout);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Stop Scout Mobile</Text>
      <Text style={styles.subtitle}>ZTM Gdańsk • Offline-First SQLite + GPS</Text>

      <View style={styles.infoBox}>
        <Text style={styles.infoRow}>
          Zalogowany użytkownik: {user ?? 'Brak'}
        </Text>
        <Text style={styles.infoRow}>
          Zapisane przystanki ulubione: {favoritesCount}
        </Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Wyloguj się</Text>
      </TouchableOpacity>

      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F3F4F6',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
    marginBottom: 24,
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoRow: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  logoutText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
