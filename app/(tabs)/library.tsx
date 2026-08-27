import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Image,
  ScrollView,
  Animated,
  Dimensions,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useCoinFx } from '@/context/CoinFxContext';
import { Colors } from '@/constants/Colors';
import { UserBook } from '@/types';
import { deleteUserBook, fetchUserBooks, updateUserBook } from '@/lib/libraryDb';
import { coinDeltaForLibraryChange } from '@/lib/coins';
import { Feather } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const BOOK_W = 72;
const BOOK_H = 112;

// ────────────────────────────────────────────
// Animated Book spine that flips open on tap
// ────────────────────────────────────────────
function BookItem({
  item,
  onPress,
  delay = 0,
}: {
  item: UserBook;
  onPress: () => void;
  delay?: number;
}) {
  const enterAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 400,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.12, duration: 120, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start(() => onPress());
  };

  // Generate a deterministic warm color from book id for books without cover
  const colorPalette = [
    '#8B6F47', '#A0785A', '#6B4F3A', '#C4A882', '#7A5C3E',
    '#956B3A', '#B8860B', '#8B7355', '#D2B48C', '#A0522D',
  ];
  const colorIndex = item.id.charCodeAt(0) % colorPalette.length;
  const spineColor = colorPalette[colorIndex];

  return (
    <Animated.View
      style={{
        opacity: enterAnim,
        transform: [
          { scale: scaleAnim },
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }}
    >
      <TouchableOpacity
        style={styles.bookWrapper}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        {/* Book spine / cover */}
        <View style={[styles.bookContainer, { backgroundColor: spineColor }]}>
          {item.book?.cover_url ? (
            <Image source={{ uri: item.book.cover_url }} style={styles.bookCover} />
          ) : (
            <View style={[styles.bookCover, { backgroundColor: spineColor, padding: 4 }]}>
              {/* Spine title */}
              <Text
                style={styles.spineTitle}
                numberOfLines={6}
              >
                {item.book?.title}
              </Text>
            </View>
          )}
          {/* Spine glossy edge */}
          <View style={styles.spineGloss} />
          {/* Page edge on right */}
          <View style={styles.pageEdge} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ────────────────────────────────────────────
// Bookshelf row component
// ────────────────────────────────────────────
function Shelf({
  title,
  emoji,
  books,
  onBookPress,
  accentColor,
}: {
  title: string;
  emoji: string;
  books: UserBook[];
  onBookPress: (b: UserBook) => void;
  accentColor: string;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <View style={styles.shelfWrapper}>
      {/* Shelf label */}
      <TouchableOpacity
        style={styles.shelfLabelRow}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <Text style={styles.shelfEmoji}>{emoji}</Text>
        <Text style={[styles.shelfLabel, { color: accentColor }]}>{title}</Text>
        <Text style={styles.shelfBookCount}>{books.length}</Text>
        <Feather
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#8B7355"
          style={{ marginLeft: 4 }}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.shelfOuter}>
          {/* Books area */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.shelfScrollContent}
          >
            {books.length === 0 ? (
              <View style={styles.emptySlot}>
                <Feather name="book" size={20} color="rgba(139,115,85,0.3)" />
                <Text style={styles.emptySlotText}>Bu raf boş</Text>
              </View>
            ) : (
              books.map((b, i) => (
                <BookItem
                  key={b.id}
                  item={b}
                  onPress={() => onBookPress(b)}
                  delay={i * 60}
                />
              ))
            )}
          </ScrollView>

          {/* Wooden shelf planks */}
          <View style={styles.shelfPlankTop} />
          <View style={styles.shelfPlankFront} />
          <View style={styles.shelfShadow} />
        </View>
      )}
    </View>
  );
}

// ────────────────────────────────────────────
// Book Detail Modal (full-screen pull-out)
// ────────────────────────────────────────────
function BookDetailModal({
  book,
  onClose,
  onNavigate,
  onStatusChange,
  onDelete,
}: {
  book: UserBook | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (id: string) => void;
}) {
  const slideAnim = useRef(new Animated.Value(height)).current;

  useEffect(() => {
    if (book) {
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }).start();
    }
  }, [book]);

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: height,
      duration: 300,
      useNativeDriver: true,
    }).start(onClose);
  };

  if (!book) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={handleClose} />
      <Animated.View style={[styles.modalSheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.modalHandle} />

        <View style={styles.modalBookRow}>
          <View style={styles.modalCoverShadow}>
            {book.book?.cover_url ? (
              <Image source={{ uri: book.book.cover_url }} style={styles.modalCover} />
            ) : (
              <View style={[styles.modalCover, { backgroundColor: '#8B7355', alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: '#fff', fontSize: 11, textAlign: 'center', padding: 8 }}>
                  {book.book?.title}
                </Text>
              </View>
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.modalTitle} numberOfLines={3}>
              {book.book?.title}
            </Text>
            <Text style={styles.modalAuthor} numberOfLines={1}>
              {book.book?.authors?.[0] || 'Bilinmeyen Yazar'}
            </Text>
            <Text style={styles.modalPages}>
              {book.book?.page_count ? `${book.book.page_count} sayfa` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.modalPrimaryBtn}
            onPress={() => {
              handleClose();
              setTimeout(() => onNavigate(book.book!.google_books_id), 350);
            }}
          >
            <Feather name="book-open" size={18} color="#FAF8F5" />
            <Text style={styles.modalPrimaryBtnText}>Kitap Sayfasına Git</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.modalSecondaryBtn}
            onPress={() => {
              onStatusChange(book.id, 'completed');
              handleClose();
            }}
          >
            <Feather name="check-circle" size={18} color={Colors.primary} />
            <Text style={styles.modalSecondaryBtnText}>Tamamladım</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modalSecondaryBtn, { borderColor: '#E74C3C', marginTop: 4 }]}
            onPress={() => {
              Alert.alert('Emin misiniz?', 'Bu kitabı kitaplığınızdan kaldırmak istediğinize emin misiniz?', [
                { text: 'İptal', style: 'cancel' },
                { 
                  text: 'Kaldır', 
                  style: 'destructive',
                  onPress: () => {
                    onDelete(book.id);
                    handleClose();
                  }
                }
              ]);
            }}
          >
            <Feather name="trash-2" size={18} color="#E74C3C" />
            <Text style={[styles.modalSecondaryBtnText, { color: '#E74C3C' }]}>Kitaplıktan Kaldır</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ────────────────────────────────────────────
// Main Screen
// ────────────────────────────────────────────
export default function LibraryScreen() {
  const { user, isGuest, refreshProfile } = useAuth();
  const { play } = useCoinFx();
  const router = useRouter();

  const [userBooks, setUserBooks] = useState<UserBook[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBook, setSelectedBook] = useState<UserBook | null>(null);
  const headerFade = useRef(new Animated.Value(0)).current;

  const fetchBooks = useCallback(async () => {
    if (!user || isGuest) return;
    try {
      const data = await fetchUserBooks(user.id);
      setUserBooks(data);
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Kitaplık yüklenemedi.');
    }
  }, [user, isGuest]);

  useEffect(() => {
    fetchBooks();
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start();
  }, [fetchBooks]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBooks();
    setRefreshing(false);
  };

  const handleStatusChange = async (userBookId: string, newStatus: string) => {
    try {
      await updateUserBook(userBookId, {
        status: newStatus as UserBook['status'],
        ...(newStatus === 'completed' ? { finished_at: new Date().toISOString() } : {}),
      });
      const delta = coinDeltaForLibraryChange(false, newStatus as UserBook['status']);
      if (delta) play(delta);
      await refreshProfile();
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
    await fetchBooks();
  };

  const handleDeleteBook = async (userBookId: string) => {
    try {
      await deleteUserBook(userBookId);
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
    await fetchBooks();
  };

  const reading = userBooks.filter(b => b.status === 'reading');
  const wantToRead = userBooks.filter(b => b.status === 'want_to_read');
  const completed = userBooks.filter(b => b.status === 'completed');
  const abandoned = userBooks.filter(b => b.status === 'abandoned');

  if (isGuest) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }]}>
        <Text style={{ fontSize: 48, marginBottom: 20 }}>📚</Text>
        <Text style={{ fontSize: 20, fontWeight: '700', color: '#3E3222', textAlign: 'center', marginBottom: 12 }}>
          Kitaplığın Seni Bekliyor
        </Text>
        <Text style={{ fontSize: 15, color: '#7A6B5D', textAlign: 'center', lineHeight: 22, marginBottom: 28 }}>
          Kitaplığını oluşturmak ve kitap eklemek için üye olman gerekiyor.
        </Text>
        <TouchableOpacity
          style={styles.joinBtn}
          onPress={() => router.replace('/(auth)')}
        >
          <Text style={styles.joinBtnText}>Üye Ol / Giriş Yap</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerFade }]}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Kitaplığım</Text>
          <Text style={styles.headerSubtitle}>{userBooks.length} kitap</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(tabs)/explore')}
        >
          <Feather name="plus" size={20} color="#FAF8F5" />
        </TouchableOpacity>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.secondary} />
        }
      >
        {/* Decorative wallpaper top */}
        <View style={styles.wallpaper}>
          <Text style={styles.wallpaperText}>🪴</Text>
        </View>

        <Shelf
          title="ŞUAN OKUNANLAR"
          emoji="📖"
          books={reading}
          onBookPress={setSelectedBook}
          accentColor={Colors.accent}
        />
        <Shelf
          title="OKUNACAKLAR"
          emoji="🔖"
          books={wantToRead}
          onBookPress={setSelectedBook}
          accentColor={Colors.secondary}
        />
        <Shelf
          title="TAMAMLANANLAR"
          emoji="✅"
          books={completed}
          onBookPress={setSelectedBook}
          accentColor={Colors.primary}
        />
        <Shelf
          title="YARIM BIRAKILANLAR"
          emoji="⏸"
          books={abandoned}
          onBookPress={setSelectedBook}
          accentColor="#8C7A6B"
        />

        <View style={{ height: 120 }} />
      </ScrollView>

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onNavigate={(id) => router.push(`/book/${id}`)}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteBook}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EDE8DF' },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 58,
    paddingBottom: 16,
    backgroundColor: '#EDE8DF',
  },
  headerContent: {},
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#3E3222',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#8B7355',
    marginTop: 2,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Scroll ──
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 20 },

  // ── Wallpaper decoration ──
  wallpaper: {
    alignItems: 'flex-end',
    paddingHorizontal: 28,
    paddingBottom: 8,
    opacity: 0.35,
  },
  wallpaperText: { fontSize: 32 },

  // ── Shelf ──
  shelfWrapper: { marginBottom: 8 },
  shelfLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
    gap: 8,
  },
  shelfEmoji: { fontSize: 16 },
  shelfLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    flex: 1,
  },
  shelfBookCount: {
    fontSize: 12,
    color: '#B0A396',
    fontWeight: '600',
  },

  shelfOuter: {},
  shelfScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 0,
    gap: 12,
    alignItems: 'flex-end',
    minHeight: BOOK_H + 4,
  },

  // Wooden shelf planks
  shelfPlankTop: {
    height: 8,
    backgroundColor: '#C9A87C',
    shadowColor: '#3E3222',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  shelfPlankFront: {
    height: 14,
    backgroundColor: '#B8976A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  shelfShadow: {
    height: 20,
    backgroundColor: '#EDE8DF',
  },

  // ── Book ──
  bookWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: -3, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  bookContainer: {
    width: BOOK_W,
    height: BOOK_H,
    borderRadius: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  bookCover: {
    width: '100%',
    height: '100%',
  },
  spineTitle: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    lineHeight: 12,
    writingDirection: 'ltr',
  },
  spineGloss: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  pageEdge: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: 'rgba(245,235,215,0.6)',
  },

  // ── Empty slot ──
  emptySlot: {
    width: BOOK_W,
    height: BOOK_H,
    borderWidth: 1.5,
    borderColor: 'rgba(139,115,85,0.25)',
    borderStyle: 'dashed',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptySlotText: {
    fontSize: 10,
    color: 'rgba(139,115,85,0.4)',
    textAlign: 'center',
  },

  // ── Guest ──
  joinBtn: {
    backgroundColor: Colors.secondary,
    paddingVertical: 16,
    paddingHorizontal: 36,
    borderRadius: 16,
  },
  joinBtnText: {
    color: '#FAF8F5',
    fontSize: 16,
    fontWeight: '700',
  },

  // ── Modal ──
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(30,20,10,0.55)',
  },
  modalSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FAF8F5',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 48,
    paddingTop: 16,
  },
  modalHandle: {
    width: 44,
    height: 4,
    backgroundColor: '#D9D2C5',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  modalBookRow: {
    flexDirection: 'row',
    gap: 18,
    marginBottom: 28,
  },
  modalCoverShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  modalCover: {
    width: 90,
    height: 136,
    borderRadius: 6,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3E3222',
    lineHeight: 24,
    marginBottom: 6,
  },
  modalAuthor: {
    fontSize: 14,
    color: '#7A6B5D',
    marginBottom: 4,
  },
  modalPages: {
    fontSize: 13,
    color: '#B0A396',
  },
  modalActions: {
    gap: 12,
  },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.secondary,
    paddingVertical: 16,
    borderRadius: 14,
  },
  modalPrimaryBtnText: {
    color: '#FAF8F5',
    fontSize: 16,
    fontWeight: '700',
  },
  modalSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primarySurface,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalSecondaryBtnText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
