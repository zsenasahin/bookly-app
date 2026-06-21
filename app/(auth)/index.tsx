import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      {/* Decorative background blobs */}
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />

      {/* Content */}
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.logoBox}>
            <Text style={styles.logoEmoji}>📖</Text>
          </View>
          <Text style={styles.appName}>Bookly</Text>
          <Text style={styles.tagline}>
            Okuma yolculuğunuz,{'\n'}zarif bir şekilde
          </Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {[
            { icon: '🔍', text: 'Milyonlarca kitap arasında keşfet' },
            { icon: '📚', text: 'Kişisel kütüphaneni oluştur' },
            { icon: '✨', text: 'Okuma hedeflerini takip et' },
          ].map((item, i) => (
            <View key={i} style={[styles.featureRow, { backgroundColor: 'rgba(255,255,255,0.7)', borderColor: Colors.border }]}>
              <Text style={styles.featureIcon}>{item.icon}</Text>
              <Text style={[styles.featureText, { color: Colors.text }]}>{item.text}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            title="Hesap Oluştur"
            variant="primary"
            size="lg"
            style={styles.btnFull}
            onPress={() => router.push('/(auth)/register')}
          />
          <TouchableOpacity
            style={[styles.loginBtn, { borderColor: Colors.primary }]}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.8}
          >
            <Text style={[styles.loginBtnText, { color: Colors.primary }]}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  blobTop: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: Colors.primarySurface,
    top: -100,
    right: -80,
    opacity: 0.8,
    transform: [{ scaleY: 0.75 }],
  },
  blobBottom: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: Colors.accentSurface,
    bottom: 60,
    left: -80,
    opacity: 0.7,
    transform: [{ scaleX: 1.2 }],
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 80,
    paddingBottom: 52,
    justifyContent: 'space-between',
  },
  logoArea: { alignItems: 'center', gap: 18 },
  logoBox: {
    width: 92,
    height: 92,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 14,
  },
  logoEmoji: { fontSize: 44 },
  appName: {
    fontSize: 38,
    fontFamily: 'PlayfairDisplay_700Bold',
    color: Colors.text,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  tagline: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
  },
  features: { gap: 11, marginTop: 8 },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  featureIcon: { fontSize: 22 },
  featureText: { fontSize: 14, fontWeight: '500', flex: 1, lineHeight: 20 },
  actions: { gap: 12 },
  btnFull: { width: '100%' },
  loginBtn: {
    width: '100%',
    paddingVertical: 17,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  loginBtnText: { fontSize: 17, fontWeight: '600' },
});
