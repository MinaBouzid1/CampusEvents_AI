import { db } from './init';
import { LLMResult, LLMResultType } from '../types';

export function saveLLMResult(result: LLMResult): void {
  db.runSync(
    `INSERT INTO llm_results (id, eventId, userId, type, inputText, outputText, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [result.id, result.eventId || null, result.userId, result.type, result.inputText, result.outputText, result.createdAt]
  );
}

export function getLLMResultsByUser(userId: string): LLMResult[] {
  return db.getAllSync<LLMResult>(
    `SELECT * FROM llm_results WHERE userId = ? ORDER BY createdAt DESC`,
    [userId]
  );
}

export function getLLMResultByType(userId: string, type: LLMResultType, inputText: string): LLMResult | null {
  const rows = db.getAllSync<LLMResult>(
    `SELECT * FROM llm_results WHERE userId = ? AND type = ? AND inputText = ? ORDER BY createdAt DESC LIMIT 1`,
    [userId, type, inputText]
  );
  return rows.length > 0 ? rows[0] : null;
}

export function deleteOldLLMResults(userId: string, maxAgeHours: number = 24): void {
  const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
  db.runSync(
    `DELETE FROM llm_results WHERE userId = ? AND createdAt < ?`,
    [userId, cutoff]
  );
}
