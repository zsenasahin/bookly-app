import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { getBookById } from '@/lib/googleBooks';
import { Colors } from '@/constants/Colors';
import {
  Book,
  ReadingStatus,
  STATUS_LABELS,
  STATUS_EMOJI,
  UserBook,
} from '@/types';
import { Feather, Ionicons } from '@expo/vector-icons';

const ALL_STATUSES: ReadingStatus[] = ['want_to_read', 'reading', 'completed', 'abandoned'];

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isGuest } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [book, setBook] = useState<Book | null>(null);
  const [userBook, setUserBook] = useState<UserBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteText, setNoteText] = useState('');
  
  // New quote state
  const [quoteText, setQuoteText] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    const bookData = await getBookById(id);
    setBook(bookData);
    const { data: ubData } = await supabase
      .from('user_books')
      .select('*')
      .eq('user_id', user.id)
      .eq('book_id', id)
      .maybeSingle();
    setUserBook(ubData);
    if (ubData?.notes) setNoteText(ubData.notes);
    setLoading(false);
  }, [id, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveBookToDb = async (bookData: Book) => {
    const { error } = await supabase.from('books').upsert({
      id: bookData.google_books_id,
      google_books_id: bookData.google_books_id,
      title: bookData.title,
      authors: bookData.authors,
      description: bookData.description,
      cover_url: bookData.cover_url,
      publisher: bookData.publisher,
      published_date: bookData.published_date,
      page_count: bookData.page_count,
      categories: bookData.categories,
      language: bookData.language,
      isbn: bookData.isbn,
    });
    if (error) {
      console.error("Kitap veritabanına kaydedilemedi:", error);
      throw error;
    }
  };

  const handleStatusChange = async (status: ReadingStatus) => {
    if (!book || !user || isGuest) {
      Alert.alert('Giriş Gerekli', 'Kitap eklemek için üye olmanız gerekiyor.', [
        { text: 'İptal', style: 'cancel' },
        { text: 'Giriş Yap', onPress: () => router.replace('/(auth)') },
      ]);
      return;
    }
    setSaving(true);
    setShowStatusModal(false);
    
    try {
      await saveBookToDb(book);
      
      if (userBook) {
        const { data, error } = await supabase
          .from('user_books')
          .update({
            status,
            updated_at: new Date().toISOString(),
            ...(status === 'reading' && !userBook.started_at ? { started_at: new Date().toISOString() } : {}),
            ...(status === 'completed' ? { finished_at: new Date().toISOString() } : {}),
          })
          .eq('id', userBook.id)
          .select()
          .single();
        if (error) throw error;
        if (data) setUserBook(data);
      } else {
        const { data, error } = await supabase
          .from('user_books')
          .insert({
            user_id: user.id,
            book_id: book.google_books_id,
            status,
            started_at: status === 'reading' ? new Date().toISOString() : null,
            finished_at: status === 'completed' ? new Date().toISOString() : null,
          })
          .select()
          .single();
        if (error) throw error;
        if (data) setUserBook(data);
      }
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Kitap eklenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveBook = async () => {
    if (!userBook) return;
    Alert.alert('Emin misiniz?', 'Bu kitabı kitaplığınızdan kaldırmak istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      { 
        text: 'Kaldır', 
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          const { error } = await supabase.from('user_books').delete().eq('id', userBook.id);
          setSaving(false);
          if (error) {
            Alert.alert('Hata', error.message);
          } else {
            setUserBook(null);
            setShowStatusModal(false);
          }
        }
      }
    ]);
  };

  const handleRatingChange = async (rating: number) => {
    if (!book || !user) return;
    await saveBookToDb(book);
    
    // Ensure userBook exists
    if (userBook) {
      const { data } = await supabase
        .from('user_books')
        .update({ rating })
        .eq('id', userBook.id)
        .select()
        .single();
      if (data) setUserBook(data);
    } else {
      const { data } = await supabase
        .from('user_books')
        .insert({
          user_id: user.id,
          book_id: book.google_books_id,
          status: 'want_to_read',
          rating
        })
        .select()
        .single();
      if (data) setUserBook(data);
    }
  };

  const handleSaveNote = async () => {
    if (!userBook) return;
    const { data } = await supabase
      .from('user_books')
      .update({ notes: noteText.trim() || null })
      .eq('id', userBook.id)
      .select()
      .single();
    if (data) setUserBook(data);
    setShowNoteModal(false);
  };

  const handleSaveQuote = async () => {
    if (isGuest) {
      Alert.alert('Giriş Gerekli', 'Alıntı paylaşmak için üye olmanız gerekiyor.');
      return;
    }
    if (!user || !book || !quoteText.trim()) return;
    setSavingQuote(true);
    await saveBookToDb(book);
    
    const { error } = await supabase
      .from('posts')
      .insert({
        user_id: user.id,
        book_id: book.google_books_id,
        book_title: book.title,
        type: 'quote',
        content: quoteText.trim()
      });
      
    if (error) {
      Alert.alert('Hata', 'Alıntı paylaşılamadı.');
    } else {
      Alert.alert('Başarılı', 'Alıntınız profilde paylaşıldı!');
      setQuoteText('');
    }
    setSavingQuote(false);
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: '#FAF8F5' }]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!book) {
    return (
      <View style={[styles.centered, { backgroundColor: '#FAF8F5' }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Kitap bulunamadı</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 14, fontFamily: 'Inter_600SemiBold' }}>← Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const startDate = userBook?.started_at ? new Date(userBook.started_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Belirtilmedi';
  const endDate = userBook?.finished_at ? new Date(userBook.finished_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Devam ediyor';
  const currentRating = userBook?.rating || 0;

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: '#FAF8F5' }]} showsVerticalScrollIndicator={false}>
        {/* Premium Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
            <Feather name="chevron-left" size={24} color={Colors.primary} />
          </TouchableOpacity>
          {userBook && (
            <TouchableOpacity style={styles.circleBtn} onPress={() => setShowStatusModal(true)}>
              <Feather name="more-horizontal" size={24} color={Colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.coverWrapper}>
            {book.cover_url ? (
               <Image source={{ uri: book.cover_url }} style={styles.coverImage} resizeMode="cover" />
            ) : (
               <View style={[styles.coverImage, { backgroundColor: Colors.primaryMuted }]} />
            )}
          </View>
          
          <View style={styles.heroInfo}>
            <Text style={styles.title} numberOfLines={3}>{book.title}</Text>
            <Text style={styles.author}>{book.authors?.[0] || 'Bilinmeyen Yazar'}</Text>
            
            {/* Interactive Star Rating */}
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => handleRatingChange(s)} activeOpacity={0.7} style={{ padding: 2 }}>
                  <Ionicons name={s <= currentRating ? "star" : "star-outline"} size={22} color={s <= currentRating ? Colors.accent : Colors.primaryMuted} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.genreTags}>
              {book.categories?.slice(0, 2).map((cat, i) => (
                <View key={i} style={styles.genreTag}>
                  <Text style={styles.genreTagText}>{cat}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Dates & Format Row */}
        <View style={styles.datesRow}>
          <View style={styles.dateCol}>
            <Feather name="calendar" size={18} color={Colors.primaryMuted} style={{ marginBottom: 4 }} />
            <Text style={styles.dateLabel}>Başlangıç</Text>
            <Text style={styles.dateValue}>{startDate}</Text>
          </View>
          <View style={styles.dateDivider} />
          <View style={styles.dateCol}>
            <Feather name="calendar" size={18} color={Colors.primaryMuted} style={{ marginBottom: 4 }} />
            <Text style={styles.dateLabel}>Bitiş</Text>
            <Text style={styles.dateValue}>{endDate}</Text>
          </View>
          <View style={styles.dateDivider} />
          <View style={styles.dateCol}>
            <Feather name="book-open" size={18} color={Colors.primaryMuted} style={{ marginBottom: 4 }} />
            <Text style={styles.dateLabel}>Sayfa</Text>
            <Text style={styles.dateValue}>{book.page_count || '?'}</Text>
          </View>
        </View>

        {/* Notes & Reflections */}
        <View style={styles.sectionContainer}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={styles.sectionHeader}>NOTLAR & İNCELEME</Text>
            <TouchableOpacity onPress={() => setShowNoteModal(true)}>
              <Feather name="edit-2" size={16} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.notesCard}
            onPress={() => setShowNoteModal(true)}
            activeOpacity={0.8}
          >
            {userBook?.notes ? (
              <Text style={styles.notesText}>{userBook.notes}</Text>
            ) : (
               <Text style={[styles.notesText, { color: Colors.textMuted }]}>
                  Bu kitap hakkında düşüncelerinizi, hislerinizi ve değerlendirmelerinizi buraya yazabilirsiniz...
               </Text>
            )}
            <Feather name="feather" size={24} color={Colors.primaryMuted} style={{ position: 'absolute', bottom: 12, right: 12, opacity: 0.3 }} />
          </TouchableOpacity>
        </View>

        {/* Favorite Quotes */}
        <View style={styles.sectionContainer}>
           <Text style={styles.sectionHeader}>ALINTI PAYLAŞ</Text>
           <View style={styles.quotesCard}>
              <Text style={styles.quotesMark}>“</Text>
              <TextInput 
                style={styles.quoteInput}
                placeholder="Kitaptan güzel bir alıntıyı profilinde paylaş..."
                placeholderTextColor={Colors.primaryMuted}
                multiline
                value={quoteText}
                onChangeText={setQuoteText}
              />
              <TouchableOpacity 
                style={[styles.shareBtn, (!quoteText.trim() || savingQuote) && { opacity: 0.5 }]} 
                onPress={handleSaveQuote}
                disabled={!quoteText.trim() || savingQuote}
              >
                 {savingQuote ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.shareBtnText}>Paylaş</Text>}
              </TouchableOpacity>
           </View>
        </View>

        {/* Description */}
        {book.description && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeader}>AÇIKLAMA</Text>
            <Text style={styles.descText}>{book.description.replace(/<[^>]+>/g, '')}</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Sticky Bottom Bar for adding to library */}
      {!userBook && (
        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={[styles.bottomPrimaryBtn, saving && { opacity: 0.7 }]} 
            onPress={() => handleStatusChange('want_to_read')}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="plus" size={20} color="#fff" />
                <Text style={styles.bottomPrimaryBtnText}>Kitaplığa Ekle</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Note modal */}
      <Modal visible={showNoteModal} transparent animationType="slide" onRequestClose={() => setShowNoteModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowNoteModal(false)}>
            <Pressable style={[styles.modalSheet, { backgroundColor: '#FAF8F5' }]}>
              <View style={[styles.modalHandle, { backgroundColor: Colors.border }]} />
              <Text style={[styles.modalTitle, { color: Colors.primary }]}>📝 Not & İnceleme Ekle</Text>
              <TextInput
                style={[styles.noteInput, { backgroundColor: '#fff', color: colors.text, borderColor: Colors.border }]}
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Bu kitap sana ne hissettirdi?..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                autoFocus
              />
              <View style={styles.noteActions}>
                <TouchableOpacity style={styles.noteCancelBtn} onPress={() => setShowNoteModal(false)}>
                  <Text style={styles.noteCancelText}>İptal</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.noteSaveBtn} onPress={handleSaveNote}>
                  <Text style={styles.noteSaveText}>Kaydet</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Status modal */}
      <Modal visible={showStatusModal} transparent animationType="fade" onRequestClose={() => setShowStatusModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowStatusModal(false)}>
          <View style={[styles.modalSheet, { backgroundColor: '#FAF8F5' }]}>
            <View style={[styles.modalHandle, { backgroundColor: Colors.border }]} />
            <Text style={[styles.modalTitle, { color: Colors.primary, marginBottom: 20 }]}>Rafı Değiştir</Text>
            <View style={styles.statusOptions}>
              {ALL_STATUSES.map((status) => {
                const isSelected = userBook?.status === status;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      isSelected && styles.statusOptionSelected,
                    ]}
                    onPress={() => handleStatusChange(status)}
                    activeOpacity={0.8}
                  >
                    <Text style={{ fontSize: 20 }}>{STATUS_EMOJI[status]}</Text>
                    <Text style={[styles.statusOptionLabel, isSelected && { color: Colors.primary, fontFamily: 'Inter_700Bold' }]}>
                      {STATUS_LABELS[status]}
                    </Text>
                    {isSelected && <Feather name="check" size={20} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              })}
              
              {userBook && (
                <TouchableOpacity
                  style={[styles.statusOption, { borderColor: '#E74C3C', marginTop: 12 }]}
                  onPress={handleRemoveBook}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 20 }}>🗑️</Text>
                  <Text style={[styles.statusOptionLabel, { color: '#E74C3C', fontFamily: 'Inter_600SemiBold' }]}>
                    Kitaplıktan Kaldır
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 16, fontFamily: 'Inter_400Regular' },
  
  bottomBar: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#FAF8F5',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    borderTopWidth: 1,
    borderColor: '#E8E1D7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 10,
  },
  bottomPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
  },
  bottomPrimaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 10,
  },
  circleBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },

  heroSection: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 20,
    marginTop: 10,
    marginBottom: 24,
  },
  coverWrapper: {
    width: 130,
    height: 195,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  coverImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  heroInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#2C231F',
    marginBottom: 8,
    lineHeight: 28,
  },
  author: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#665A53',
    marginBottom: 12,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 16,
  },
  genreTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreTag: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: '#EBE3D5',
    borderRadius: 6,
  },
  genreTagText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: '#665A53',
  },

  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#E8E1D7',
    marginHorizontal: 24,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  dateCol: {
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 10,
    color: '#8A7B72',
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateValue: {
    fontSize: 12,
    color: '#2C231F',
    fontFamily: 'Inter_500Medium',
  },
  dateDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E8E1D7',
  },

  sectionContainer: {
    paddingHorizontal: 24,
    marginBottom: 28,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#2C231F',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  
  notesCard: {
    backgroundColor: '#F4EFE6',
    borderRadius: 12,
    padding: 20,
    minHeight: 120,
  },
  notesText: {
    fontSize: 15,
    color: '#2C231F',
    lineHeight: 24,
    fontFamily: 'Inter_400Regular',
    fontStyle: 'italic',
  },

  quotesCard: {
    backgroundColor: '#FAEDDF',
    borderRadius: 12,
    padding: 20,
  },
  quotesMark: {
    fontSize: 40,
    color: Colors.secondaryDark,
    opacity: 0.2,
    position: 'absolute',
    top: 10,
    left: 15,
    lineHeight: 40,
    fontFamily: 'Inter_700Bold',
  },
  quoteInput: {
    fontSize: 14,
    color: '#2C231F',
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
    fontStyle: 'italic',
    paddingLeft: 16,
    marginTop: 10,
    minHeight: 60,
  },
  shareBtn: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.secondaryDark,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginTop: 12,
  },
  shareBtnText: {
    color: '#fff',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },

  descText: {
    fontSize: 14,
    color: '#665A53',
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
  },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 44,
  },
  modalHandle: {
    width: 40, height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    marginBottom: 16,
  },
  
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    lineHeight: 24,
    fontFamily: 'Inter_400Regular',
    minHeight: 120,
    marginBottom: 20,
  },
  noteActions: { flexDirection: 'row', gap: 12 },
  noteCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  noteCancelText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: Colors.textSecondary },
  noteSaveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center' },
  noteSaveText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 },

  statusOptions: { gap: 12 },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E8E1D7',
  },
  statusOptionSelected: {
    backgroundColor: '#EBE3D5',
    borderColor: Colors.primaryLight,
  },
  statusOptionLabel: { flex: 1, fontSize: 15, color: '#665A53', fontFamily: 'Inter_500Medium' },
});
