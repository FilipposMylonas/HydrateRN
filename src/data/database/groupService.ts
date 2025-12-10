import { getDatabase, rowToGroup, rowToUser } from './database';
import { FriendGroupModel, LeaderboardEntry } from '../models';
import { getWeeklyTotal } from './entryService';

/**
 * Get all groups for a user
 */
export async function getUserGroups(userId: number): Promise<FriendGroupModel[]> {
  const db = getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT DISTINCT g.* 
     FROM groups g
     INNER JOIN group_members gm ON g.id = gm.group_id
     WHERE gm.user_id = ?
     ORDER BY g.created_at DESC`,
    [userId]
  );

  const groups = rows.map(rowToGroup);
  
  // Load members for each group
  for (const group of groups) {
    group.members = await getGroupMembers(group.id);
  }

  return groups;
}

/**
 * Get group by ID
 */
export async function getGroupById(groupId: number): Promise<FriendGroupModel | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM groups WHERE id = ?',
    [groupId]
  );

  if (!row) return null;

  const group = rowToGroup(row);
  group.members = await getGroupMembers(groupId);
  return group;
}

/**
 * Get group by invite code
 */
export async function getGroupByInviteCode(inviteCode: string): Promise<FriendGroupModel | null> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM groups WHERE invite_code = ?',
    [inviteCode.toUpperCase()]
  );

  if (!row) return null;

  const group = rowToGroup(row);
  group.members = await getGroupMembers(group.id);
  return group;
}

/**
 * Get members of a group
 */
export async function getGroupMembers(groupId: number) {
  const db = getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT u.* 
     FROM users u
     INNER JOIN group_members gm ON u.id = gm.user_id
     WHERE gm.group_id = ?
     ORDER BY gm.joined_at`,
    [groupId]
  );
  return rows.map(rowToUser);
}

/**
 * Create a new group
 */
export async function createGroup(name: string, createdBy: number): Promise<FriendGroupModel> {
  const db = getDatabase();
  const now = new Date().toISOString();
  
  // Generate unique invite code
  let inviteCode = '';
  let isUnique = false;
  while (!isUnique) {
    inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const existing = await db.getFirstAsync<any>(
      'SELECT id FROM groups WHERE invite_code = ?',
      [inviteCode]
    );
    if (!existing) {
      isUnique = true;
    }
  }

  const result = await db.runAsync(
    `INSERT INTO groups (name, invite_code, created_by, created_at)
     VALUES (?, ?, ?, ?)`,
    [name, inviteCode, createdBy, now]
  );

  const groupId = result.lastInsertRowId;

  // Add creator as member
  await db.runAsync(
    `INSERT INTO group_members (group_id, user_id, joined_at)
     VALUES (?, ?, ?)`,
    [groupId, createdBy, now]
  );

  const group = await getGroupById(groupId);
  return group!;
}

/**
 * Join a group
 */
export async function joinGroup(userId: number, inviteCode: string): Promise<FriendGroupModel | null> {
  const db = getDatabase();
  
  const group = await getGroupByInviteCode(inviteCode);
  if (!group) return null;

  // Check if already a member
  const existing = await db.getFirstAsync<any>(
    'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
    [group.id, userId]
  );

  if (existing) {
    return group; // Already a member
  }

  // Add user to group
  await db.runAsync(
    `INSERT INTO group_members (group_id, user_id, joined_at)
     VALUES (?, ?, ?)`,
    [group.id, userId, new Date().toISOString()]
  );

  // Reload group with updated members
  return await getGroupById(group.id);
}

/**
 * Get leaderboard for a group and challenge
 */
export async function getLeaderboard(
  groupId: number,
  challengeId: number,
  currentUserId: number
): Promise<LeaderboardEntry[]> {
  const db = getDatabase();
  
  const members = await getGroupMembers(groupId);
  
  // Get weekly totals for each member
  const entries = await Promise.all(
    members.map(async (user) => {
      const weeklyTotal = await getWeeklyTotal(user.id, challengeId);
      
      // Get win count (weeks where this user won)
      const winCount = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count 
         FROM weekly_results 
         WHERE group_id = ? AND challenge_id = ? AND winner_id = ?`,
        [groupId, challengeId, user.id]
      );

      return {
        user,
        weeklyTotal,
        winCount: winCount?.count || 0,
        isCurrentUser: user.id === currentUserId,
      };
    })
  );

  // Sort by weekly total descending
  entries.sort((a, b) => b.weeklyTotal - a.weeklyTotal);

  // Add ranks
  return entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

