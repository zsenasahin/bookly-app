import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { createPost } from '@/lib/libraryDb';
import { useAuth } from '@/context/AuthContext';
import { useCoinFx } from '@/context/CoinFxContext';
import { QUOTE_REWARD, REVIEW_REWARD } from '@/lib/coins';
import { Feather } from '@expo/vector-icons';

type CreateTab = 'menu' | 'quote' | 'review';

export default function CreateScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, isGuest, refreshProfile } = useAuth();
  const { play } = useCoinFx();

  const [activeTab, setActiveTab] = useState<CreateTab>('menu');
  const [quoteContent, setQuoteContent] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setQuoteContent('');
    setBookTitle('');
    setActiveTab('menu');
  };

  const handleSharePost = async () => {
    if (!quoteContent.trim()) {
      Alert.alert('Hata', 'Lütfen metni girin.');
      return;
    }
    if (!user) return;

    const isQuote = activeTab === 'quote';
    setLoading(true);
    try {
      await createPost({
        userId: user.id,
        type: isQuote ? 'quote' : 'review',
        content: quoteContent.trim(),
        bookTitle: bookTitle.trim() || null,
      });
      play(isQuote ? QUOTE_REWARD : REVIEW_REWARD);
      await refreshProfile();
      Alert.alert('Başarılı', isQuote ? 'Alıntınız paylaşıldı!' : 'İncelemeniz paylaşıldı!');
      resetForm();
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  if (isGuest) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FAF8F5', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <Text style={{ fontSize: 40, marginBottom: 20 }}>✍️</Text>
        <Text style={{ fontSize: 20, fontWeight: '700', color: '#3E3222', textAlign: 'center', marginBottom: 12 }}>
          Paylaşım Yapmak İçin Katıl
        </Text>
        <Text style={{ fontSize: 15, color: '#7A6B5D', textAlign: 'center', lineHeight: 22, marginBottom: 28 }}>
          Alıntı ve inceleme paylaşmak için üye olmanız gerekiyor.
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: '#5E4B35', paddingVertical: 15, paddingHorizontal: 36, borderRadius: 16 }}
          onPress={() => router.replace('/(auth)')}
        >
          <Text style={{ color: '#FAF8F5', fontSize: 16, fontWeight: '700' }}>Üye Ol / Giriş Yap</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          if (activeTab !== 'menu') setActiveTab('menu');
          else router.replace('/(tabs)');
        }} style={styles.closeBtn}>
          <Text style={{ fontSize: 24, color: colors.text }}>{activeTab !== 'menu' ? '←' : '✕'}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>
          {activeTab === 'quote' ? 'Alıntı Paylaş' : activeTab === 'review' ? 'İnceleme Yaz' : 'Yeni Paylaşım'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {activeTab === 'menu' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity
            style={[styles.optionCard, { backgroundColor: '#F6E8D8', borderColor: '#E2C9A8' }]}
            onPress={() => { setQuoteContent(''); setBookTitle(''); setActiveTab('quote'); }}
            activeOpacity={0.85}
          >
            <View style={[styles.optionIcon, { backgroundColor: '#EED4B3' }]}>
              <Feather name="feather" size={20} color="#8B5E3C" />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>Alıntı Paylaş</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Kitaptan bir söz paylaşın. +1 coin</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionCard, { backgroundColor: Colors.primarySurface, borderColor: '#C5D0B0' }]}
            onPress={() => { setQuoteContent(''); setBookTitle(''); setActiveTab('review'); }}
            activeOpacity={0.85}
          >
            <View style={[styles.optionIcon, { backgroundColor: '#D5DEC4' }]}>
              <Feather name="edit-3" size={20} color={Colors.primary} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>İnceleme Yaz</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Düşüncelerini yaz. +2 coin</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionCard, { backgroundColor: colors.surfaceElevated, borderColor: Colors.border }]}
            onPress={() => router.push('/(tabs)/library')}
            activeOpacity={0.85}
          >
            <View style={[styles.optionIcon, { backgroundColor: Colors.accentSurface }]}>
              <Feather name="book" size={20} color={Colors.accentDark} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>Kitap Güncelle</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Okuma durumunu değiştirin.</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.formHint, { backgroundColor: activeTab === 'quote' ? '#F6E8D8' : Colors.primarySurface }]}>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 4 }}>
              {activeTab === 'quote' ? 'Alıntı' : 'İnceleme'}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {activeTab === 'quote' ? 'Paylaşınca +1 coin kazanırsın.' : 'Paylaşınca +2 coin kazanırsın.'}
            </Text>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            {activeTab === 'quote' ? 'Alıntı Metni' : 'İnceleme Metni'}
          </Text>
          <TextInput
            style={[styles.inputArea, { backgroundColor: '#fff', color: colors.text, borderColor: Colors.border }]}
            multiline
            placeholder={activeTab === 'quote' ? 'Kitaptan harika bir söz...' : 'Bu kitap bana şunu hissettirdi...'}
            placeholderTextColor={colors.textMuted}
            value={quoteContent}
            onChangeText={setQuoteContent}
          />

          <Text style={[styles.label, { color: colors.text }]}>Kitap Adı (İsteğe Bağlı)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: '#fff', color: colors.text, borderColor: Colors.border }]}
            placeholder="Örn: Suç ve Ceza"
            placeholderTextColor={colors.textMuted}
            value={bookTitle}
            onChangeText={setBookTitle}
          />

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: Colors.primary }]}
            onPress={handleSharePost}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <Text style={styles.submitBtnText}>
                {activeTab === 'quote' ? 'Alıntıyı Paylaş' : 'İncelemeyi Paylaş'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 45,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  closeBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '700' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 120, gap: 14 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextContainer: { flex: 1 },
  optionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  optionDesc: { fontSize: 13, lineHeight: 18 },
  formContent: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 140 },
  formHint: { borderRadius: 12, padding: 14, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  inputArea: {
    borderRadius: 12, borderWidth: 1, padding: 16, minHeight: 140,
    fontSize: 15, marginBottom: 20, textAlignVertical: 'top',
  },
  input: {
    borderRadius: 12, borderWidth: 1, padding: 16,
    fontSize: 15, marginBottom: 30,
  },
  submitBtn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
