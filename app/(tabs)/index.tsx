import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Colors } from '@/constants/Colors';
import { UserBook, Post } from '@/types';

export default function HomeScreen() {
  const { user, profile } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [userBooks, setUserBooks] = useState<UserBook[]>([]);
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) return;
    
    // Kitapları çek
    const { data: booksData } = await supabase
      .from('user_books')
      .select('*, book:books(*)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (booksData) setUserBooks(booksData as UserBook[]);

    // Paylaşımları/Alıntıları çek
    const { data: postsData } = await supabase
      .from('posts')
      .select('*, user:profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(10);
    if (postsData) setFeedPosts(postsData as any[]);
    
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const currentlyReading = userBooks.filter((b) => b.status === 'reading');
  const firstName = profile?.full_name?.split(' ')[0] ?? 'Okuyucu';

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Günaydın' : now.getHours() < 18 ? 'İyi günler' : 'İyi akşamlar';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
    >
      {/* ── Header (Menü ve Avatar Kaldırıldı, Sadece Başlık) ── */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: Colors.primary }]}>Bookly</Text>
      </View>

      {/* ── Greeting ── */}
      <View style={styles.greetingSection}>
        <Text style={[styles.greetingTitle, { color: Colors.primary }]}>{greeting}, {firstName}</Text>
        <Text style={[styles.greetingSub, { color: colors.textSecondary }]}>Kitap köşeniz sizin için hazır.</Text>
      </View>

      {/* ── Currently Reading ── */}
      {currentlyReading.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: Colors.primary }]}>Şu An Okunuyor</Text>
            <TouchableOpacity><Text style={[styles.seeAll, { color: colors.textSecondary }]}>Tümü</Text></TouchableOpacity>
          </View>
          <TouchableOpacity 
            style={[styles.readingLargeCard, { backgroundColor: colors.surface, borderColor: Colors.borderLight }]}
            onPress={() => router.push(`/book/${currentlyReading[0].book!.google_books_id}`)}
            activeOpacity={0.9}
          >
            <View style={styles.largeCoverShadow}>
              {currentlyReading[0].book?.cover_url ? (
                <Image source={{ uri: currentlyReading[0].book.cover_url }} style={styles.largeCover} />
              ) : (
                <View style={[styles.largeCover, { backgroundColor: Colors.primaryDark }]} />
              )}
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Topluluk Akışı (Gerçek Veri) ── */}
      <View style={[styles.section, { paddingBottom: 100 }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: Colors.primary }]}>Topluluk Akışı</Text>
        </View>
        
        {feedPosts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ color: colors.textSecondary }}>Henüz bir paylaşım yok. İlk alıntıyı siz paylaşın!</Text>
          </View>
        ) : (
          feedPosts.map(post => (
            <View key={post.id} style={[styles.friendCard, { backgroundColor: colors.surface, borderColor: Colors.borderLight }]}>
              <View style={styles.friendHeader}>
                <View style={[styles.friendAvatar, { backgroundColor: Colors.surfaceElevated }]}>
                  <Text style={{ fontSize: 16 }}>{post.user?.full_name?.charAt(0) || 'U'}</Text>
                </View>
                <View>
                  <Text style={{ fontSize: 15 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{post.user?.full_name || 'Bilinmeyen Kullanıcı'}</Text>
                    <Text style={{ color: colors.textSecondary }}> bir alıntı paylaştı</Text>
                  </Text>
                </View>
              </View>
              
              <View style={[styles.quoteContainer, { backgroundColor: colors.background, borderColor: Colors.borderLight }]}>
                <Text style={[styles.quoteMarks, { color: Colors.border }]}>""</Text>
                <Text style={[styles.quoteText, { color: Colors.primary }]}>{post.content}</Text>
                {post.book_title && (
                  <Text style={[styles.quoteBook, { color: Colors.accentDark }]}>{post.book_title}</Text>
                )}
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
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
  headerTitle: {
    fontSize: 28,
    fontFamily: 'PlayfairDisplay_700Bold',
    letterSpacing: -0.5,
  },
  greetingSection: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  greetingTitle: {
    fontSize: 32,
    fontFamily: 'PlayfairDisplay_700Bold',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  greetingSub: { fontSize: 16 },

  section: { marginTop: 12, paddingHorizontal: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 },
  sectionTitle: { fontSize: 24, fontFamily: 'PlayfairDisplay_600SemiBold', letterSpacing: -0.3 },
  seeAll: { fontSize: 15, fontWeight: '500' },

  readingLargeCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  largeCoverShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  largeCover: { width: 220, height: 330, borderRadius: 12 },

  emptyState: { padding: 30, alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#ccc', borderRadius: 12 },

  friendCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    marginBottom: 16,
  },
  friendHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  friendAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  quoteContainer: {
    backgroundColor: '#FCFBF8',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  quoteMarks: { fontSize: 64, fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 60, height: 40, marginTop: -10, opacity: 0.3 },
  quoteText: {
    fontSize: 20,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 24,
  },
  quoteBook: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
});
