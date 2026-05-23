import { db } from './init';
import { Event, EventCategory } from '../types';

export function createEvent(event: Event): void {
  db.runSync(
    `INSERT INTO events (id, title, description, category, startDateTime, endDateTime, locationName, locationAddress, organizerName, capacity, registeredCount, imageUrl, tags, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.title,
      event.description,
      event.category,
      event.startDateTime,
      event.endDateTime || null,
      event.locationName,
      event.locationAddress || null,
      event.organizerName,
      event.capacity || null,
      event.registeredCount,
      event.imageUrl || null,
      event.tags ? JSON.stringify(event.tags) : null,
      event.createdAt,
    ]
  );
}

export function updateEvent(event: Event): void {
  db.runSync(
    `UPDATE events SET
      title = ?, description = ?, category = ?, startDateTime = ?, endDateTime = ?,
      locationName = ?, locationAddress = ?, organizerName = ?, capacity = ?,
      imageUrl = ?, tags = ?
     WHERE id = ?`,
    [
      event.title,
      event.description,
      event.category,
      event.startDateTime,
      event.endDateTime || null,
      event.locationName,
      event.locationAddress || null,
      event.organizerName,
      event.capacity || null,
      event.imageUrl || null,
      event.tags ? JSON.stringify(event.tags) : null,
      event.id,
    ]
  );
}

export function deleteEvent(id: string): void {
  db.runSync('DELETE FROM favorites WHERE eventId = ?', [id]);
  db.runSync('DELETE FROM registrations WHERE eventId = ?', [id]);
  db.runSync('DELETE FROM events WHERE id = ?', [id]);
}

export function getAllEvents(): Event[] {
  const rows = db.getAllSync<any>('SELECT * FROM events ORDER BY startDateTime DESC');
  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  }));
}

export function getEventById(id: string): Event | null {
  const rows = db.getAllSync<any>('SELECT * FROM events WHERE id = ?', [id]);
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  };
}

export function searchEvents(query: string): Event[] {
  const rows = db.getAllSync<any>(
    `SELECT * FROM events WHERE title LIKE ? ORDER BY startDateTime DESC`,
    [`%${query}%`]
  );
  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  }));
}

export function getEventsByCategory(category: EventCategory): Event[] {
  const rows = db.getAllSync<any>(
    'SELECT * FROM events WHERE category = ? ORDER BY startDateTime DESC',
    [category]
  );
  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  }));
}

export function getUpcomingEvents(): Event[] {
  const now = new Date().toISOString();
  const rows = db.getAllSync<any>(
    'SELECT * FROM events WHERE startDateTime >= ? ORDER BY startDateTime ASC',
    [now]
  );
  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  }));
}

export function getPastEvents(): Event[] {
  const now = new Date().toISOString();
  const rows = db.getAllSync<any>(
    'SELECT * FROM events WHERE startDateTime < ? ORDER BY startDateTime DESC',
    [now]
  );
  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    capacity: row.capacity !== null ? row.capacity : undefined,
    endDateTime: row.endDateTime || undefined,
    locationAddress: row.locationAddress || undefined,
    imageUrl: row.imageUrl || undefined,
  }));
}

export function incrementRegisteredCount(eventId: string): void {
  db.runSync(
    'UPDATE events SET registeredCount = registeredCount + 1 WHERE id = ?',
    [eventId]
  );
}

export function decrementRegisteredCount(eventId: string): void {
  db.runSync(
    'UPDATE events SET registeredCount = registeredCount - 1 WHERE id = ?',
    [eventId]
  );
}
