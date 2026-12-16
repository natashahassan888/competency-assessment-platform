import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRole } from '../../database/entities';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const createMocks = () => {
    const userRepo = {
      findOne: jest.fn(),
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => ({ id: 'user-1', ...v })),
      createQueryBuilder: jest.fn(),
    };
    const candidateRepo = {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => v),
    };
    const recruiterRepo = {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => v),
    };
    const jwtService = {
      sign: jest.fn(() => 'mock.jwt.token'),
    } as unknown as JwtService;
    const auditService = {
      log: jest.fn(async () => undefined),
    };
    const service = new AuthService(
      userRepo as any,
      candidateRepo as any,
      recruiterRepo as any,
      jwtService,
      auditService as any,
    );
    return { service, userRepo, candidateRepo, recruiterRepo, auditService };
  };

  it('rejects self-registration as ADMIN', async () => {
    const { service, userRepo } = createMocks();
    userRepo.findOne.mockResolvedValue(null);

    await expect(
      service.register({
        email: 'admin2@test.com',
        password: 'Password123',
        fullName: 'Fake Admin',
        role: UserRole.ADMIN,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate email registration', async () => {
    const { service, userRepo } = createMocks();
    userRepo.findOne.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.register({
        email: 'dup@test.com',
        password: 'Password123',
        fullName: 'Dup User',
        role: UserRole.CANDIDATE,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('registers candidate and returns signed JWT', async () => {
    const { service, userRepo, candidateRepo } = createMocks();
    userRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 'user-1',
        email: 'jane@test.com',
        fullName: 'Jane Doe',
        role: UserRole.CANDIDATE,
        isActive: true,
      });

    const result = await service.register({
      email: 'jane@test.com',
      password: 'Password123',
      fullName: 'Jane Doe',
      role: UserRole.CANDIDATE,
      skills: ['TypeScript', 'React'],
    });

    expect(candidateRepo.save).toHaveBeenCalled();
    expect(result.accessToken).toBe('mock.jwt.token');
    expect(result.user.email).toBe('jane@test.com');
  });

  it('validates bcrypt password on login', async () => {
    const { service, userRepo } = createMocks();
    const hash = await bcrypt.hash('Secret@123', 6);
    userRepo.createQueryBuilder.mockReturnValue({
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'jane@test.com',
        passwordHash: hash,
        role: UserRole.CANDIDATE,
        isActive: true,
      }),
    });
    userRepo.findOne.mockResolvedValue({
      id: 'user-1',
      email: 'jane@test.com',
      role: UserRole.CANDIDATE,
      isActive: true,
    });

    const ok = await service.login({ email: 'jane@test.com', password: 'Secret@123' });
    expect(ok.accessToken).toBe('mock.jwt.token');

    await expect(
      service.login({ email: 'jane@test.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
