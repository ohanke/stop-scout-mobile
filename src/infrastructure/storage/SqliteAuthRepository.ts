import { User } from '../../domain/entities/User';
import { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import { getDatabase } from './SqliteDatabase';

export class SqliteAuthRepository implements IAuthRepository {
  public async findByUsername(username: string): Promise<User | null> {
    const database = await getDatabase();
    const user = await database.getFirstAsync<User>(
      'SELECT id, username, passwordHash FROM users WHERE username = ?',
      [username]
    );
    return user || null;
  }

  public async createUser(user: User): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
      'INSERT INTO users (id, username, passwordHash) VALUES (?, ?, ?)',
      [user.id, user.username, user.passwordHash]
    );
  }
}
