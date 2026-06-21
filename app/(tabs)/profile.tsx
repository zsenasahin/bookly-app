import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Post } from '@/types';

export default function ProfileScreen() {
  const { user, profile, signOut } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMyPosts = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setMyPosts(data as any[]);
  }, [user]);

  useEffect(() => { fetchMyPosts(); }, [fetchMyPosts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMyPosts();
    setRefreshing(false);
  };

  const displayName = profile?.full_name || 'Kullanıcı';
  const username = `@${displayName.split(' ')[0].toLowerCase()}`;
  const bio = profile?.bio || 'Okumayı seven biri.';
  const readingGoal = profile?.reading_goal || 20;

  // Profil fotoğrafı yoksa baş harf gösteririz
  const avatarLetter = displayName.charAt(0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: Colors.primary }]}>Profil</Text>
        <TouchableOpacity onPress={signOut} style={styles.logoutBtn}>
          <Text style={{ color: Colors.primary, fontSize: 14, fontWeight: '600' }}>Çıkış</Text>
        </TouchableOpacity>
      </View>

      {/* Main Profile Info */}
      <View style={styles.profileSection}>
        <View style={[styles.avatarLargeContainer, { backgroundColor: Colors.primarySurface, borderColor: Colors.borderLight }]}>
           <Text style={{ fontSize: 48, color: Colors.primary }}>{avatarLetter}</Text>
        </View>
        
        <Text style={[styles.nameText, { color: colors.text }]}>{displayName}</Text>
        <Text style={[styles.usernameText, { color: colors.textSecondary }]}>{username}</Text>

        <Text style={[styles.bioText, { color: colors.text }]}>"{bio}"</Text>
        
        {/* Minimal Reading Goal Text */}
        <Text style={[styles.goalText, { color: Colors.primary }]}>Bu Yılki Hedef: 0 / {readingGoal}</Text>

        <TouchableOpacity 
          style={[styles.editBtn, { backgroundColor: Colors.primary }]} 
          activeOpacity={0.8}
          onPress={() => router.push('/edit-profile')}
        >
          <Text style={styles.editBtnText}>Profili Düzenle</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={[styles.statsCard, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.statsIcon, { color: Colors.primary }]}>📖</Text>
          <Text style={[styles.statsCardLabel, { color: colors.textSecondary }]}>OKUNAN SAYFA</Text>
          <Text style={[styles.statsCardValue, { color: colors.text }]}>0</Text>
        </View>

        <View style={[styles.statsCard, { backgroundColor: Colors.accentSurface }]}>
          <Text style={[styles.statsIcon, { color: Colors.accentDark }]}>★</Text>
          <Text style={[styles.statsCardLabel, { color: Colors.accentDark }]}>FAVORİ TÜR</Text>
          <Text style={[styles.statsCardValue, { color: Colors.accentDark }]} numberOfLines={2}>Belirsiz</Text>
        </View>
      </View>

      {/* Kullanıcının Paylaşımları */}
      <View style={[styles.section, { paddingBottom: 100 }]}>
        <Text style={[styles.sectionTitle, { color: Colors.primary }]}>Paylaşımlarım</Text>
        
        {myPosts.length === 0 ? (
          <View style={styles.emptyState}>
             <Text style={{ color: colors.textSecondary }}>Henüz hiçbir alıntı paylaşmadınız.</Text>
          </View>
        ) : (
          myPosts.map(post => (
            <View key={post.id} style={[styles.postCard, { backgroundColor: colors.surface, borderColor: Colors.borderLight }]}>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 26, fontFamily: 'PlayfairDisplay_700Bold', letterSpacing: -0.5 },
  logoutBtn: { padding: 8 },

  profileSection: { alignItems: 'center', paddingHorizontal: 40, paddingTop: 16, paddingBottom: 24 },
  avatarLargeContainer: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 4,
  },
  nameText: { fontSize: 28, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 4 },
  usernameText: { fontSize: 14, marginBottom: 16 },
  bioText: {
    fontSize: 15,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 10,
  },
  goalText: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 24,
    letterSpacing: 0.5,
  },

  editBtn: { paddingVertical: 12, paddingHorizontal: 28, borderRadius: 24 },
  editBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  statsGrid: { flexDirection: 'row', paddingHorizontal: 24, gap: 16, marginBottom: 32 },
  statsCard: { flex: 1, padding: 20, borderRadius: 20, minHeight: 140, justifyContent: 'flex-end' },
  statsIcon: { fontSize: 24, position: 'absolute', top: 16, left: 16 },
  statsCardLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  statsCardValue: { fontSize: 24, fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 30 },

  section: { paddingHorizontal: 24 },
  sectionTitle: { fontSize: 20, fontFamily: 'PlayfairDisplay_600SemiBold', marginBottom: 16 },
  emptyState: { padding: 30, alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#ccc', borderRadius: 12 },
  
  postCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  quoteContainer: {
    backgroundColor: '#FCFBF8',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  quoteMarks: { fontSize: 48, fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 48, height: 32, marginTop: -10, opacity: 0.3 },
  quoteText: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 20,
  },
  quoteBook: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
});
