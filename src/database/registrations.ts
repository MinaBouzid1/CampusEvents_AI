import { db } from './init';
import { Registration } from '../types';

export function createRegistration(registration: Registration): void {
  db.runSync(
    `INSERT INTO registrations (id, eventId, userId, createdAt, status) VALUES (?, ?, ?, ?, ?)`,
    [registration.id, registration.eventId, registration.userId, registration.createdAt, registration.status]
  );
}

export function cancelRegistration(eventId: string, userId: string): void {
  db.runSync(
    `UPDATE registrations SET status = 'cancelled' WHERE eventId = ? AND userId = ?`,
    [eventId, userId]
  );
}

export function deleteRegistration(eventId: string, userId: string): void {
  db.runSync(
    `DELETE FROM registrations WHERE eventId = ? AND userId = ?`,
    [eventId, userId]
  );
}

export function getRegistrationsByUser(userId: string): Registration[] {
  return db.getAllSync<Registration>(
    `SELECT * FROM registrations WHERE userId = ? AND status = 'confirmed' ORDER BY createdAt DESC`,
    [userId]
  );
}

export function isUserRegistered(eventId: string, userId: string): boolean {
  const rows = db.getAllSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM registrations WHERE eventId = ? AND userId = ? AND status = 'confirmed'`,
    [eventId, userId]
  );
  return rows[0].count > 0;
}

export function getRegistrationsByEvent(eventId: string): Registration[] {
  return db.getAllSync<Registration>(
    `SELECT * FROM registrations WHERE eventId = ? AND status = 'confirmed'`,
    [eventId]
  );
}
