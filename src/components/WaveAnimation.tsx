import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Path, Defs, ClipPath, Circle } from 'react-native-svg';
import { AppColors } from '../core/theme';

interface WaveAnimationProps {
  size?: number;
  fillLevel?: number; // 0-1
  color?: string;
}

export function WaveAnimation({
  size = 100,
  fillLevel = 0.5,
  color = AppColors.water,
}: WaveAnimationProps) {
  const waveAnim = useRef(new Animated.Value(0)).current;
  const center = size / 2;
  const radius = size / 2 - 2;

  // Water height based on fill level (inverted because SVG y-axis is top-down)
  const waterTop = size - (fillLevel * size * 0.8) - (size * 0.1);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(waveAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    );
    animation.start();
    return () => animation.stop();
  }, []);

  // Generate static wave path (animation would need native module for smooth wave)
  const generateWavePath = (offset: number = 0) => {
    const amplitude = 3;
    const frequency = 2;
    const points: string[] = [];
    
    for (let x = 0; x <= size; x += 2) {
      const y = waterTop + Math.sin((x / size) * Math.PI * frequency + offset) * amplitude;
      points.push(`${x === 0 ? 'M' : 'L'} ${x} ${y}`);
    }
    
    return `${points.join(' ')} L ${size} ${size} L 0 ${size} Z`;
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <ClipPath id="circleClip">
            <Circle cx={center} cy={center} r={radius} />
          </ClipPath>
        </Defs>

        {/* Background circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill={`${color}15`}
          stroke={`${color}30`}
          strokeWidth={2}
        />

        {/* Static wave (simplified for compatibility) */}
        <Path
          d={generateWavePath(0)}
          fill={`${color}40`}
          clipPath="url(#circleClip)"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
