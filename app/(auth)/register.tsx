import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/Colors';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    passwordConfirm?: string;
  }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!fullName.trim()) e.fullName = 'Ad Soyad gerekli';
    if (!email.trim()) e.email = 'E-posta adresi gerekli';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Geçerli bir e-posta girin';
    if (!password) e.password = 'Şifre gerekli';
    else if (password.length < 6) e.password = 'Şifre en az 6 karakter olmalı';
    if (password !== passwordConfirm) e.passwordConfirm = 'Şifreler eşleşmiyor';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    const { error } = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);
    if (error) {
      Alert.alert('Kayıt Hatası', translateError(error));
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
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Text style={[styles.backText, { color: Colors.textSecondary }]}>← Geri</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Hesap Oluştur</Text>
          <Text style={[styles.subtitle, { color: Colors.textSecondary }]}>
            Okuma serüveninize başlayın
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Ad Soyad"
            placeholder="Adınız Soyadınız"
            autoCapitalize="words"
            autoComplete="name"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
          />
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
            placeholder="En az 6 karakter"
            isPassword
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
          <Input
            label="Şifre Tekrar"
            placeholder="Şifrenizi tekrar girin"
            isPassword
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            error={errors.passwordConfirm}
          />
        </View>

        <Button
          title="Hesap Oluştur"
          variant="primary"
          size="lg"
          loading={loading}
          onPress={handleRegister}
          style={styles.submitBtn}
        />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: Colors.textSecondary }]}>
            Zaten hesabınız var mı?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={[styles.footerLink, { color: Colors.primary }]}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function translateError(msg: string): string {
  if (msg.includes('User already registered')) return 'Bu e-posta adresi zaten kayıtlı.';
  if (msg.includes('Password should be')) return 'Şifre en az 6 karakter olmalı.';
  if (msg.includes('Unable to validate email')) return 'Geçerli bir e-posta adresi girin.';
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
  back: { alignSelf: 'flex-start', marginBottom: 32 },
  backText: { fontSize: 16, fontWeight: '500' },
  header: { marginBottom: 36, gap: 8 },
  title: {
    fontSize: 34,
    fontFamily: 'PlayfairDisplay_700Bold',
    color: Colors.text,
    letterSpacing: -0.5,
    lineHeight: 42,
  },
  subtitle: { fontSize: 16, lineHeight: 24 },
  form: { gap: 18, marginBottom: 28 },
  submitBtn: { width: '100%' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 26,
  },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
});
