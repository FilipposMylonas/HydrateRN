import { getDatabase, rowToChallenge } from './database';
import { ChallengeModel, DailyProgress } from '../models';

/**
 * Get all challenges
 */
export async function getAllChallenges(): Promise<ChallengeModel[]> {
  const db = getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM challenges WHERE is_active = 1 ORDER BY created_at'
  );
  return rows.map(rowToChallenge);
}

/**
 * Get challenge by type ID
 */
export async function getChallengeByTypeId(typeId: string): Promise<ChallengeModel | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM challenges WHERE type_id = ?',
    [typeId]
  );
  return row ? rowToChallenge(row) : null;
}

/**
 * Get challenge by ID
 */
export async function getChallengeById(id: number): Promise<ChallengeModel | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM challenges WHERE id = ?',
    [id]
  );
  return row ? rowToChallenge(row) : null;
}

/**
 * Update challenge daily goal
 */
export async function updateChallengeGoal(challengeId: number, dailyGoal: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync(
    'UPDATE challenges SET daily_goal = ? WHERE id = ?',
    [dailyGoal, challengeId]
  );
}

/**
 * Get daily progress for a user and challenge
 */
export async function getDailyProgress(userId: number, challengeId: number): Promise<DailyProgress | null> {
  const db = getDatabase();
  
  const challenge = await getChallengeById(challengeId);
  if (!challenge) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString();

  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
     FROM entries 
     WHERE user_id = ? AND challenge_id = ? AND logged_at >= ? AND logged_at < ?`,
    [userId, challengeId, todayStr, tomorrowStr]
  );

  const currentAmount = row?.total || 0;
  const percentage = challenge.dailyGoal > 0 ? currentAmount / challenge.dailyGoal : 0;

  return {
    challenge,
    currentAmount,
    dailyGoal: challenge.dailyGoal,
    percentage: Math.min(percentage, 1),
  };
}

/**
 * Get all daily progress for a user
 */
export async function getAllDailyProgress(userId: number): Promise<DailyProgress[]> {
  const db = getDatabase();
  const challenges = await getAllChallenges();
  
  const progressPromises = challenges.map(challenge => 
    getDailyProgress(userId, challenge.id)
  );
  
  const progressList = await Promise.all(progressPromises);
  return progressList.filter((p): p is DailyProgress => p !== null);
}

