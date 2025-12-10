import { UserProfile, PersonalizedHydration } from '../../data/models';

/**
 * AI-powered personalized hydration calculator
 * Uses scientific research to determine optimal hydration based on individual factors
 */

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.0,
  light: 1.15,
  moderate: 1.3,
  active: 1.45,
  very_active: 1.6,
} as const;

const ACTIVITY_DESCRIPTIONS = {
  sedentary: 'Desk work, minimal physical activity',
  light: 'Light walking, occasional exercise',
  moderate: 'Regular exercise 3-4x per week',
  active: 'Daily exercise or physical job',
  very_active: 'Intense training or athletics',
} as const;

/**
 * Calculate personalized daily hydration goal
 * Based on weight, activity level, and other factors
 */
export function calculatePersonalizedHydration(profile: UserProfile): PersonalizedHydration {
  // Base calculation: 30-35ml per kg of body weight (using 33ml as baseline)
  const baselinePerKg = 33;
  const baselineGoal = Math.round(profile.weight * baselinePerKg);

  // Activity multiplier
  const activityMultiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel];
  const activityBonus = Math.round(baselineGoal * (activityMultiplier - 1));

  // Age adjustment (slightly less for older adults)
  let ageAdjustment = 0;
  if (profile.age > 65) {
    ageAdjustment = -100;
  } else if (profile.age < 25) {
    ageAdjustment = 100;
  }

  // Gender adjustment (males typically need slightly more)
  const genderAdjustment = profile.gender === 'male' ? 200 : 0;

  // Final calculation
  const dailyGoalMl = Math.round(
    (baselineGoal + activityBonus + ageAdjustment + genderAdjustment) / 50
  ) * 50; // Round to nearest 50ml

  // Clamp to reasonable range
  const clampedGoal = Math.max(1500, Math.min(5000, dailyGoalMl));

  // Generate personalized insights
  const insights = generateInsights(profile, clampedGoal);

  // Calculate hourly target (assuming 14 waking hours)
  const hourlyTarget = Math.round(clampedGoal / 14);

  return {
    dailyGoalMl: clampedGoal,
    baselineGoal,
    activityBonus,
    factors: {
      weight: {
        impact: Math.round((profile.weight - 70) * baselinePerKg),
        description: `${profile.weight}kg body weight`,
      },
      activity: {
        impact: activityBonus,
        description: ACTIVITY_DESCRIPTIONS[profile.activityLevel],
      },
      climate: {
        impact: 0, // Can be adjusted based on location
        description: 'Standard climate conditions',
      },
    },
    insights,
    hourlyTarget,
  };
}

/**
 * Generate personalized hydration insights
 */
function generateInsights(profile: UserProfile, dailyGoal: number): string[] {
  const insights: string[] = [];

  // Weight-based insight
  if (profile.weight > 85) {
    insights.push('Your body mass requires more water to stay optimally hydrated');
  } else if (profile.weight < 60) {
    insights.push('Your lighter frame needs consistent hydration throughout the day');
  }

  // Activity insight
  if (profile.activityLevel === 'very_active' || profile.activityLevel === 'active') {
    insights.push('Your active lifestyle increases water loss through sweat');
  } else if (profile.activityLevel === 'sedentary') {
    insights.push('Even with low activity, regular hydration boosts focus and energy');
  }

  // Age insight
  if (profile.age > 50) {
    insights.push('Thirst sensation decreases with age - drink before feeling thirsty');
  } else if (profile.age < 30) {
    insights.push('Optimal hydration supports peak performance and recovery');
  }

  // Timing insight
  const glassesPerDay = Math.ceil(dailyGoal / 250);
  insights.push(`Aim for ${glassesPerDay} glasses spread evenly throughout your day`);

  return insights;
}

/**
 * Get activity level label
 */
export function getActivityLabel(level: UserProfile['activityLevel']): string {
  const labels = {
    sedentary: 'Sedentary',
    light: 'Lightly Active',
    moderate: 'Moderately Active',
    active: 'Active',
    very_active: 'Very Active',
  };
  return labels[level];
}

/**
 * Get activity level description
 */
export function getActivityDescription(level: UserProfile['activityLevel']): string {
  return ACTIVITY_DESCRIPTIONS[level];
}

/**
 * Format ml to liters for display
 */
export function formatMlToLiters(ml: number): string {
  if (ml >= 1000) {
    return `${(ml / 1000).toFixed(1)}L`;
  }
  return `${ml}ml`;
}



