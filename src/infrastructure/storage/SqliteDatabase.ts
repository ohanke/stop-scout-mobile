import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      try {
        const database = await SQLite.openDatabaseAsync('stopscout.db');
        await database.execAsync(`
          PRAGMA journal_mode = WAL;

          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY NOT NULL,
            username TEXT UNIQUE NOT NULL,
            passwordHash TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS stops (
            stopId INTEGER PRIMARY KEY NOT NULL,
            stopName TEXT NOT NULL,
            stopDesc TEXT,
            stopLat REAL NOT NULL,
            stopLon REAL NOT NULL
          );

          CREATE TABLE IF NOT EXISTS favorites (
            userId TEXT NOT NULL,
            stopId INTEGER NOT NULL,
            stopName TEXT NOT NULL,
            stopLat REAL NOT NULL,
            stopLon REAL NOT NULL,
            notes TEXT,
            PRIMARY KEY (userId, stopId),
            FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
          );

          CREATE INDEX IF NOT EXISTS idx_stops_coords ON stops (stopLat, stopLon);
        `);
        return database;
      } catch (error) {
        databasePromise = null;
        throw error;
      }
    })();
  }

  return databasePromise;
}
