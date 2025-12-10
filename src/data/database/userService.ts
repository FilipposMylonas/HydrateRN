import { getDatabase, rowToUser } from './database';
import { UserModel, UserProfile } from '../models';

/**
 * Get current user
 */
export async function getCurrentUser(): Promise<UserModel | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM users ORDER BY id LIMIT 1'
  );
  return row ? rowToUser(row) : null;
}

/**
 * Create a new user
 */
export async function createUser(profile: UserProfile): Promise<UserModel> {
  const db = getDatabase();
  const now = new Date().toISOString();
  
  const result = await db.runAsync(
    `INSERT INTO users (name, email, height, weight, age, gender, activity_level, needs_onboarding, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.name,
      null,
      profile.height,
      profile.weight,
      profile.age,
      profile.gender,
      profile.activityLevel,
      0, // onboarding complete
      now,
    ]
  );

  const user = await db.getFirstAsync<any>(
    'SELECT * FROM users WHERE id = ?',
    [result.lastInsertRowId]
  );

  return rowToUser(user!);
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId: number, profile: Partial<UserProfile>): Promise<void> {
  const db = getDatabase();
  const updates: string[] = [];
  const values: any[] = [];

  if (profile.name !== undefined) {
    updates.push('name = ?');
    values.push(profile.name);
  }
  if (profile.height !== undefined) {
    updates.push('height = ?');
    values.push(profile.height);
  }
  if (profile.weight !== undefined) {
    updates.push('weight = ?');
    values.push(profile.weight);
  }
  if (profile.age !== undefined) {
    updates.push('age = ?');
    values.push(profile.age);
  }
  if (profile.gender !== undefined) {
    updates.push('gender = ?');
    values.push(profile.gender);
  }
  if (profile.activityLevel !== undefined) {
    updates.push('activity_level = ?');
    values.push(profile.activityLevel);
  }

  if (updates.length > 0) {
    values.push(userId);
    await db.runAsync(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
  }
}

/**
 * Update user name
 */
export async function updateUserName(userId: number, name: string): Promise<void> {
  const db = getDatabase();
  await db.runAsync('UPDATE users SET name = ? WHERE id = ?', [name, userId]);
}

/**
 * Mark onboarding as complete
 */
export async function completeOnboarding(userId: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync('UPDATE users SET needs_onboarding = ? WHERE id = ?', [0, userId]);
}

/**
 * Check if user needs onboarding
 */
export async function needsOnboarding(userId: number): Promise<boolean> {
  const db = getDatabase();
  const row = await db.getFirstAsync<{ needs_onboarding: number }>(
    'SELECT needs_onboarding FROM users WHERE id = ?',
    [userId]
  );
  return row ? row.needs_onboarding === 1 : true;
}

/**
 * Get user profile data
 */
export async function getUserProfile(userId: number): Promise<UserProfile | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT height, weight, age, gender, activity_level FROM users WHERE id = ?',
    [userId]
  );

  if (!row) return null;

  return {
    name: '', // Will be filled from user model
    height: row.height,
    weight: row.weight,
    age: row.age,
    gender: row.gender,
    activityLevel: row.activity_level,
  };
}

