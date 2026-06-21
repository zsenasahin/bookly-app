import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { Book, ReadingStatus, STATUS_LABELS, STATUS_COLORS } from '@/types';

interface BookCardProps {
  book: Book;
  status?: ReadingStatus;
  onPress?: () => void;
  style?: ViewStyle;
  compact?: boolean;
}

// Placeholder cover colors based on title char
const COVER_COLORS = [
  '#2D5A3D', '#7A2535', '#B8792A', '#6B4F3A',
  '#3A5A6B', '#5A3A6B', '#6B5A3A', '#3A6B5A',
];

function getCoverColor(title: string): string {
  const idx = title.charCodeAt(0) % COVER_COLORS.length;
  return COVER_COLORS[idx];
}

export function BookCard({ book, status, onPress, style, compact = false }: BookCardProps) {
  const { colors } = useTheme();
  const placeholderColor = getCoverColor(book.title);

  const authorsText = book.authors.length > 0
    ? book.authors.join(', ')
    : 'Bilinmeyen Yazar';

  if (compact) {
    return (
      <TouchableOpacity
        style={[compactStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
        onPress={onPress}
        activeOpacity={0.82}
      >
        {/* Cover */}
        <View style={compactStyles.coverWrap}>
          {book.cover_url ? (
            <Image source={{ uri: book.cover_url }} style={compactStyles.cover} resizeMode="cover" />
          ) : (
            <View style={[compactStyles.placeholder, { backgroundColor: placeholderColor }]}>
              <Text style={compactStyles.placeholderLetter}>
                {book.title.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={compactStyles.info}>
          <Text style={[compactStyles.title, { color: colors.text }]} numberOfLines={2}>
            {book.title}
          </Text>
          <Text style={[compactStyles.author, { color: colors.textSecondary }]} numberOfLines={1}>
            {authorsText}
          </Text>
          {book.page_count && (
            <Text style={[compactStyles.pages, { color: colors.textMuted }]}>
              {book.page_count} sayfa
            </Text>
          )}
          {status && (
            <View style={[compactStyles.chip, { backgroundColor: STATUS_COLORS[status] + '18', borderColor: STATUS_COLORS[status] + '50' }]}>
              <View style={[compactStyles.dot, { backgroundColor: STATUS_COLORS[status] }]} />
              <Text style={[compactStyles.chipText, { color: STATUS_COLORS[status] }]}>
                {STATUS_LABELS[status]}
              </Text>
            </View>
          )}
        </View>

        {/* Chevron */}
        <Text style={[compactStyles.chevron, { color: colors.textMuted }]}>›</Text>
      </TouchableOpacity>
    );
  }

  // Grid / vertical card
  return (
    <TouchableOpacity
      style={[cardStyles.card, { backgroundColor: colors.surface }, style]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={cardStyles.coverWrap}>
        {book.cover_url ? (
          <Image source={{ uri: book.cover_url }} style={cardStyles.cover} resizeMode="cover" />
        ) : (
          <View style={[cardStyles.placeholder, { backgroundColor: placeholderColor }]}>
            <Text style={cardStyles.placeholderLetter}>
              {book.title.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {status && (
          <View style={[cardStyles.statusBanner, { backgroundColor: STATUS_COLORS[status] + 'DD' }]}>
            <Text style={cardStyles.statusBannerText}>{STATUS_LABELS[status]}</Text>
          </View>
        )}
      </View>
      <View style={cardStyles.info}>
        <Text style={[cardStyles.title, { color: colors.text }]} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={[cardStyles.author, { color: colors.textMuted }]} numberOfLines={1}>
          {authorsText}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const compactStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  coverWrap: {
    width: 54,
    height: 76,
    borderRadius: 8,
    overflow: 'hidden',
    flexShrink: 0,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  cover: { width: '100%', height: '100%' },
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderLetter: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 22,
    fontWeight: '700',
  },
  info: { flex: 1, gap: 3 },
  title: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  author: { fontSize: 12, lineHeight: 18 },
  pages: { fontSize: 11, marginTop: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  dot: { width: 5, height: 5, borderRadius: 3 },
  chipText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  chevron: { fontSize: 22, fontWeight: '300', marginRight: 2 },
});

const cardStyles = StyleSheet.create({
  card: {
    width: 136,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  coverWrap: {
    width: '100%',
    height: 192,
    position: 'relative',
  },
  cover: { width: '100%', height: '100%' },
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderLetter: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 40,
    fontWeight: '700',
  },
  statusBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 5,
    alignItems: 'center',
  },
  statusBannerText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  info: { padding: 10, gap: 3, backgroundColor: '#FFFFFF' },
  title: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
    letterSpacing: -0.1,
  },
  author: { fontSize: 10, lineHeight: 15 },
});
