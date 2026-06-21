import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  TouchableOpacityProps,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  style,
  textStyle,
  disabled,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();

  const containerStyle: ViewStyle[] = [styles.base, styles[size]];
  const labelStyle: TextStyle[] = [styles.label, styles[`label_${size}` as keyof typeof styles] as TextStyle];

  if (variant === 'primary') {
    containerStyle.push({ backgroundColor: Colors.primary });
    labelStyle.push({ color: '#FFFFFF' });
  } else if (variant === 'secondary') {
    containerStyle.push({ backgroundColor: Colors.secondary });
    labelStyle.push({ color: '#FFFFFF' });
  } else if (variant === 'outline') {
    containerStyle.push({
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: Colors.primary,
    });
    labelStyle.push({ color: Colors.primary });
  } else if (variant === 'ghost') {
    containerStyle.push({ backgroundColor: Colors.primarySurface });
    labelStyle.push({ color: Colors.primary });
  }

  if (disabled || loading) containerStyle.push({ opacity: 0.55 });
  if (style) containerStyle.push(style);
  if (textStyle) labelStyle.push(textStyle);

  return (
    <TouchableOpacity
      style={containerStyle}
      disabled={disabled || loading}
      activeOpacity={0.82}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? Colors.primary : '#FFFFFF'}
          size="small"
        />
      ) : (
        <Text style={labelStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  sm: { paddingVertical: 9, paddingHorizontal: 18 },
  md: { paddingVertical: 14, paddingHorizontal: 26 },
  lg: { paddingVertical: 18, paddingHorizontal: 34 },
  label: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  label_sm: { fontSize: 13 },
  label_md: { fontSize: 15 },
  label_lg: { fontSize: 17 },
});
