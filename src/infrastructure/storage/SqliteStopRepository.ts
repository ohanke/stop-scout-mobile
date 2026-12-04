import { Stop } from '../../domain/entities/Stop';
import { IStopRepository } from '../../domain/repositories/IStopRepository';
import { GeoBoundingBox } from '../../domain/value-objects/GeoBoundingBox';
import { SqliteStopRowDto } from './dto/SqliteStopRowDto';
import { SqliteStopMapper } from './mappers/SqliteStopMapper';
import { getDatabase } from './SqliteDatabase';

export class SqliteStopRepository implements IStopRepository {
  public async initDatabase(): Promise<void> {
    await getDatabase();
  }

  public async getAllStops(): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      'SELECT stopId, stopName, stopDesc, stopLat, stopLon FROM stops'
    );
    return rows.map(SqliteStopMapper.toEntity);
  }

  public async saveStops(stops: Stop[]): Promise<void> {
    const database = await getDatabase();
    await database.withTransactionAsync(async () => {
      const statement = await database.prepareAsync(
        `INSERT OR REPLACE INTO stops (stopId, stopName, stopDesc, stopLat, stopLon)
         VALUES (?, ?, ?, ?, ?)`
      );
      try {
        for (const stop of stops) {
          const row = SqliteStopMapper.toRow(stop);
          await statement.executeAsync([
            row.stopId,
            row.stopName,
            row.stopDesc,
            row.stopLat,
            row.stopLon,
          ]);
        }
      } finally {
        await statement.finalizeAsync();
      }
    });
  }

  public async getStopsInBoundingBox(boundingBox: GeoBoundingBox): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      `SELECT stopId, stopName, stopDesc, stopLat, stopLon
       FROM stops
       WHERE stopLat BETWEEN ? AND ?
         AND stopLon BETWEEN ? AND ?`,
      [boundingBox.minLat, boundingBox.maxLat, boundingBox.minLon, boundingBox.maxLon]
    );
    return rows.map(SqliteStopMapper.toEntity);
  }

  public async getFavorites(userId: string): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      `SELECT stopId, stopName, NULL as stopDesc, stopLat, stopLon, notes
       FROM favorites
       WHERE userId = ?`,
      [userId]
    );
    return rows.map(SqliteStopMapper.toEntity);
  }

  public async saveFavorite(userId: string, stop: Stop): Promise<void> {
    const database = await getDatabase();
    const row = SqliteStopMapper.toRow(stop);

    await database.runAsync(
      `INSERT OR REPLACE INTO favorites (userId, stopId, stopName, stopLat, stopLon, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, row.stopId, row.stopName, row.stopLat, row.stopLon, row.notes ?? null]
    );
  }

  public async removeFavorite(userId: string, stopId: number): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
      'DELETE FROM favorites WHERE userId = ? AND stopId = ?',
      [userId, stopId]
    );
  }

  public async updateFavoriteNote(
    userId: string,
    stopId: number,
    note: string
  ): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
      'UPDATE favorites SET notes = ? WHERE userId = ? AND stopId = ?',
      [note, userId, stopId]
    );
  }
}
