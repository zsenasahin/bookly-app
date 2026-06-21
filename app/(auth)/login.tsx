import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/Colors';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loginError, setLoginError] = useState<string | null>(null);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'E-posta adresi gerekli';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Geçerli bir e-posta girin';
    if (!password) e.password = 'Şifre gerekli';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoginError(null);
    setLoading(true);
    const { error } = await signIn(email.trim(), password);
    setLoading(false);
    if (error) {
      setLoginError(translateError(error));
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Text style={[styles.backText, { color: Colors.textSecondary }]}>← Geri</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Tekrar Hoş Geldiniz</Text>
          <Text style={[styles.subtitle, { color: Colors.textSecondary }]}>
            Kütüphanenize devam edin
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label="E-posta"
            placeholder="ornek@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
          />
          <Input
            label="Şifre"
            placeholder="••••••••"
            isPassword
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
        </View>

        {/* Error banner */}
        {loginError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>⚠️ {loginError}</Text>
          </View>
        )}

        <Button
          title="Giriş Yap"
          variant="primary"
          size="lg"
          loading={loading}
          onPress={handleLogin}
          style={styles.submitBtn}
        />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: Colors.textSecondary }]}>
            Hesabınız yok mu?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/register')}>
            <Text style={[styles.footerLink, { color: Colors.primary }]}>Kayıt Ol</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'E-posta veya şifre hatalı.';
  if (msg.includes('Email not confirmed')) return 'E-posta adresinizi doğrulayın.';
  if (msg.includes('Too many requests')) return 'Çok fazla deneme. Lütfen bekleyin.';
  return msg;
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 26,
    paddingTop: 60,
    paddingBottom: 44,
    backgroundColor: Colors.background,
  },
  back: { alignSelf: 'flex-start', marginBottom: 36 },
  backText: { fontSize: 16, fontWeight: '500' },
  header: { marginBottom: 40, gap: 8 },
  title: {
    fontSize: 34,
    fontFamily: 'PlayfairDisplay_700Bold',
    color: Colors.text,
    letterSpacing: -0.5,
    lineHeight: 42,
  },
  subtitle: { fontSize: 16, lineHeight: 24 },
  form: { gap: 20, marginBottom: 28 },
  errorBanner: {
    backgroundColor: Colors.secondarySurface,
    borderColor: Colors.secondary + '60',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
  },
  errorBannerText: {
    color: Colors.secondary,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  submitBtn: { width: '100%' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 26,
  },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
});
