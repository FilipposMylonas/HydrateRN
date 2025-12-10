import React from 'react';
import Svg, { Path, Rect, G } from 'react-native-svg';
import { AppColors } from '../core/theme';

interface BottleIconProps {
  size?: number;
  variant: 'small' | 'medium' | 'large' | 'custom';
  color?: string;
  fillLevel?: number; // 0-1 for showing water level
}

export function BottleIcon({
  size = 48,
  variant,
  color = AppColors.textTertiary,
  fillLevel,
}: BottleIconProps) {
  const scale = size / 48;

  // Small bottle (0.33L) - compact, short
  if (variant === 'small') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <G transform={`translate(14, 6)`}>
          {/* Bottle cap */}
          <Rect x="6" y="0" width="8" height="4" rx="1" fill={color} opacity={0.6} />
          {/* Neck */}
          <Path
            d="M7 4 L7 8 L5 10 L5 32 Q5 36 10 36 L10 36 Q15 36 15 32 L15 10 L13 8 L13 4"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Water fill if specified */}
          {fillLevel !== undefined && fillLevel > 0 && (
            <Path
              d={`M6 ${32 - fillLevel * 20} L6 31 Q6 35 10 35 L10 35 Q14 35 14 31 L14 ${32 - fillLevel * 20} Z`}
              fill={AppColors.water}
              opacity={0.5}
            />
          )}
        </G>
      </Svg>
    );
  }

  // Medium bottle (0.5L) - standard water bottle
  if (variant === 'medium') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <G transform={`translate(12, 4)`}>
          {/* Bottle cap */}
          <Rect x="8" y="0" width="8" height="4" rx="1" fill={color} opacity={0.6} />
          {/* Neck */}
          <Path
            d="M9 4 L9 8 L6 12 L6 38 Q6 42 12 42 L12 42 Q18 42 18 38 L18 12 L15 8 L15 4"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Water fill if specified */}
          {fillLevel !== undefined && fillLevel > 0 && (
            <Path
              d={`M7 ${38 - fillLevel * 24} L7 37 Q7 41 12 41 L12 41 Q17 41 17 37 L17 ${38 - fillLevel * 24} Z`}
              fill={AppColors.water}
              opacity={0.5}
            />
          )}
        </G>
      </Svg>
    );
  }

  // Large bottle (1.5L) - tall, wide bottle
  if (variant === 'large') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <G transform={`translate(8, 2)`}>
          {/* Bottle cap */}
          <Rect x="12" y="0" width="8" height="4" rx="1" fill={color} opacity={0.6} />
          {/* Neck */}
          <Path
            d="M13 4 L13 7 L8 12 L8 40 Q8 44 16 44 L16 44 Q24 44 24 40 L24 12 L19 7 L19 4"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Grip lines */}
          <Path d="M10 20 L10 30" stroke={color} strokeWidth="1" opacity={0.4} />
          <Path d="M22 20 L22 30" stroke={color} strokeWidth="1" opacity={0.4} />
          {/* Water fill if specified */}
          {fillLevel !== undefined && fillLevel > 0 && (
            <Path
              d={`M9 ${40 - fillLevel * 26} L9 39 Q9 43 16 43 L16 43 Q23 43 23 39 L23 ${40 - fillLevel * 26} Z`}
              fill={AppColors.water}
              opacity={0.5}
            />
          )}
        </G>
      </Svg>
    );
  }

  // Custom - generic bottle with question mark feel
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G transform={`translate(12, 4)`}>
        {/* Bottle cap */}
        <Rect x="8" y="0" width="8" height="4" rx="1" fill={color} opacity={0.6} />
        {/* Neck */}
        <Path
          d="M9 4 L9 8 L6 12 L6 38 Q6 42 12 42 L12 42 Q18 42 18 38 L18 12 L15 8 L15 4"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 2"
        />
        {/* Plus sign for custom */}
        <Path
          d="M12 22 L12 30 M8 26 L16 26"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </G>
    </Svg>
  );
}



