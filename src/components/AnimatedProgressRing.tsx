import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { AppSizes } from '../core/theme';
import { useColors } from '../core/theme/useColors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface AnimatedProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  progressColor?: string;
  backgroundColor?: string;
  showPercentage?: boolean;
  showGradient?: boolean;
  animationDelay?: number;
  children?: React.ReactNode;
}

export function AnimatedProgressRing({
  progress,
  size = 120,
  strokeWidth = 8,
  progressColor,
  backgroundColor,
  showPercentage = false,
  showGradient = false,
  animationDelay = 0,
  children,
}: AnimatedProgressRingProps) {
  const colors = useColors();
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const animatedScale = useRef(new Animated.Value(0.95)).current;
  const animatedOpacity = useRef(new Animated.Value(0)).current;

  const finalProgressColor = progressColor ?? colors.accent;
  const finalBackgroundColor = backgroundColor ?? colors.accentMuted;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.timing(animatedOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(animatedScale, {
          toValue: 1,
          damping: 15,
          stiffness: 100,
          useNativeDriver: true,
        }),
      ]).start();

      setTimeout(() => {
        Animated.timing(animatedProgress, {
          toValue: clampedProgress,
          duration: 1000,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          useNativeDriver: false,
        }).start();
      }, 150);
    }, animationDelay);

    return () => clearTimeout(timeout);
  }, [clampedProgress, animationDelay]);

  const strokeDashoffset = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        { width: size, height: size },
        {
          opacity: animatedOpacity,
          transform: [{ scale: animatedScale }],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={finalBackgroundColor}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Progress circle */}
        <G transform={`rotate(-90 ${center} ${center})`}>
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={finalProgressColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
          />
        </G>
      </Svg>

      <View style={styles.content}>
        {children ? (
          children
        ) : showPercentage ? (
          <Text style={[styles.percentageText, { fontSize: size * 0.2, color: colors.textPrimary }]}>
            {Math.round(clampedProgress * 100)}%
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentageText: {
    fontWeight: '600',
  },
});
