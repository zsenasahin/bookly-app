import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { searchBooksAll } from '@/lib/googleBooks';
import { Colors } from '@/constants/Colors';
import { Book } from '@/types';

const GENRES = ['Kurgu', 'Klasikler', 'Romantik', 'Gizem', 'Bilim Kurgu', 'Kurgu Dışı'];

export default function ExploreScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setLoading(true); setBooks([]);
    try {
      const { books: results } = await searchBooksAll(searchQuery, 0, 15);
      setBooks(results);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setSearched(true); }
  }, []);

  const handleSearch = () => doSearch(query);

  const renderBookCard = ({ item }: { item: Book }) => (
    <TouchableOpacity 
      style={[styles.bookCard, { backgroundColor: colors.surfaceElevated }]}
      onPress={() => router.push(`/book/${item.google_books_id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.coverWrapper}>
        {item.cover_url ? (
          <Image source={{ uri: item.cover_url }} style={styles.cover} />
        ) : (
          <View style={[styles.cover, { backgroundColor: Colors.primaryMuted }]} />
        )}
      </View>
      <View style={styles.bookInfo}>
        <Text style={[styles.bookTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.bookAuthor, { color: colors.textSecondary }]} numberOfLines={1}>
          {item.authors?.[0] || 'Bilinmeyen Yazar'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: Colors.primary }]}>Keşfet</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={{ fontSize: 16, color: colors.textSecondary }}>🔍</Text>
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Kitap, yazar veya ISBN ara"
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
        </View>

        {/* Filter & Sort */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionBtn, styles.filterBtn, { backgroundColor: Colors.primary }]}>
            <Text style={{ color: '#fff', fontSize: 14 }}>☷</Text>
            <Text style={[styles.actionBtnText, { color: '#fff' }]}>Filtrele</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.sortBtn, { borderColor: Colors.border }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>≡</Text>
            <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Sırala</Text>
          </TouchableOpacity>
        </View>

        {/* Genres */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genresRow}>
          {GENRES.map(g => (
            <TouchableOpacity key={g} style={[styles.genreChip, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.genreText, { color: colors.text }]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Content */}
        {!searched && !loading ? (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Popüler Kitaplar</Text>
                <TouchableOpacity><Text style={[styles.seeAll, { color: Colors.primary }]}>TÜMÜ</Text></TouchableOpacity>
              </View>
              {/* Minimal Empty / Placeholder Area */}
              <View style={styles.emptyState}>
                 <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Arama çubuğunu kullanarak yeni kitaplar keşfedin.</Text>
              </View>
            </View>
          </>
        ) : loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <View style={[styles.section, { paddingBottom: 100 }]}>
             <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Arama Sonuçları</Text>
              </View>
            <FlatList
              data={books}
              keyExtractor={i => i.id}
              numColumns={2}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false} // Since it's inside a ScrollView
              columnWrapperStyle={styles.resultsGrid}
              renderItem={renderBookCard}
              ListEmptyComponent={<Text style={{ color: colors.textSecondary }}>Sonuç bulunamadı.</Text>}
            />
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 26, fontFamily: 'PlayfairDisplay_700Bold', letterSpacing: -0.5 },

  scrollContent: { paddingTop: 8 },
  
  searchBox: {
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 12,
    gap: 12,
    marginBottom: 20,
  },
  searchInput: { flex: 1, fontSize: 14 },

  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 20,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
  },
  filterBtn: {},
  sortBtn: { borderWidth: 1 },
  actionBtnText: { fontSize: 13, fontWeight: '600' },

  genresRow: { paddingHorizontal: 24, gap: 10, marginBottom: 28 },
  genreChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  genreText: { fontSize: 13, fontWeight: '500' },

  section: { paddingHorizontal: 24, marginBottom: 36 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontFamily: 'PlayfairDisplay_600SemiBold', letterSpacing: -0.5 },
  seeAll: { fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },

  emptyState: {
    padding: 30,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center'
  },

  resultsGrid: { gap: 16, marginBottom: 16 },
  
  /* Minimal Book Card */
  bookCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
  },
  coverWrapper: {
    width: 50,
    height: 75,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cover: { width: '100%', height: '100%' },
  bookInfo: { flex: 1 },
  bookTitle: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  bookAuthor: { fontSize: 11 },

  loadingContainer: { flex: 1, alignItems: 'center', paddingTop: 60 },
});
