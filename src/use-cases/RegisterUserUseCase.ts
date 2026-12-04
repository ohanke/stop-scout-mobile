import { User } from '../domain/entities/User';
import { IAuthRepository } from '../domain/repositories/IAuthRepository';
import { IPasswordHasher } from '../domain/repositories/IPasswordHasher';

export class RegisterUserUseCase {
  constructor(
    private readonly authRepository: IAuthRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  public async execute(username: string, password: string): Promise<User> {
    const trimmedUsername = username.trim();

    if (!trimmedUsername || password.length < 4) {
      throw new Error('Hasło musi mieć co najmniej 4 znaki, a login nie może być pusty.');
    }

    const existingUser = await this.authRepository.findByUsername(trimmedUsername);
    if (existingUser) {
      throw new Error('Użytkownik o podanym loginie już istnieje.');
    }

    const passwordHash = this.passwordHasher.hash(password);

    const newUser: User = {
      id: Date.now().toString(),
      username: trimmedUsername,
      passwordHash,
    };

    await this.authRepository.createUser(newUser);
    return newUser;
  }
}
