import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { container } from '../../src/di/container';
import { useStore } from '../../src/store/useStore';

type AuthMode = 'LOGIN' | 'REGISTER';

export default function LoginScreen() {
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const login = useStore((state) => state.login);
  const loadFavorites = useStore((state) => state.loadFavorites);

  const handleSubmit = async () => {
    try {
      setErrorMessage(null);
      setIsSubmitting(true);

      const authenticatedUser =
        authMode === 'LOGIN'
          ? await container.loginUserUseCase.execute(username, password)
          : await container.registerUserUseCase.execute(username, password);

      login(authenticatedUser.username, authenticatedUser.id);
      await loadFavorites(container.stopRepository);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Wystąpił nieoczekiwany błąd uwierzytelniania.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setErrorMessage(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.brandTitle}>Stop Scout</Text>
        <Text style={styles.brandSubtitle}>
          Twój przewodnik po komunikacji ZTM Gdańsk
        </Text>

        <View style={styles.modeSwitcher}>
          <TouchableOpacity
            style={[
              styles.modeButton,
              authMode === 'LOGIN' ? styles.modeButtonActive : null,
            ]}
            onPress={() => handleSwitchMode('LOGIN')}
            disabled={isSubmitting}
          >
            <Text
              style={[
                styles.modeButtonText,
                authMode === 'LOGIN' ? styles.modeButtonTextActive : null,
              ]}
            >
              Logowanie
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeButton,
              authMode === 'REGISTER' ? styles.modeButtonActive : null,
            ]}
            onPress={() => handleSwitchMode('REGISTER')}
            disabled={isSubmitting}
          >
            <Text
              style={[
                styles.modeButtonText,
                authMode === 'REGISTER' ? styles.modeButtonTextActive : null,
              ]}
            >
              Rejestracja
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.inputLabel}>Nazwa użytkownika</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Wpisz login..."
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isSubmitting}
        />

        <Text style={styles.inputLabel}>Hasło</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 4 znaki..."
          placeholderTextColor="#9CA3AF"
          secureTextEntry
          autoCapitalize="none"
          editable={!isSubmitting}
        />

        {Boolean(errorMessage) ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.submitButton,
            isSubmitting ? styles.submitButtonDisabled : null,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>
              {authMode === 'LOGIN' ? 'Zaloguj się' : 'Utwórz konto'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1D4ED8',
    textAlign: 'center',
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  modeSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#1D4ED8',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#F9FAFB',
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
