import { User } from '../../domain/entities/User';
import { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import { IPasswordHasher } from '../../domain/repositories/IPasswordHasher';
import { BcryptPasswordHasher } from '../../infrastructure/security/BcryptPasswordHasher';
import { LoginUserUseCase } from '../LoginUserUseCase';
import { RegisterUserUseCase } from '../RegisterUserUseCase';

describe('Authentication Use Cases and BcryptPasswordHasher', () => {
  let mockAuthRepository: jest.Mocked<IAuthRepository>;
  let mockPasswordHasher: jest.Mocked<IPasswordHasher>;
  let registerUserUseCase: RegisterUserUseCase;
  let loginUserUseCase: LoginUserUseCase;

  beforeEach(() => {
    mockAuthRepository = {
      findByUsername: jest.fn(),
      createUser: jest.fn(),
    };
    mockPasswordHasher = {
      hash: jest.fn(),
      verify: jest.fn(),
    };
    registerUserUseCase = new RegisterUserUseCase(
      mockAuthRepository,
      mockPasswordHasher
    );
    loginUserUseCase = new LoginUserUseCase(mockAuthRepository, mockPasswordHasher);
  });

  describe('RegisterUserUseCase', () => {
    it('registers a new user with trimmed username and hashed password', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(null);
      mockPasswordHasher.hash.mockReturnValue('hashed-secret');
      mockAuthRepository.createUser.mockResolvedValue();

      const createdUser = await registerUserUseCase.execute('  jan_kowalski  ', 'tajne123');

      expect(mockAuthRepository.findByUsername).toHaveBeenCalledWith('jan_kowalski');
      expect(mockPasswordHasher.hash).toHaveBeenCalledWith('tajne123');
      expect(createdUser.username).toBe('jan_kowalski');
      expect(createdUser.passwordHash).toBe('hashed-secret');
      expect(mockAuthRepository.createUser).toHaveBeenCalledWith(createdUser);
    });

    it('throws error when username is empty or password has fewer than 4 characters', async () => {
      await expect(registerUserUseCase.execute('   ', '1234')).rejects.toThrow(
        'Hasło musi mieć co najmniej 4 znaki'
      );
      await expect(registerUserUseCase.execute('jan', '123')).rejects.toThrow(
        'Hasło musi mieć co najmniej 4 znaki'
      );
    });

    it('throws error when username already exists', async () => {
      const existingUser: User = {
        id: '1',
        username: 'jan',
        passwordHash: 'hash',
      };
      mockAuthRepository.findByUsername.mockResolvedValue(existingUser);

      await expect(registerUserUseCase.execute('jan', '1234')).rejects.toThrow(
        'Użytkownik o podanym loginie już istnieje.'
      );
    });
  });

  describe('LoginUserUseCase', () => {
    it('returns the user when credentials match', async () => {
      const storedUser: User = {
        id: '42',
        username: 'ania',
        passwordHash: 'stored-hash',
      };
      mockAuthRepository.findByUsername.mockResolvedValue(storedUser);
      mockPasswordHasher.verify.mockReturnValue(true);

      const authenticatedUser = await loginUserUseCase.execute(' ania ', 'haslo');

      expect(mockAuthRepository.findByUsername).toHaveBeenCalledWith('ania');
      expect(mockPasswordHasher.verify).toHaveBeenCalledWith('haslo', 'stored-hash');
      expect(authenticatedUser).toEqual(storedUser);
    });

    it('throws error when user does not exist or password verification fails', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(null);
      await expect(loginUserUseCase.execute('nieznany', 'haslo')).rejects.toThrow(
        'Nieprawidłowy login lub hasło.'
      );

      const storedUser: User = {
        id: '42',
        username: 'ania',
        passwordHash: 'stored-hash',
      };
      mockAuthRepository.findByUsername.mockResolvedValue(storedUser);
      mockPasswordHasher.verify.mockReturnValue(false);

      await expect(loginUserUseCase.execute('ania', 'zlehaslo')).rejects.toThrow(
        'Nieprawidłowy login lub hasło.'
      );
    });
  });

  describe('BcryptPasswordHasher', () => {
    it('hashes and verifies plain text passwords safely', () => {
      const passwordHasher = new BcryptPasswordHasher();
      const passwordHash = passwordHasher.hash('bezpieczneHaslo1');

      expect(passwordHash).not.toBe('bezpieczneHaslo1');
      expect(passwordHasher.verify('bezpieczneHaslo1', passwordHash)).toBe(true);
      expect(passwordHasher.verify('inneHaslo', passwordHash)).toBe(false);
    });
  });
});
