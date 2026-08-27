import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const { signInAsGuest } = useAuth();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 900,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ImageBackground
        source={require('@/assets/images/onboarding.jpeg')}
        style={styles.bg}
        resizeMode="cover"
      >
        {/* Dark gradient overlay */}
        <View style={styles.gradientOverlay} />

        {/* Content */}
        <Animated.View
          style={[
            styles.content,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* App Name */}
          <View style={styles.titleArea}>
            <Text style={styles.appName}>Çevrimiçi Kütüphane</Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.push('/(auth)/register')}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Hesap Oluştur</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>Giriş Yap</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestLink}
              onPress={() => {
                signInAsGuest();
                router.replace('/(tabs)');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.guestLinkText}>Üye olmadan devam et</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bg: { flex: 1, width, height },
  gradientOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(30, 20, 10, 0.45)',
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 28,
    paddingBottom: 60,
  },
  titleArea: {
    alignItems: 'center',
    marginBottom: 48,
  },
  appIcon: {
    fontSize: 52,
    marginBottom: 16,
  },
  appName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FAF8F5',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(245, 240, 230, 0.85)',
    textAlign: 'center',
    lineHeight: 22,
    fontStyle: 'italic',
  },
  actions: {
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: 'rgba(62, 40, 20, 0.80)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FAF8F5',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    backgroundColor: 'rgba(255, 252, 245, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 252, 245, 0.55)',
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#FAF8F5',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  guestLink: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  guestLinkText: {
    color: 'rgba(245, 240, 230, 0.65)',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
