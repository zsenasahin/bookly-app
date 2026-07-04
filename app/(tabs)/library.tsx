import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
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
import { UserBook } from '@/types';
import { Feather, Ionicons } from '@expo/vector-icons';

export default function LibraryScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [userBooks, setUserBooks] = useState<UserBook[]>([]);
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

  const reading = userBooks.filter(b => b.status === 'reading');
  const wantToRead = userBooks.filter(b => b.status === 'want_to_read');
  const completed = userBooks.filter(b => b.status === 'completed');
  const abandoned = userBooks.filter(b => b.status === 'abandoned');

  const renderShelf = (title: string, icon: any, books: UserBook[], countLabel: string) => {
    return (
      <View style={styles.shelfContainer}>
        <View style={styles.shelfHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Feather name={icon} size={20} color={colors.textSecondary} />
            <Text style={[styles.shelfTitle, { color: colors.text }]}>{title}</Text>
          </View>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={[styles.shelfCount, { color: colors.textSecondary }]}>{books.length} {countLabel}</Text>
            <Feather name="chevron-right" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.shelfScrollContent}
        >
          {books.length === 0 ? (
            <View style={styles.emptyBookPlaceholder}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Bu raf boş</Text>
            </View>
          ) : (
            books.map((item) => (
              <TouchableOpacity 
                key={item.id}
                style={styles.bookWrapper}
                onPress={() => router.push(`/book/${item.book!.google_books_id}`)}
                activeOpacity={0.9}
              >
                <View style={styles.bookCoverContainer}>
                  {item.book?.cover_url ? (
                    <Image source={{ uri: item.book.cover_url }} style={styles.bookCover} />
                  ) : (
                    <View style={[styles.bookCover, { backgroundColor: Colors.primaryMuted }]} />
                  )}
                  {/* Subtle highlight effect on book cover */}
                  <View style={styles.bookCoverHighlight} />
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {/* The Physical Wood-like Shelf */}
        <View style={styles.physicalShelf}>
          <View style={styles.shelfTopEdge} />
          <View style={styles.shelfFrontEdge} />
          {/* Subtle shadow underneath shelf */}
          <View style={styles.shelfShadow} />
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F2EBE3' }]}>
      {/* Clean Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Feather name="book-open" size={16} color={Colors.primary} style={{ marginBottom: 4 }} />
          <Text style={[styles.headerTitle, { color: Colors.primary }]}>Kitaplığım</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Plant Decoration Placeholder */}
        <View style={styles.decorationContainer}>
           <Text style={{ fontSize: 24, opacity: 0.2 }}>🪴</Text>
        </View>

        {renderShelf('OKUNANLAR', 'book', completed, 'kitap')}
        {renderShelf('OKUNACAKLAR', 'bookmark', wantToRead, 'kitap')}
        {renderShelf('ŞU AN OKUNANLAR', 'book-open', reading, 'kitap')}
        {renderShelf('YARIM BIRAKILANLAR', 'x-circle', abandoned, 'kitap')}

        <View style={styles.bottomDecoration}>
          <Text style={{ fontSize: 40, opacity: 0.2 }}>📚</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 20,
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    letterSpacing: 0.5,
    fontFamily: 'Inter_700Bold',
  },

  decorationContainer: {
    alignItems: 'flex-start',
    paddingHorizontal: 30,
    marginBottom: -10,
  },
  bottomDecoration: {
    alignItems: 'center',
    marginTop: 40,
  },

  shelfContainer: {
    marginBottom: 35,
  },
  shelfHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  shelfTitle: {
    fontSize: 14,
    letterSpacing: 1,
    fontFamily: 'Inter_600SemiBold',
  },
  shelfCount: {
    fontSize: 12,
  },
  
  shelfScrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 2, // So book bottom touches the shelf
    gap: 16,
    alignItems: 'flex-end', // Books stand on bottom
    minHeight: 120,
  },
  
  bookWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  bookCoverContainer: {
    width: 80,
    height: 120,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  bookCover: {
    width: '100%',
    height: '100%',
  },
  bookCoverHighlight: {
    ...StyleSheet.absoluteFillObject,
    borderLeftWidth: 1.5,
    borderLeftColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4,
  },

  emptyBookPlaceholder: {
    width: 80,
    height: 120,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    borderStyle: 'dashed',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Physical Shelf Styling */
  physicalShelf: {
    paddingHorizontal: 0,
    marginTop: 0,
  },
  shelfTopEdge: {
    height: 6,
    backgroundColor: '#D1BC9F', // Wood base color
  },
  shelfFrontEdge: {
    height: 10,
    backgroundColor: '#C2AA8A', // Darker wood edge
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  shelfShadow: {
    height: 20,
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
  },
});
