import { useColorScheme as _useColorScheme } from 'react-native';

// React Native'in native useColorScheme'ini export et
export function useColorScheme() {
  const scheme = _useColorScheme();
  return scheme ?? 'light';
}
