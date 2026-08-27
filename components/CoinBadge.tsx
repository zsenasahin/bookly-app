import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Colors } from '@/constants/Colors';

export function CoinBadge({ value, compact = false }: { value: number; compact?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.18, duration: 140, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [value, scale]);

  return (
    <Animated.View style={[styles.badge, compact && styles.compact, { transform: [{ scale }] }]}>
      <Text style={styles.icon}>🪙</Text>
      <Text style={[styles.value, compact && styles.valueCompact]}>{value}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
  },
  compact: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  icon: { fontSize: 14 },
  value: { fontSize: 15, fontWeight: '800', color: Colors.accentDark },
  valueCompact: { fontSize: 13 },
});
