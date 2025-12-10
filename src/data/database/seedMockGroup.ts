import { getDatabase } from './database';

/**
 * Seed the mock "Hydration Squad" group that users can join with code "HYDRATE"
 */
export async function seedMockGroup(): Promise<void> {
  const db = getDatabase();
  
  // Check if mock group already exists
  const existing = await db.getFirstAsync<any>(
    'SELECT id FROM groups WHERE invite_code = ?',
    ['HYDRATE']
  );

  if (existing) {
    return; // Already exists
  }

  // Create mock users for the group
  const mockUsers = [
    { name: 'Alice', email: 'alice@example.com' },
    { name: 'Bob', email: 'bob@example.com' },
  ];

  const userIds: number[] = [];

  // Create mock users if they don't exist
  for (const mockUser of mockUsers) {
    const existingUser = await db.getFirstAsync<any>(
      'SELECT id FROM users WHERE email = ?',
      [mockUser.email]
    );

    if (!existingUser) {
      const now = new Date().toISOString();
      const result = await db.runAsync(
        `INSERT INTO users (name, email, height, weight, age, gender, activity_level, needs_onboarding, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [mockUser.name, mockUser.email, 165, 60, 28, 'female', 'moderate', 0, now]
      );
      userIds.push(result.lastInsertRowId);
    } else {
      userIds.push(existingUser.id);
    }
  }

  if (userIds.length === 0) {
    return; // No users created
  }

  // Create the group
  const now = new Date().toISOString();
  const groupResult = await db.runAsync(
    `INSERT INTO groups (name, invite_code, created_by, created_at)
     VALUES (?, ?, ?, ?)`,
    ['Hydration Squad', 'HYDRATE', userIds[0], now]
  );

  const groupId = groupResult.lastInsertRowId;

  // Add all mock users to the group
  for (const userId of userIds) {
    await db.runAsync(
      `INSERT OR IGNORE INTO group_members (group_id, user_id, joined_at)
       VALUES (?, ?, ?)`,
      [groupId, userId, now]
    );
  }
}
