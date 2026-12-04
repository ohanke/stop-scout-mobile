import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '../../domain/repositories/IPasswordHasher';

let isFallbackRegistered = false;

function ensureRandomFallback(): void {
  if (isFallbackRegistered) {
    return;
  }
  isFallbackRegistered = true;

  bcrypt.setRandomFallback((length: number) => {
    const randomBytes = new Uint8Array(length);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const expoCrypto = require('expo-crypto');
      if (expoCrypto && typeof expoCrypto.getRandomValues === 'function') {
        expoCrypto.getRandomValues(randomBytes);
        return Array.from(randomBytes);
      }
    } catch {
      // Fallback na wypadek wywołania przed inicjalizacją mostka natywnego (np. testy / SSR / Fast Refresh)
    }

    for (let index = 0; index < length; index++) {
      randomBytes[index] = Math.floor(Math.random() * 256);
    }
    return Array.from(randomBytes);
  });
}

export class BcryptPasswordHasher implements IPasswordHasher {
  private readonly saltRounds = 10;

  public hash(plainText: string): string {
    ensureRandomFallback();
    const salt = bcrypt.genSaltSync(this.saltRounds);
    return bcrypt.hashSync(plainText, salt);
  }

  public verify(plainText: string, hash: string): boolean {
    ensureRandomFallback();
    return bcrypt.compareSync(plainText, hash);
  }
}
