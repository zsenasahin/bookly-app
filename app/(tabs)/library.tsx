import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Colors } from '@/constants/Colors';
import { UserBook, ReadingStatus } from '@/types';

const FILTERS = [
  { label: 'Hepsi', value: 'all' },
  { label: 'Okunacaklar', value: 'want_to_read' },
  { label: 'Okunuyor', value: 'reading' },
  { label: 'Bitenler', value: 'completed' },
];

export default function LibraryScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [userBooks, setUserBooks] = useState<UserBook[]>([]);
  const [activeFilter, setActiveFilter] = useState<ReadingStatus | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const fetchBooks = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_books')
      .select('*, book:books(*)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (data) setUserBooks(data as UserBook[]);
  }, [user]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  const onRefresh = async () => { setRefreshing(true); await fetchBooks(); setRefreshing(false); };

  const filteredBooks = userBooks.filter((ub) =>
    activeFilter === 'all' ? true : ub.status === activeFilter
  );

  const renderBookItem = ({ item }: { item: UserBook }) => {
    if (!item.book) return null;
    const isCompleted = item.status === 'completed';
    const isReading = item.status === 'reading';

    return (
      <TouchableOpacity 
        style={styles.bookOnShelf}
        onPress={() => router.push(`/book/${item.book!.google_books_id}`)}
        activeOpacity={0.8}
      >
        <View style={styles.coverWrapper}>
          {item.book.cover_url ? (
            <Image source={{ uri: item.book.cover_url }} style={styles.cover} />
          ) : (
            <View style={[styles.cover, { backgroundColor: Colors.primaryMuted }]} />
          )}
          
          {isCompleted && (
            <View style={[styles.badgeCompleted, { backgroundColor: Colors.primary }]}>
              <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>
            </View>
          )}
          {isReading && (
            <View style={[styles.badgeReading, { backgroundColor: Colors.overlay }]}>
              <Text style={styles.badgeReadingText}>%</Text>
            </View>
          )}
        </View>

        <View style={styles.bookInfo}>
          <Text style={[styles.bookTitle, { color: colors.text }]} numberOfLines={1}>{item.book.title}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: Colors.primary }]}>Kitaplık</Text>
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.value;
            return (
              <TouchableOpacity
                key={f.value}
                style={[
                  styles.filterChip,
                  { backgroundColor: isActive ? Colors.primary : colors.surfaceElevated }
                ]}
                onPress={() => setActiveFilter(f.value as any)}
              >
                <Text style={[
                  styles.filterText,
                  { color: isActive ? '#fff' : colors.textSecondary }
                ]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Bookshelf Grid */}
      <FlatList
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={[styles.shelfRow, { borderBottomColor: Colors.border }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        renderItem={renderBookItem}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Bu rafta henüz kitap yok.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingBottom: 24,
  },
  headerTitle: { fontSize: 26, fontFamily: 'PlayfairDisplay_700Bold', letterSpacing: -0.5 },

  filterContainer: { marginBottom: 24 },
  filterRow: { paddingHorizontal: 24, gap: 10 },
  filterChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  filterText: { fontSize: 13, fontWeight: '600' },

  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  
  /* Bookshelf styles */
  shelfRow: {
    justifyContent: 'flex-start',
    gap: 16,
    paddingBottom: 2, // Space between book bottom and shelf line
    borderBottomWidth: 8, // Thicker shelf line (wooden/gray shelf effect)
    marginBottom: 40, // Space between shelves
  },
  bookOnShelf: {
    width: '30%',
    alignItems: 'center',
    justifyContent: 'flex-end', // Aligns books to the bottom of the shelf
  },
  coverWrapper: {
    width: '100%',
    aspectRatio: 2 / 3.1,
    borderRadius: 4, // Books usually have sharp or slightly rounded edges, not extreme
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
    backgroundColor: '#fff',
  },
  cover: { width: '100%', height: '100%' },
  
  badgeCompleted: {
    position: 'absolute', top: 6, right: 6,
    width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#fff'
  },
  badgeReading: {
    position: 'absolute', bottom: 4, right: 4,
    paddingVertical: 2, paddingHorizontal: 4,
    borderRadius: 4,
  },
  badgeReadingText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  
  bookInfo: { marginTop: 12, width: '100%', alignItems: 'center' },
  bookTitle: { fontSize: 11, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },

  emptyState: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 15 },
});
