import { useThemeStore } from '../../stores/themeStore';
import { LightColors, DarkColors } from './index';

export function useColors() {
  const colorScheme = useThemeStore((s) => s.colorScheme);
  return colorScheme === 'dark' ? DarkColors : LightColors;
}

export function useColorScheme() {
  return useThemeStore((s) => s.colorScheme);
}

