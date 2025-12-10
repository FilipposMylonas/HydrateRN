import * as SQLite from 'expo-sqlite';
import { ChallengeModel, EntryModel, UserModel, FriendGroupModel, UserProfile } from '../models';
import { seedMockGroup } from './seedMockGroup';

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Initialize and open the database
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    return db;
  }

  db = await SQLite.openDatabaseAsync('hydrate.db');
  await createTables();
  await seedInitialData();
  return db;
}

/**
 * Get the database instance
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Create all database tables
 */
async function createTables(): Promise<void> {
  if (!db) return;

  // Users table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      avatar_url TEXT,
      height INTEGER,
      weight INTEGER,
      age INTEGER,
      gender TEXT,
      activity_level TEXT,
      needs_onboarding INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    );
  `);

  // Challenges table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      unit TEXT NOT NULL,
      daily_goal INTEGER NOT NULL,
      is_active INTEGER DEFAULT 1,
      is_custom INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Entries table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      photo_path TEXT,
      note TEXT,
      logged_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (challenge_id) REFERENCES challenges(id)
    );
  `);

  // Groups table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // Group members junction table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS group_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      joined_at TEXT NOT NULL,
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Weekly results table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS weekly_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      winner_id INTEGER NOT NULL,
      week_number INTEGER NOT NULL,
      year INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      calculated_at TEXT NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (challenge_id) REFERENCES challenges(id),
      FOREIGN KEY (winner_id) REFERENCES users(id)
    );
  `);

  // Bottle settings table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS bottle_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      volume_ml INTEGER,
      preset_id TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Create indexes for better performance
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_entries_user_id ON entries(user_id);
    CREATE INDEX IF NOT EXISTS idx_entries_challenge_id ON entries(challenge_id);
    CREATE INDEX IF NOT EXISTS idx_entries_logged_at ON entries(logged_at);
    CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON group_members(group_id);
    CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON group_members(user_id);
  `);
}

/**
 * Seed initial data
 */
async function seedInitialData(): Promise<void> {
  if (!db) return;

  // Check if data already exists
  const challengeCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM challenges'
  );
  
  if (challengeCount && challengeCount.count > 0) {
    // Data already seeded, but ensure mock group exists
    await seedMockGroup();
    return;
  }

  // Seed default hydration challenge
  await db.runAsync(
    `INSERT INTO challenges (type_id, name, icon, color, unit, daily_goal, is_active, is_custom, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['hydration', 'Hydration', 'droplets', '#007AFF', 'ml', 2000, 1, 0, new Date().toISOString()]
  );

  // Seed mock group
  await seedMockGroup();
}

/**
 * Helper to convert database row to UserModel
 */
export function rowToUser(row: any): UserModel {
  return {
    id: row.id,
    name: row.name,
    email: row.email || undefined,
    avatarUrl: row.avatar_url || undefined,
    createdAt: new Date(row.created_at),
  };
}

/**
 * Helper to convert database row to ChallengeModel
 */
export function rowToChallenge(row: any): ChallengeModel {
  return {
    id: row.id,
    typeId: row.type_id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    unit: row.unit,
    dailyGoal: row.daily_goal,
    isActive: row.is_active === 1,
    isCustom: row.is_custom === 1,
    createdAt: new Date(row.created_at),
  };
}

/**
 * Helper to convert database row to EntryModel
 */
export function rowToEntry(row: any): EntryModel {
  return {
    id: row.id,
    userId: row.user_id,
    challengeId: row.challenge_id,
    amount: row.amount,
    photoPath: row.photo_path || undefined,
    note: row.note || undefined,
    loggedAt: new Date(row.logged_at),
  };
}

/**
 * Helper to convert database row to FriendGroupModel
 */
export function rowToGroup(row: any): FriendGroupModel {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.invite_code,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    members: [], // Will be populated separately
  };
}

/**
 * Close the database connection
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}

