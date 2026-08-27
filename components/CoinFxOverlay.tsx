import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useCoinFx } from '@/context/CoinFxContext';
import { Colors } from '@/constants/Colors';

export function CoinFxOverlay() {
  const { event } = useCoinFx();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  const scale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!event) return;
    opacity.setValue(0);
    translateY.setValue(28);
    scale.setValue(0.55);
    Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]),
      Animated.delay(900),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 280, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: -24, duration: 280, useNativeDriver: true }),
      ]),
    ]).start();
  }, [event, opacity, scale, translateY]);

  if (!event) return null;
  const gained = event.delta > 0;

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: gained ? Colors.accent : Colors.secondaryDark,
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <Text style={styles.emoji}>🪙</Text>
        <Text style={styles.text}>
          {gained ? `+${event.delta}` : event.delta} coin
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 62,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  emoji: { fontSize: 18 },
  text: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
});
