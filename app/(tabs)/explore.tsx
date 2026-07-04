import React, { useState, useRef, useCallback, useEffect } from 'react';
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
import { Feather } from '@expo/vector-icons';

const GENRES = ['Kurgu', 'Klasikler', 'Romantik', 'Gizem', 'Bilim Kurgu', 'Kurgu Dışı'];
const INITIAL_SHOW = 6; // İlk gösterilecek kitap sayısı

export default function ExploreScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [trending, setTrending] = useState<Book[]>([]);
  const [classics, setClassics] = useState<Book[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [showAllClassics, setShowAllClassics] = useState(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const fetchInitialData = useCallback(async () => {
    try {
      const [tRes, cRes] = await Promise.all([
        searchBooksAll('bestsellers 2024', 0, 20),
        searchBooksAll('subject:classic literature', 0, 20),
      ]);
      if (isMounted.current) {
        setTrending(tRes.books);
        setClassics(cRes.books);
      }
    } catch (e) {
      console.warn('Google Books fetch error:', e);
    } finally {
      if (isMounted.current) {
        setLoadingInitial(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const doSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearched(false);
      setBooks([]);
      return;
    }
    setLoading(true); setBooks([]);
    try {
      const { books: results } = await searchBooksAll(searchQuery, 0, 20);
      setBooks(results);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setSearched(true); }
  }, []);

  const handleSearch = () => doSearch(query);

  // Grid kitap kartı
  const renderGridBook = (item: Book) => (
    <TouchableOpacity
      key={item.id}
      style={styles.gridItem}
      onPress={() => router.push(`/book/${item.google_books_id}`)}
      activeOpacity={0.85}
    >
      <View style={styles.gridCoverWrap}>
        {item.cover_url ? (
          <Image source={{ uri: item.cover_url }} style={styles.gridCover} />
        ) : (
          <View style={[styles.gridCover, { backgroundColor: Colors.primaryMuted }]} />
        )}
      </View>
      <Text style={[styles.gridTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
      <Text style={[styles.gridAuthor, { color: colors.textSecondary }]} numberOfLines={1}>
        {item.authors?.[0] || 'Bilinmeyen'}
      </Text>
    </TouchableOpacity>
  );

  // Bölüm render (ilk 6 + tümünü görüntüle)
  const renderSection = (
    title: string, 
    allBooks: Book[], 
    showAll: boolean, 
    setShowAll: (v: boolean) => void
  ) => {
    const displayBooks = showAll ? allBooks : allBooks.slice(0, INITIAL_SHOW);
    
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
          <TouchableOpacity onPress={() => setShowAll(!showAll)}>
            <Text style={[styles.seeAll, { color: Colors.primary }]}>
              {showAll ? 'KÜÇÜLT' : 'TÜMÜNÜ GÖRÜNTÜLE'}
            </Text>
          </TouchableOpacity>
        </View>

        {showAll ? (
          // Tümünü göster: Dikey grid
          <View style={styles.fullGrid}>
            {allBooks.map(renderGridBook)}
          </View>
        ) : (
          // İlk 6: Yatay carousel
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.carouselContainer}
          >
            {displayBooks.map(renderGridBook)}
          </ScrollView>
        )}
      </View>
    );
  };

  const renderSearchBookCard = ({ item }: { item: Book }) => (
    <TouchableOpacity 
      style={[styles.searchCard, { backgroundColor: colors.surfaceElevated }]}
      onPress={() => router.push(`/book/${item.google_books_id}`)}
      activeOpacity={0.85}
    >
      <View style={styles.searchCoverWrap}>
        {item.cover_url ? (
          <Image source={{ uri: item.cover_url }} style={styles.searchCover} />
        ) : (
          <View style={[styles.searchCover, { backgroundColor: Colors.primaryMuted }]} />
        )}
      </View>
      <View style={styles.searchInfo}>
        <Text style={[styles.searchTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.searchAuthor, { color: colors.textSecondary }]} numberOfLines={1}>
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
          <Feather name="search" size={20} color={colors.textSecondary} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Kitap, yazar veya ISBN ara..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (text === '') { setSearched(false); }
            }}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setSearched(false); }}>
              <Feather name="x-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Kategoriler */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genresRow}>
          {GENRES.map(g => (
            <TouchableOpacity 
              key={g} 
              style={[styles.genreChip, { backgroundColor: Colors.primarySurface }]}
              onPress={() => { setQuery(g); doSearch(g); }}
            >
              <Text style={[styles.genreText, { color: Colors.primary }]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* İçerik */}
        {!searched && !loading ? (
          <>
            {loadingInitial ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={Colors.primary} size="large" />
              </View>
            ) : (
              <View style={{ paddingBottom: 100 }}>
                {renderSection('Trend Olanlar 🔥', trending, showAllTrending, setShowAllTrending)}
                {renderSection('Klasikler 📚', classics, showAllClassics, setShowAllClassics)}
              </View>
            )}
          </>
        ) : loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <View style={[styles.section, { paddingBottom: 100 }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Arama Sonuçları</Text>
              <Text style={[styles.resultCount, { color: colors.textSecondary }]}>{books.length} sonuç</Text>
            </View>
            <FlatList
              data={books}
              keyExtractor={i => i.id}
              numColumns={3}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false} 
              columnWrapperStyle={styles.resultsGrid}
              renderItem={({ item }) => renderGridBook(item) as any}
              ListEmptyComponent={<Text style={{ color: colors.textSecondary, paddingHorizontal: 24 }}>Sonuç bulunamadı.</Text>}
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
    paddingTop: 55,
    paddingBottom: 20,
  },
  headerTitle: { 
    fontSize: 20, 
    letterSpacing: 0.5,
    fontFamily: 'Inter_700Bold',
  },

  scrollContent: { paddingTop: 8 },
  
  searchBox: {
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 26,
    gap: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 15 },

  genresRow: { paddingHorizontal: 24, gap: 10, marginBottom: 30 },
  genreChip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20 },
  genreText: { fontSize: 13, fontWeight: '600' },

  section: { marginBottom: 36 },
  sectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'baseline', 
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  seeAll: { fontSize: 11, fontFamily: 'Inter_700Bold', letterSpacing: 0.8 },
  resultCount: { fontSize: 13 },

  carouselContainer: {
    paddingHorizontal: 24,
    gap: 14,
  },

  /* Grid kitap kartı */
  gridItem: {
    width: 110,
    marginBottom: 16,
  },
  gridCoverWrap: {
    width: 110,
    height: 160,
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  gridCover: { width: '100%', height: '100%' },
  gridTitle: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  gridAuthor: { fontSize: 11, fontFamily: 'Inter_400Regular' },

  /* Tümünü görüntüle grid */
  fullGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    gap: 12,
  },

  resultsGrid: { gap: 12, paddingHorizontal: 24, marginBottom: 4 },

  /* Arama sonucu kartı */
  searchCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
  },
  searchCoverWrap: {
    width: 50,
    height: 75,
    borderRadius: 6,
    overflow: 'hidden',
  },
  searchCover: { width: '100%', height: '100%' },
  searchInfo: { flex: 1 },
  searchTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  searchAuthor: { fontSize: 11, fontFamily: 'Inter_400Regular' },

  loadingContainer: { flex: 1, alignItems: 'center', paddingTop: 60 },
});
