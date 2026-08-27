import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Post, UserBook } from '@/types';
import { Feather } from '@expo/vector-icons';

export default function ProfileScreen() {
  const { user, profile, signOut } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) return;

    // Paylaşımlarım
    const { data: postsData } = await supabase
      .from('posts')
      .select('*, user:profiles(full_name, username)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (postsData) setMyPosts(postsData as any[]);

    // Tamamlanan kitaplar (okuma hedefi için)
    const { count: cCount } = await supabase
      .from('user_books')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'completed');
    setCompletedCount(cCount || 0);

    // Takipçiler
    const { count: fwersCount } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', user.id);
    setFollowersCount(fwersCount || 0);

    // Takip edilenler
    const { count: fwingCount } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', user.id);
    setFollowingCount(fwingCount || 0);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleShareProfile = async () => {
    try {
      await Share.share({
        message: `${displayName} kullanıcısının Bookly profilini keşfet! 📚`,
      });
    } catch {}
  };

  const displayName = profile?.full_name || 'Kullanıcı';
  const username = profile?.username || displayName.split(' ')[0].toLowerCase();
  const bio = profile?.bio || 'Okumayı seven biri.';
  const readingGoal = profile?.reading_goal || 20;
  const coins = profile?.coins || 0;
  const avatarLetter = displayName.charAt(0);
  const goalProgress = Math.min(100, Math.round((completedCount / readingGoal) * 100));

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'az önce';
    if (mins < 60) return `${mins}dk`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}sa`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}g`;
    return `${Math.floor(days / 30)}ay`;
  };

  const renderModalItem = (icon: any, title: string, onPress: () => void, isDestructive = false) => (
    <TouchableOpacity 
      style={styles.modalItem} 
      onPress={() => { setShowMenu(false); onPress(); }}
      activeOpacity={0.7}
    >
      <View style={[styles.modalIconBox, { backgroundColor: isDestructive ? '#FDE8E8' : '#F3EFEA' }]}>
        <Feather name={icon} size={18} color={isDestructive ? Colors.secondaryDark : Colors.primary} />
      </View>
      <Text style={[styles.modalItemText, { color: isDestructive ? Colors.secondaryDark : '#2C231F' }]}>{title}</Text>
      <Feather name="chevron-right" size={18} color={Colors.primaryMuted} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: '#FAF8F5' }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }} />
        <Text style={styles.headerTitle}>@{username}</Text>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <TouchableOpacity onPress={() => setShowMenu(true)} style={styles.headerIcon}>
            <Feather name="menu" size={24} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Profil Bilgi */}
        <View style={styles.profileSection}>
          <View style={styles.profileTopRow}>
            <View style={styles.avatarLargeContainer}>
               <Text style={styles.avatarText}>{avatarLetter}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{myPosts.length}</Text>
                <Text style={styles.statLabel}>Gönderi</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{followersCount}</Text>
                <Text style={styles.statLabel}>Takipçi</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{followingCount}</Text>
                <Text style={styles.statLabel}>Takip</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: Colors.accentDark }]}>{coins} 💰</Text>
                <Text style={styles.statLabel}>Altın</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.nameText}>{displayName}</Text>
          <Text style={styles.bioText}>{bio}</Text>

          {/* Profili Düzenle + Paylaş butonları (1K tarzı) */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.editProfileBtn}
              onPress={() => router.push('/edit-profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.editProfileBtnText}>Profili Düzenle</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.shareProfileBtn}
              onPress={handleShareProfile}
              activeOpacity={0.8}
            >
              <Feather name="share-2" size={16} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Okuma Hedefi — Minimalist */}
        <View style={styles.goalSection}>
          <View style={styles.goalRow}>
            <View style={styles.goalLeft}>
              <Feather name="target" size={16} color={Colors.primary} />
              <Text style={styles.goalTitle}>Okuma Hedefi</Text>
            </View>
            <Text style={styles.goalNumbers}>
              <Text style={{ fontFamily: 'Inter_700Bold', color: Colors.primary }}>{completedCount}</Text>
              <Text style={{ color: '#8A7B72' }}>/{readingGoal}</Text>
            </Text>
          </View>
          <View style={styles.goalBarBg}>
            <View style={[styles.goalBarFill, { width: `${goalProgress}%` }]} />
          </View>
        </View>

        {/* Kitaplık Butonu (Madem Kitaplık sekmesi kalktı, buraya koyalım) */}
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <TouchableOpacity 
            style={styles.libraryBtn}
            onPress={() => router.push('/library')}
            activeOpacity={0.8}
          >
            <Feather name="book" size={18} color={Colors.primary} />
            <Text style={styles.libraryBtnText}>Kitaplığım'a Git</Text>
            <Feather name="chevron-right" size={18} color={Colors.primary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
        </View>

        {/* Paylaşımlarım — 1K Tarzı Kart Listesi */}
        <View style={styles.postsSection}>
          <Text style={styles.sectionHeader}>PAYLAŞIMLARIM</Text>
          
          {myPosts.length === 0 ? (
            <View style={styles.emptyState}>
               <Feather name="message-square" size={28} color={Colors.primaryMuted} style={{ marginBottom: 10 }} />
               <Text style={styles.emptyText}>Henüz hiçbir alıntı paylaşmadınız.</Text>
               <Text style={[styles.emptyText, { fontSize: 12, marginTop: 4 }]}>
                 Kitap detay sayfasından alıntı paylaşabilirsiniz.
               </Text>
            </View>
          ) : (
            <View style={styles.postsList}>
              {myPosts.map(post => (
                <View key={post.id} style={styles.postCard}>
                  {/* Alıntı içeriği */}
                  <View style={styles.postCardContent}>
                    <View style={styles.quoteLine} />
                    <View style={styles.postCardBody}>
                      <Text style={styles.postQuoteText} numberOfLines={4}>
                        "{post.content}"
                      </Text>
                      {post.book_title && (
                        <View style={styles.postBookRow}>
                          <Feather name="book-open" size={12} color={Colors.primaryMuted} />
                          <Text style={styles.postBookTitle} numberOfLines={1}>{post.book_title}</Text>
                        </View>
                      )}
                      <Text style={styles.postDate}>{timeAgo(post.created_at)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Ayarlar Modal */}
      <Modal
        visible={showMenu}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowMenu(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Ayarlar</Text>
            
            {renderModalItem('edit-2', 'Profili Düzenle', () => router.push('/edit-profile'))}
            <View style={styles.modalDivider} />
            {renderModalItem('bookmark', 'Kaydedilenler', () => {})}
            <View style={styles.modalDivider} />
            {renderModalItem('moon', 'Tema Değiştir', () => {})}
            <View style={styles.modalDivider} />
            {renderModalItem('lock', 'Şifre Değiştir', () => {})}
            <View style={styles.modalDivider} />
            {renderModalItem('log-out', 'Çıkış Yap', signOut, true)}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 10,
    backgroundColor: '#FAF8F5',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: '#2C231F',
    textAlign: 'center',
  },
  headerIcon: {
    padding: 8,
    marginRight: -8,
  },

  profileSection: { 
    paddingHorizontal: 20, 
    paddingTop: 10, 
    paddingBottom: 20 
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  avatarLargeContainer: {
    width: 86, height: 86, borderRadius: 43,
    backgroundColor: '#F3EFEA',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E8E1D7',
  },
  avatarText: {
    fontSize: 36,
    color: Colors.primary,
    fontFamily: 'Inter_700Bold',
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#2C231F',
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#2C231F',
  },
  nameText: { 
    fontSize: 15, 
    fontFamily: 'Inter_600SemiBold', 
    color: '#2C231F', 
    marginBottom: 4 
  },
  bioText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#665A53',
    lineHeight: 20,
    marginBottom: 16,
  },

  /* Profili Düzenle + Paylaş butonları */
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  editProfileBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3EFEA',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8E1D7',
  },
  editProfileBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#2C231F',
  },
  shareProfileBtn: {
    width: 42,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3EFEA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E1D7',
  },

  /* Okuma Hedefi — Minimalist */
  goalSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  goalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goalTitle: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#2C231F',
  },
  goalNumbers: {
    fontSize: 14,
  },
  goalBarBg: {
    height: 5,
    backgroundColor: '#F3EFEA',
    borderRadius: 3,
    overflow: 'hidden',
  },
  goalBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  libraryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EFEA',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E1D7',
    gap: 12,
  },
  libraryBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#2C231F',
  },

  /* Paylaşımlar — 1K Tarzı */
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#8A7B72',
    letterSpacing: 1.5,
    marginBottom: 14,
    paddingHorizontal: 20,
  },
  postsSection: {
    marginBottom: 32,
  },
  postsList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  postCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3EFEA',
  },
  postCardContent: {
    flexDirection: 'row',
    gap: 12,
  },
  quoteLine: {
    width: 3,
    backgroundColor: Colors.secondary,
    borderRadius: 2,
  },
  postCardBody: {
    flex: 1,
  },
  postQuoteText: {
    fontSize: 14,
    fontStyle: 'italic',
    fontFamily: 'Inter_400Regular',
    color: '#2C231F',
    lineHeight: 22,
    marginBottom: 8,
  },
  postBookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  postBookTitle: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.primaryMuted,
  },
  postDate: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#BCAAA4',
  },

  emptyState: { 
    padding: 30, 
    alignItems: 'center', 
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D1BC9F',
    borderRadius: 16,
    marginHorizontal: 20,
  },
  emptyText: { color: '#8A7B72', fontSize: 13, textAlign: 'center', fontFamily: 'Inter_400Regular' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    paddingTop: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E8E1D7',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#2C231F',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 14,
  },
  modalIconBox: {
    width: 36, height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItemText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#F3EFEA',
    marginLeft: 74,
  },
});
