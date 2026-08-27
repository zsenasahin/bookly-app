import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Post } from '@/types';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'az önce';
  if (mins < 60) return `${mins}dk`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}sa`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}g`;
  return `${Math.floor(days / 7)}h`;
}

function postKind(type?: Post['type']) {
  if (type === 'book_log') return 'book_log' as const;
  if (type === 'review' || type === 'text') return 'review' as const;
  return 'quote' as const;
}

export function FeedPostCard({
  post,
  footer,
}: {
  post: Post;
  footer?: React.ReactNode;
}) {
  const kind = postKind(post.type);
  const username = post.user?.username || (post.user?.full_name || 'kullanici').toLowerCase().replace(/\s+/g, '');
  const name = post.user?.full_name || 'Bilinmeyen';

  const meta =
    kind === 'quote'
      ? { label: 'Alıntı', icon: 'feather' as const, color: '#8B5E3C', bg: '#F6E8D8' }
      : kind === 'review'
        ? { label: 'İnceleme', icon: 'edit-3' as const, color: Colors.primary, bg: Colors.primarySurface }
        : { label: 'Kitap kaydı', icon: 'plus-square' as const, color: Colors.accentDark, bg: Colors.accentSurface };

  return (
    <View style={[styles.card, { borderLeftColor: meta.color }]}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: meta.bg }]}>
          <Text style={{ fontSize: 13, color: meta.color, fontWeight: '700' }}>
            {name.charAt(0)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.sub}>
            @{username} · {timeAgo(post.created_at)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: meta.bg }]}>
          <Feather name={meta.icon} size={11} color={meta.color} />
          <Text style={[styles.badgeText, { color: meta.color }]}>{meta.label}</Text>
        </View>
      </View>

      {kind === 'quote' && (
        <View style={styles.quoteBox}>
          <Text style={styles.quoteMark}>“</Text>
          <Text style={styles.quoteText}>{post.content}</Text>
        </View>
      )}

      {kind === 'review' && (
        <View style={styles.reviewBox}>
          <Text style={styles.reviewText}>{post.content}</Text>
        </View>
      )}

      {kind === 'book_log' && (
        <View style={styles.logBox}>
          <Text style={styles.logTitle}>Kitaplığına ekledi</Text>
          <Text style={styles.logStatus}>{post.content}</Text>
        </View>
      )}

      {post.book_title ? (
        <View style={[styles.bookTag, { backgroundColor: meta.bg }]}>
          <Feather name="book-open" size={11} color={meta.color} />
          <Text style={[styles.bookTagText, { color: meta.color }]} numberOfLines={1}>
            {post.book_title}
          </Text>
        </View>
      ) : null}

      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EDE6DA',
    borderLeftWidth: 4,
    backgroundColor: '#FFFcf7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 14, fontWeight: '700', color: '#3E3222' },
  sub: { fontSize: 12, color: '#9A8B7C', marginTop: 1 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  quoteBox: {
    backgroundColor: '#FBF3E8',
    borderRadius: 12,
    padding: 14,
    paddingTop: 8,
    marginBottom: 10,
  },
  quoteMark: {
    fontSize: 28,
    lineHeight: 30,
    color: '#C4A882',
    fontFamily: 'Lora_700Bold',
  },
  quoteText: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 23,
    color: '#3E3222',
    marginTop: -4,
  },
  reviewBox: {
    backgroundColor: '#F3F6EE',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  reviewText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#3E3222',
  },
  logBox: {
    backgroundColor: '#F9F5E6',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  logTitle: { fontSize: 14, fontWeight: '700', color: '#3E3222', marginBottom: 4 },
  logStatus: { fontSize: 13, color: '#7A6B5D' },
  bookTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
    marginBottom: 8,
  },
  bookTagText: { fontSize: 12, fontWeight: '600' },
});
