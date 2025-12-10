import { getDatabase, rowToEntry, rowToChallenge } from './database';
import { EntryModel } from '../models';

/**
 * Create a new entry
 */
export async function createEntry(
  userId: number,
  challengeId: number,
  amount: number,
  photoPath?: string,
  note?: string
): Promise<EntryModel> {
  const db = getDatabase();
  const now = new Date().toISOString();

  const result = await db.runAsync(
    `INSERT INTO entries (user_id, challenge_id, amount, photo_path, note, logged_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, challengeId, amount, photoPath || null, note || null, now]
  );

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM entries WHERE id = ?',
    [result.lastInsertRowId]
  );

  return rowToEntry(row!);
}

/**
 * Get entries for a user
 */
export async function getUserEntries(userId: number, limit?: number): Promise<EntryModel[]> {
  const db = getDatabase();
  const query = limit
    ? `SELECT * FROM entries WHERE user_id = ? ORDER BY logged_at DESC LIMIT ?`
    : `SELECT * FROM entries WHERE user_id = ? ORDER BY logged_at DESC`;
  
  const rows = await db.getAllAsync<any>(
    query,
    limit ? [userId, limit] : [userId]
  );
  
  return rows.map(rowToEntry);
}

/**
 * Get today's entries for a user
 */
export async function getTodayEntries(userId: number): Promise<EntryModel[]> {
  const db = getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString();

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM entries 
     WHERE user_id = ? AND logged_at >= ? AND logged_at < ?
     ORDER BY logged_at DESC`,
    [userId, todayStr, tomorrowStr]
  );

  return rows.map(rowToEntry);
}

/**
 * Get entries for a user and challenge
 */
export async function getEntriesByChallenge(
  userId: number,
  challengeId: number,
  limit?: number
): Promise<EntryModel[]> {
  const db = getDatabase();
  const query = limit
    ? `SELECT * FROM entries 
       WHERE user_id = ? AND challenge_id = ? 
       ORDER BY logged_at DESC LIMIT ?`
    : `SELECT * FROM entries 
       WHERE user_id = ? AND challenge_id = ? 
       ORDER BY logged_at DESC`;
  
  const rows = await db.getAllAsync<any>(
    query,
    limit ? [userId, challengeId, limit] : [userId, challengeId]
  );
  
  return rows.map(rowToEntry);
}

/**
 * Get weekly total for a user and challenge
 */
export async function getWeeklyTotal(userId: number, challengeId: number): Promise<number> {
  const db = getDatabase();
  
  // Get start of current week (Sunday)
  const today = new Date();
  const day = today.getDay();
  const diff = today.getDate() - day;
  const weekStart = new Date(today);
  weekStart.setDate(diff);
  weekStart.setHours(0, 0, 0, 0);
  
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
     FROM entries 
     WHERE user_id = ? AND challenge_id = ? AND logged_at >= ? AND logged_at < ?`,
    [userId, challengeId, weekStart.toISOString(), weekEnd.toISOString()]
  );

  return row?.total || 0;
}

