import { db } from './init';
import { Favorite } from '../types';

export function addFavorite(favorite: Favorite): void {
  db.runSync(
    `INSERT OR REPLACE INTO favorites (eventId, userId, createdAt) VALUES (?, ?, ?)`,
    [favorite.eventId, favorite.userId, favorite.createdAt]
  );
}

export function removeFavorite(eventId: string, userId: string): void {
  db.runSync(
    `DELETE FROM favorites WHERE eventId = ? AND userId = ?`,
    [eventId, userId]
  );
}

export function getFavoritesByUser(userId: string): Favorite[] {
  return db.getAllSync<Favorite>(
    `SELECT * FROM favorites WHERE userId = ? ORDER BY createdAt DESC`,
    [userId]
  );
}

export function isUserFavorite(eventId: string, userId: string): boolean {
  const rows = db.getAllSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM favorites WHERE eventId = ? AND userId = ?`,
    [eventId, userId]
  );
  return rows[0].count > 0;
}
