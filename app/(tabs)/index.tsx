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
import { Feather } from '@expo/vector-icons';

export default function HomeScreen() {
  const { user, profile } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [userBooks, setUserBooks] = useState<UserBook[]>([]);
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [savedPosts, setSavedPosts] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});

  const fetchData = useCallback(async () => {
    if (!user) return;
    
    // Kitapları çek
    const { data: booksData } = await supabase
      .from('user_books')
      .select('*, book:books(*)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (booksData) setUserBooks(booksData as UserBook[]);

    // Fetch user's followings
    const { data: followings } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', user.id);
    const followingIds = followings ? followings.map(f => f.following_id) : [];
    const feedUserIds = [user.id, ...followingIds];

    // Paylaşımları çek
    const { data: postsData } = await supabase
      .from('posts')
      .select('*, user:profiles(full_name, username)')
      .in('user_id', feedUserIds)
      .order('created_at', { ascending: false })
      .limit(20);
    if (postsData) setFeedPosts(postsData as any[]);

    // Beğeni durumlarını çek
    const { data: myLikes } = await supabase
      .from('post_likes')
      .select('post_id')
      .eq('user_id', user.id);
    if (myLikes) {
      setLikedPosts(new Set(myLikes.map(l => l.post_id)));
    }

    // Kayıt durumlarını çek
    const { data: mySaves } = await supabase
      .from('post_saves')
      .select('post_id')
      .eq('user_id', user.id);
    if (mySaves) {
      setSavedPosts(new Set(mySaves.map(s => s.post_id)));
    }

    // Beğeni sayılarını çek
    if (postsData) {
      const counts: Record<string, number> = {};
      const cCounts: Record<string, number> = {};
      for (const post of postsData) {
        const { count: likeCount } = await supabase
          .from('post_likes')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', post.id);
        counts[post.id] = likeCount || 0;

        const { count: commentCount } = await supabase
          .from('post_comments')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', post.id);
        cCounts[post.id] = commentCount || 0;
      }
      setLikeCounts(counts);
      setCommentCounts(cCounts);
    }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const toggleLike = async (postId: string) => {
    if (!user) return;
    const isLiked = likedPosts.has(postId);
    
    if (isLiked) {
      await supabase.from('post_likes').delete().eq('user_id', user.id).eq('post_id', postId);
      setLikedPosts(prev => { const n = new Set(prev); n.delete(postId); return n; });
      setLikeCounts(prev => ({ ...prev, [postId]: Math.max(0, (prev[postId] || 0) - 1) }));
    } else {
      await supabase.from('post_likes').insert({ user_id: user.id, post_id: postId });
      setLikedPosts(prev => new Set(prev).add(postId));
      setLikeCounts(prev => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));
    }
  };

  const toggleSave = async (postId: string) => {
    if (!user) return;
    const isSaved = savedPosts.has(postId);
    
    if (isSaved) {
      await supabase.from('post_saves').delete().eq('user_id', user.id).eq('post_id', postId);
      setSavedPosts(prev => { const n = new Set(prev); n.delete(postId); return n; });
    } else {
      await supabase.from('post_saves').insert({ user_id: user.id, post_id: postId });
      setSavedPosts(prev => new Set(prev).add(postId));
    }
  };

  const currentlyReading = userBooks.filter((b) => b.status === 'reading');

  const getProgress = (ub: UserBook) => {
    if (!ub.book?.page_count || !ub.current_page) return 0;
    return Math.min(100, Math.round((ub.current_page / ub.book.page_count) * 100));
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'az önce';
    if (mins < 60) return `${mins}dk`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}sa`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}g`;
    return `${Math.floor(days / 7)}h`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Clean Header ── */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: Colors.primary }]}>Çevrimiçi Kütüphane</Text>
      </View>

      <ScrollView
        style={styles.scrollArea}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* ── Şu An Okuduğunuz — ÜSTTE ── */}
        {currentlyReading.length > 0 && (
          <View style={styles.readingSection}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>ŞU AN OKUDUĞUNUZ</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.readingScroll}
            >
              {currentlyReading.map((ub) => {
                const progress = getProgress(ub);
                return (
                  <TouchableOpacity 
                    key={ub.id}
                    style={[styles.readingCard, { backgroundColor: colors.surfaceElevated }]}
                    onPress={() => router.push(`/book/${ub.book!.google_books_id}`)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.readingCoverWrap}>
                      {ub.book?.cover_url ? (
                        <Image source={{ uri: ub.book.cover_url }} style={styles.readingCover} />
                      ) : (
                        <View style={[styles.readingCover, { backgroundColor: Colors.primaryMuted }]} />
                      )}
                    </View>
                    <View style={styles.readingInfo}>
                      <Text style={[styles.readingBookTitle, { color: colors.text }]} numberOfLines={2}>
                        {ub.book?.title}
                      </Text>
                      <Text style={[styles.readingAuthor, { color: colors.textSecondary }]} numberOfLines={1}>
                        {ub.book?.authors?.[0] || 'Bilinmeyen'}
                      </Text>
                      {/* Progress Bar */}
                      <View style={styles.progressRow}>
                        <View style={[styles.progressBg, { backgroundColor: colors.surfaceHighlight }]}>
                          <View 
                            style={[
                              styles.progressFill, 
                              { width: `${progress}%`, backgroundColor: Colors.primary }
                            ]} 
                          />
                        </View>
                        <Text style={[styles.progressText, { color: Colors.primary }]}>
                          %{progress}
                        </Text>
                      </View>
                    </View>
                    <Feather name="chevron-right" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ── Topluluk Akışı — ALTTA ── */}
        <View style={styles.feedSection}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginHorizontal: 20 }]}>PAYLAŞILANLAR</Text>
          
          {feedPosts.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="message-circle" size={28} color={colors.textMuted} style={{ marginBottom: 8 }} />
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Henüz bir paylaşım yok. İlk alıntıyı siz paylaşın!</Text>
            </View>
          ) : (
            feedPosts.map(post => {
              const username = post.user?.username || (post.user?.full_name || 'kullanici').toLowerCase().replace(/\s+/g, '');
              const isLiked = likedPosts.has(post.id);
              const isSaved = savedPosts.has(post.id);
              const likeCount = likeCounts[post.id] || 0;
              const commentCount = commentCounts[post.id] || 0;

              return (
                <View key={post.id} style={[styles.postCard, { borderBottomColor: colors.surfaceHighlight }]}>
                  {/* Post Header */}
                  <View style={styles.postHeader}>
                    <View style={[styles.postAvatar, { backgroundColor: Colors.primarySurface }]}>
                      <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '700' }}>
                        {post.user?.full_name?.charAt(0) || 'U'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>
                        {post.user?.full_name || 'Bilinmeyen'}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        @{username} · {timeAgo(post.created_at)}
                      </Text>
                    </View>
                  </View>
                  
                  {/* Quote Content */}
                  <View style={styles.postContent}>
                    <Text style={[styles.quoteText, { color: colors.text }]}>"{post.content}"</Text>
                    
                    {post.book_title && (
                      <View style={[styles.bookTag, { backgroundColor: Colors.primarySurface }]}>
                        <Feather name="book-open" size={11} color={Colors.primary} />
                        <Text style={[styles.bookTagText, { color: Colors.primary }]} numberOfLines={1}>
                          {post.book_title}
                        </Text>
                      </View>
                    )}
                  </View>
                  
                  {/* Action Bar: Beğen → Yorum → Tekrar Paylaş → Kaydet */}
                  <View style={styles.actionBar}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => toggleLike(post.id)}>
                      <Feather 
                        name={isLiked ? "heart" : "heart"} 
                        size={18} 
                        color={isLiked ? '#E74C3C' : colors.textSecondary} 
                        style={isLiked ? { opacity: 1 } : {}}
                      />
                      {likeCount > 0 && (
                        <Text style={[styles.actionCount, { color: isLiked ? '#E74C3C' : colors.textSecondary }]}>
                          {likeCount}
                        </Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionBtn}>
                      <Feather name="message-circle" size={18} color={colors.textSecondary} />
                      {commentCount > 0 && (
                        <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{commentCount}</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionBtn}>
                      <Feather name="repeat" size={18} color={colors.textSecondary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionBtn} onPress={() => toggleSave(post.id)}>
                      <Feather 
                        name={isSaved ? "bookmark" : "bookmark"} 
                        size={18} 
                        color={isSaved ? Colors.primary : colors.textSecondary} 
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },

  /* ── Reading Section ── */
  readingSection: {
    paddingTop: 8,
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
    marginHorizontal: 20,
  },
  readingScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  readingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    gap: 12,
    width: 300,
  },
  readingCoverWrap: { 
    width: 48, 
    height: 72, 
    borderRadius: 6, 
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  readingCover: { width: '100%', height: '100%' },
  readingInfo: { flex: 1 },
  readingBookTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  readingAuthor: { fontSize: 12, marginBottom: 8 },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '700',
    minWidth: 30,
  },

  /* ── Feed Section ── */
  feedSection: {
    paddingTop: 4,
  },
  postCard: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  postAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postContent: {
    paddingLeft: 46,
    marginBottom: 10,
  },
  quoteText: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 10,
  },
  bookTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },
  bookTagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 46,
    gap: 24,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  actionCount: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  emptyState: { 
    padding: 30, 
    alignItems: 'center', 
    marginHorizontal: 20,
    marginTop: 8,
    borderWidth: 1, 
    borderStyle: 'dashed', 
    borderColor: '#D1BC9F', 
    borderRadius: 14 
  },
});
