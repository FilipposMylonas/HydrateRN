import { getDatabase } from './database';
import { BottleSettings } from '../models';

/**
 * Get bottle settings for a user
 */
export async function getBottleSettings(userId: number): Promise<BottleSettings> {
  const db = getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT volume_ml, preset_id FROM bottle_settings WHERE user_id = ?',
    [userId]
  );

  if (!row) {
    return {
      volumeMl: null,
      presetId: null,
      hasBeenSet: false,
    };
  }

  return {
    volumeMl: row.volume_ml || null,
    presetId: row.preset_id || null,
    hasBeenSet: row.volume_ml !== null,
  };
}

/**
 * Update bottle settings
 */
export async function updateBottleSettings(
  userId: number,
  volumeMl: number | null,
  presetId: string | null
): Promise<void> {
  const db = getDatabase();
  
  // Check if settings exist
  const existing = await db.getFirstAsync<any>(
    'SELECT id FROM bottle_settings WHERE user_id = ?',
    [userId]
  );

  if (existing) {
    await db.runAsync(
      'UPDATE bottle_settings SET volume_ml = ?, preset_id = ? WHERE user_id = ?',
      [volumeMl, presetId, userId]
    );
  } else {
    await db.runAsync(
      'INSERT INTO bottle_settings (user_id, volume_ml, preset_id) VALUES (?, ?, ?)',
      [userId, volumeMl, presetId]
    );
  }
}

/**
 * Clear bottle settings
 */
export async function clearBottleSettings(userId: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync(
    'UPDATE bottle_settings SET volume_ml = NULL, preset_id = NULL WHERE user_id = ?',
    [userId]
  );
}

