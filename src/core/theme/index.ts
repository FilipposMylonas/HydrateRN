/**
 * Global sizing system for consistent spacing and typography
 * Following Apple Human Interface Guidelines
 */
export const AppSizes = {
  // Spacing (iOS standard)
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,

  // Border Radius (iOS standard)
  radiusSm: 8,
  radiusMd: 10,
  radiusLg: 12,
  radiusXl: 16,
  radiusFull: 9999,

  // Icon Sizes
  iconSm: 17,
  iconMd: 22,
  iconLg: 28,
  iconXl: 34,

  // Font Sizes (iOS Dynamic Type - Body)
  fontXs: 11,
  fontSm: 13,
  fontMd: 15,
  fontLg: 17,
  fontXl: 20,
  fontXxl: 22,
  fontXxxl: 28,
  fontDisplay: 34,

  // Card Heights
  cardSm: 44,
  cardMd: 60,
  cardLg: 88,

  // Button Heights (iOS standard)
  buttonSm: 34,
  buttonMd: 44,
  buttonLg: 50,

  // Bottom Navigation
  bottomNavHeight: 83,
} as const;

/**
 * Apple iOS Light Theme Colors
 */
export const LightColors = {
  // Primary backgrounds (iOS system)
  background: '#FFFFFF',
  backgroundSecondary: '#F2F2F7',
  backgroundTertiary: '#FFFFFF',

  // Surface colors (grouped content)
  surface: '#FFFFFF',
  surfaceHover: '#F2F2F7',
  surfaceBorder: 'rgba(60, 60, 67, 0.12)',

  // Text colors (iOS label colors)
  textPrimary: '#000000',
  textSecondary: 'rgba(60, 60, 67, 0.6)',
  textTertiary: 'rgba(60, 60, 67, 0.3)',
  textMuted: 'rgba(60, 60, 67, 0.18)',

  // Accent colors (iOS system blue)
  accent: '#007AFF',
  accentMuted: 'rgba(0, 122, 255, 0.12)',

  // Status colors (iOS standard)
  success: '#34C759',
  successMuted: 'rgba(52, 199, 89, 0.12)',
  warning: '#FF9500',
  warningMuted: 'rgba(255, 149, 0, 0.12)',
  error: '#FF3B30',
  errorMuted: 'rgba(255, 59, 48, 0.12)',
  info: '#5856D6',
  infoMuted: 'rgba(88, 86, 214, 0.12)',

  // App-specific
  water: '#007AFF',
  exercise: '#FF9500',
  steps: '#5856D6',
  reading: '#34C759',
  meditation: '#AF52DE',
  sleep: '#5E5CE6',
} as const;

/**
 * Apple iOS Dark Theme Colors
 * Using pure black background with elevated gray surfaces for contrast
 * (Like iOS Settings app in dark mode)
 */
export const DarkColors = {
  // Primary backgrounds (iOS dark - pure black for OLED)
  background: '#000000',
  backgroundSecondary: '#000000',
  backgroundTertiary: '#1C1C1E',

  // Surface colors (elevated - gray cards on black background)
  surface: '#1C1C1E',
  surfaceHover: '#2C2C2E',
  surfaceBorder: 'rgba(255, 255, 255, 0.1)',

  // Text colors (iOS dark label colors)
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(235, 235, 245, 0.6)',
  textTertiary: 'rgba(235, 235, 245, 0.3)',
  textMuted: 'rgba(235, 235, 245, 0.18)',

  // Accent colors (iOS system blue - brighter for dark mode)
  accent: '#0A84FF',
  accentMuted: 'rgba(10, 132, 255, 0.2)',

  // Status colors (iOS dark standard)
  success: '#30D158',
  successMuted: 'rgba(48, 209, 88, 0.2)',
  warning: '#FF9F0A',
  warningMuted: 'rgba(255, 159, 10, 0.2)',
  error: '#FF453A',
  errorMuted: 'rgba(255, 69, 58, 0.2)',
  info: '#5E5CE6',
  infoMuted: 'rgba(94, 92, 230, 0.2)',

  // App-specific
  water: '#0A84FF',
  exercise: '#FF9F0A',
  steps: '#5E5CE6',
  reading: '#30D158',
  meditation: '#BF5AF2',
  sleep: '#5E5CE6',
} as const;

// Default to light colors for backwards compatibility
export const AppColors = LightColors;

/**
 * Get colors based on color scheme
 */
export function getColors(scheme: 'light' | 'dark') {
  return scheme === 'dark' ? DarkColors : LightColors;
}

/**
 * Typography styles (San Francisco - iOS system font)
 */
export const AppTypography = {
  // Large Title
  largeTitle: {
    fontSize: 34,
    fontWeight: '700' as const,
    letterSpacing: 0.37,
  },
  // Title 1
  title1: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: 0.36,
  },
  // Title 2
  title2: {
    fontSize: 22,
    fontWeight: '700' as const,
    letterSpacing: 0.35,
  },
  // Title 3
  title3: {
    fontSize: 20,
    fontWeight: '600' as const,
    letterSpacing: 0.38,
  },
  // Headline
  headline: {
    fontSize: 17,
    fontWeight: '600' as const,
    letterSpacing: -0.41,
  },
  // Body
  body: {
    fontSize: 17,
    fontWeight: '400' as const,
    letterSpacing: -0.41,
  },
  // Callout
  callout: {
    fontSize: 16,
    fontWeight: '400' as const,
    letterSpacing: -0.32,
  },
  // Subheadline
  subheadline: {
    fontSize: 15,
    fontWeight: '400' as const,
    letterSpacing: -0.24,
  },
  // Footnote
  footnote: {
    fontSize: 13,
    fontWeight: '400' as const,
    letterSpacing: -0.08,
  },
  // Caption 1
  caption1: {
    fontSize: 12,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  // Caption 2
  caption2: {
    fontSize: 11,
    fontWeight: '400' as const,
    letterSpacing: 0.07,
  },
} as const;
