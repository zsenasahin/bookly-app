import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function CreateScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, isGuest } = useAuth();

  // Guest guard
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
  
  const [activeTab, setActiveTab] = useState<'menu' | 'quote' | 'review'>('menu');
  const [quoteContent, setQuoteContent] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSharePost = async () => {
    if (!quoteContent.trim()) {
      Alert.alert('Hata', 'Lütfen metni girin.');
      return;
    }
    if (!user) return;
    
    setLoading(true);
    try {
      const { error } = await supabase.from('posts').insert({
        user_id: user.id,
        type: activeTab === 'quote' ? 'quote' : 'text',
        content: quoteContent.trim(),
        book_title: bookTitle.trim() || null,
      });

      if (error) throw error;
      
      Alert.alert('Başarılı', 'Paylaşımınız eklendi!');
      router.back();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          if (activeTab !== 'menu') setActiveTab('menu');
          else router.back();
        }} style={styles.closeBtn}>
          <Text style={{ fontSize: 24, color: colors.text }}>{activeTab !== 'menu' ? '←' : '✕'}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>
          {activeTab === 'quote' ? 'Alıntı Paylaş' : activeTab === 'review' ? 'İnceleme Yaz' : 'Yeni Paylaşım'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {activeTab === 'menu' ? (
        <View style={styles.content}>
          <TouchableOpacity 
            style={[styles.optionCard, { backgroundColor: colors.surfaceElevated, borderColor: Colors.border }]}
            onPress={() => setActiveTab('quote')}
          >
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>Alıntı Paylaş</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Kitaplardan etkilendiğiniz bir sözü paylaşın.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionCard, { backgroundColor: colors.surfaceElevated, borderColor: Colors.border }]}
            onPress={() => { setQuoteContent(''); setActiveTab('review'); }}
          >
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>İnceleme Yaz</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Kitap hakkındaki düşüncelerinizi detaylıca aktarın.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.optionCard, { backgroundColor: colors.surfaceElevated, borderColor: Colors.border }]}>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>Kitap Güncelle</Text>
              <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Okuma ilerlemenizi güncelleyin veya kitap bitirin.</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.formContent}>
          <Text style={[styles.label, { color: colors.text }]}>{activeTab === 'quote' ? 'Alıntı Metni' : 'İnceleme Metni'}</Text>
          <TextInput
            style={[styles.inputArea, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: Colors.border }]}
            multiline
            placeholder={activeTab === 'quote' ? "Kitaptan harika bir söz..." : "Bu kitap bana şunu hissettirdi..."}
            placeholderTextColor={colors.textMuted}
            value={quoteContent}
            onChangeText={setQuoteContent}
          />

          <Text style={[styles.label, { color: colors.text }]}>Kitap Adı (İsteğe Bağlı)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: Colors.border }]}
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
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Paylaş</Text>}
          </TouchableOpacity>
        </View>
      )}
    </View>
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
  
  content: { paddingHorizontal: 24, paddingTop: 20, gap: 16 },
  optionCard: {
    flexDirection: 'row', alignItems: 'center', padding: 20,
    borderRadius: 16, borderWidth: 1, gap: 16,
  },
  optionTextContainer: { flex: 1 },
  optionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  optionDesc: { fontSize: 14, lineHeight: 20 },

  formContent: { paddingHorizontal: 24, paddingTop: 20 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  inputArea: {
    borderRadius: 12, borderWidth: 1, padding: 16, minHeight: 120,
    fontSize: 15, marginBottom: 20, textAlignVertical: 'top',
  },
  input: {
    borderRadius: 12, borderWidth: 1, padding: 16,
    fontSize: 15, marginBottom: 30,
  },
  submitBtn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
