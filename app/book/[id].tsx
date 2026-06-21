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
  STATUS_COLORS,
  STATUS_EMOJI,
  UserBook,
} from '@/types';

const ALL_STATUSES: ReadingStatus[] = ['want_to_read', 'reading', 'completed', 'abandoned'];

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [book, setBook] = useState<Book | null>(null);
  const [userBook, setUserBook] = useState<UserBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteText, setNoteText] = useState('');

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
    await supabase.from('books').upsert({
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
  };

  const handleStatusChange = async (status: ReadingStatus) => {
    if (!book || !user) return;
    setSaving(true);
    setShowStatusModal(false);
    await saveBookToDb(book);
    if (userBook) {
      const { data } = await supabase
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
      if (data) setUserBook(data);
    } else {
      const { data } = await supabase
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
      if (data) setUserBook(data);
    }
    setSaving(false);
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

  const handleRemoveFromLibrary = () => {
    Alert.alert('Kütüphaneden Kaldır', 'Bu kitabı kaldırmak istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: async () => {
          if (!userBook) return;
          await supabase.from('user_books').delete().eq('id', userBook.id);
          setUserBook(null);
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!book) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Kitap bulunamadı</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 14, fontWeight: '600' }}>← Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const placeholderColors = ['#2D5A3D', '#7A2535', '#B8792A', '#6B4F3A'];
  const coverBg = placeholderColors[book.title.charCodeAt(0) % placeholderColors.length];

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={[styles.backText, { color: Colors.primary }]}>← Geri</Text>
        </TouchableOpacity>

        {/* Hero — cover + info */}
        <View style={styles.hero}>
          <View style={styles.coverWrapper}>
            {book.cover_url ? (
              <Image source={{ uri: book.cover_url }} style={styles.cover} resizeMode="cover" />
            ) : (
              <View style={[styles.coverPlaceholder, { backgroundColor: coverBg }]}>
                <Text style={styles.coverPlaceholderLetter}>{book.title.charAt(0)}</Text>
              </View>
            )}
          </View>

          <View style={styles.heroInfo}>
            <Text style={[styles.bookTitle, { color: colors.text }]}>{book.title}</Text>
            {book.authors.length > 0 && (
              <Text style={[styles.bookAuthor, { color: Colors.primary }]}>
                {book.authors.join(', ')}
              </Text>
            )}
            <View style={styles.metaRow}>
              {book.page_count && (
                <View style={[styles.metaBadge, { backgroundColor: Colors.primarySurface }]}>
                  <Text style={[styles.metaText, { color: Colors.primary }]}>
                    📄 {book.page_count} sayfa
                  </Text>
                </View>
              )}
              {book.published_date && (
                <View style={[styles.metaBadge, { backgroundColor: Colors.accentSurface }]}>
                  <Text style={[styles.metaText, { color: Colors.accent }]}>
                    🗓 {book.published_date.slice(0, 4)}
                  </Text>
                </View>
              )}
              {book.language && (
                <View style={[styles.metaBadge, { backgroundColor: Colors.surfaceElevated }]}>
                  <Text style={[styles.metaText, { color: Colors.textSecondary }]}>
                    🌐 {book.language.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Category chips */}
        {book.categories && book.categories.length > 0 && (
          <View style={styles.categoriesRow}>
            {book.categories.slice(0, 4).map((cat, i) => (
              <View key={i} style={[styles.categoryBadge, { backgroundColor: Colors.accentSurface, borderColor: Colors.border }]}>
                <Text style={[styles.categoryBadgeText, { color: Colors.accentDark }]}>{cat}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Library status */}
        <View style={styles.actionSection}>
          {userBook ? (
            <View style={styles.statusActions}>
              <View
                style={[
                  styles.currentStatus,
                  { backgroundColor: STATUS_COLORS[userBook.status] + '18', borderColor: STATUS_COLORS[userBook.status] + '60' },
                ]}
              >
                <Text style={{ fontSize: 20 }}>{STATUS_EMOJI[userBook.status]}</Text>
                <Text style={[styles.currentStatusLabel, { color: STATUS_COLORS[userBook.status] }]}>
                  {STATUS_LABELS[userBook.status]}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.changeStatusBtn, { backgroundColor: Colors.primarySurface, borderColor: Colors.border }]}
                onPress={() => setShowStatusModal(true)}
              >
                <Text style={[styles.changeStatusText, { color: Colors.primary }]}>Durumu Değiştir</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleRemoveFromLibrary}>
                <Text style={[styles.removeText, { color: Colors.secondary }]}>Kütüphaneden Kaldır</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: Colors.primary }]}
              onPress={() => setShowStatusModal(true)}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.addBtnText}>+ Kütüphaneye Ekle</Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Synopsis */}
        {book.description && (
          <View style={[styles.section, { borderTopColor: Colors.borderLight }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Hakkında</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {book.description.replace(/<[^>]*>/g, '')}
            </Text>
          </View>
        )}

        {/* Publisher info */}
        {book.publisher && (
          <View style={[styles.section, { borderTopColor: Colors.borderLight }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Yayın Bilgileri</Text>
            <View style={[styles.infoBox, { backgroundColor: colors.surface, borderColor: Colors.border }]}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Yayınevi</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{book.publisher}</Text>
              </View>
              {book.isbn && (
                <View style={[styles.infoRow, { borderTopWidth: 1, borderTopColor: Colors.borderLight }]}>
                  <Text style={[styles.infoLabel, { color: colors.textMuted }]}>ISBN</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{book.isbn}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Notes */}
        {userBook && (
          <View style={[styles.section, { borderTopColor: Colors.borderLight }]}>
            <View style={styles.noteHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>📝 Notlarım</Text>
              <TouchableOpacity
                onPress={() => { setNoteText(userBook.notes ?? ''); setShowNoteModal(true); }}
              >
                <Text style={[styles.editNote, { color: Colors.primary }]}>
                  {userBook.notes ? 'Düzenle' : '+ Not Ekle'}
                </Text>
              </TouchableOpacity>
            </View>
            {userBook.notes ? (
              <View style={[styles.noteBox, { backgroundColor: Colors.accentSurface, borderColor: Colors.border }]}>
                <Text style={[styles.noteText, { color: colors.text }]}>{userBook.notes}</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.addNoteBtn, { borderColor: Colors.border }]}
                onPress={() => { setNoteText(''); setShowNoteModal(true); }}
              >
                <Text style={[styles.addNoteBtnText, { color: colors.textMuted }]}>
                  Bu kitap hakkında düşüncelerinizi yazın...
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={{ height: 56 }} />
      </ScrollView>

      {/* Note modal */}
      <Modal
        visible={showNoteModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNoteModal(false)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowNoteModal(false)}>
            <Pressable style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
              <View style={[styles.modalHandle, { backgroundColor: Colors.border }]} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>📝 Not Ekle</Text>
              <TextInput
                style={[styles.noteInput, { backgroundColor: Colors.surfaceElevated, color: colors.text, borderColor: Colors.border }]}
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Kitap hakkında düşüncelerinizi yazın..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                autoFocus
              />
              <View style={styles.noteActions}>
                <TouchableOpacity
                  style={[styles.noteCancelBtn, { borderColor: Colors.border }]}
                  onPress={() => setShowNoteModal(false)}
                >
                  <Text style={[styles.noteCancelText, { color: colors.textSecondary }]}>İptal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.noteSaveBtn, { backgroundColor: Colors.primary }]}
                  onPress={handleSaveNote}
                >
                  <Text style={styles.noteSaveText}>Kaydet</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Status modal */}
      <Modal
        visible={showStatusModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStatusModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowStatusModal(false)}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={[styles.modalHandle, { backgroundColor: Colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Okuma Durumu</Text>
            <View style={styles.statusOptions}>
              {ALL_STATUSES.map((status) => {
                const isSelected = userBook?.status === status;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      {
                        backgroundColor: isSelected
                          ? STATUS_COLORS[status] + '18'
                          : Colors.surfaceElevated,
                        borderColor: isSelected ? STATUS_COLORS[status] : Colors.border,
                      },
                    ]}
                    onPress={() => handleStatusChange(status)}
                    activeOpacity={0.8}
                  >
                    <Text style={{ fontSize: 22 }}>{STATUS_EMOJI[status]}</Text>
                    <Text
                      style={[
                        styles.statusOptionLabel,
                        { color: isSelected ? STATUS_COLORS[status] : colors.text },
                      ]}
                    >
                      {STATUS_LABELS[status]}
                    </Text>
                    {isSelected && (
                      <Text style={{ color: STATUS_COLORS[status], fontSize: 18 }}>✓</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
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
  errorText: { fontSize: 16, fontFamily: 'PlayfairDisplay_400Regular' },
  backBtn: { paddingHorizontal: 22, paddingTop: 62, paddingBottom: 14 },
  backText: { fontSize: 16, fontWeight: '600' },

  // Hero
  hero: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  coverWrapper: {
    width: 118,
    height: 176,
    borderRadius: 14,
    overflow: 'hidden',
    flexShrink: 0,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  cover: { width: '100%', height: '100%' },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholderLetter: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 52,
    fontFamily: 'PlayfairDisplay_700Bold',
  },
  heroInfo: { flex: 1, paddingTop: 4, gap: 8 },
  bookTitle: {
    fontSize: 19,
    fontFamily: 'PlayfairDisplay_700Bold',
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  bookAuthor: { fontSize: 14, fontWeight: '600' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  metaBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  metaText: { fontSize: 11, fontWeight: '600' },

  // Categories
  categoriesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 22,
    marginBottom: 8,
  },
  categoryBadge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryBadgeText: { fontSize: 11, fontWeight: '600' },

  // Action
  actionSection: { paddingHorizontal: 22, marginTop: 16, marginBottom: 4 },
  addBtn: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  statusActions: { gap: 12 },
  currentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  currentStatusLabel: { fontSize: 15, fontWeight: '700' },
  changeStatusBtn: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  changeStatusText: { fontSize: 14, fontWeight: '600' },
  removeText: { textAlign: 'center', fontSize: 13, fontWeight: '500', paddingVertical: 4 },

  // Section
  section: {
    marginTop: 24,
    paddingTop: 24,
    paddingHorizontal: 22,
    borderTopWidth: 1,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'PlayfairDisplay_600SemiBold',
  },
  description: { fontSize: 14, lineHeight: 24 },
  infoBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },

  // Notes
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editNote: { fontSize: 13, fontWeight: '600' },
  noteBox: { padding: 16, borderRadius: 14, borderWidth: 1 },
  noteText: { fontSize: 14, lineHeight: 22 },
  addNoteBtn: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  addNoteBtnText: { fontSize: 14 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(28,25,23,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 44,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_600SemiBold',
    textAlign: 'center',
  },
  statusOptions: { gap: 10 },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  statusOptionLabel: { flex: 1, fontSize: 15, fontWeight: '600' },

  // Note input
  noteInput: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    lineHeight: 22,
    minHeight: 120,
  },
  noteActions: { flexDirection: 'row', gap: 10 },
  noteCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  noteCancelText: { fontWeight: '600', fontSize: 14 },
  noteSaveBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  noteSaveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
