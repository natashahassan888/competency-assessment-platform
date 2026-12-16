import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import {
  CandidateProfile,
  RecruiterProfile,
  User,
  UserRole,
} from '../../database/entities';
import { AuditService } from '../audit/audit.service';
import { LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(CandidateProfile) private readonly candidateRepo: Repository<CandidateProfile>,
    @InjectRepository(RecruiterProfile) private readonly recruiterRepo: Repository<RecruiterProfile>,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const role = dto.role ?? UserRole.CANDIDATE;
    if (role === UserRole.ADMIN) {
      throw new BadRequestException('Administrator accounts cannot be self-registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      fullName: dto.fullName.trim(),
      role,
    });
    const savedUser = await this.userRepo.save(user);

    if (role === UserRole.CANDIDATE) {
      const profile = this.candidateRepo.create({
        userId: savedUser.id,
        headline: dto.headline || 'Aspiring Technical Specialist',
        skills: dto.skills || [],
      });
      await this.candidateRepo.save(profile);
    } else if (role === UserRole.RECRUITER) {
      const profile = this.recruiterRepo.create({
        userId: savedUser.id,
        companyName: dto.companyName || 'Hiring Partner',
        isVerified: false,
      });
      await this.recruiterRepo.save(profile);
    }

    await this.auditService.log({
      actorId: savedUser.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: savedUser.id,
      metadata: { role: savedUser.role },
    });

    return this.buildAuthResponse(savedUser.id);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = LOWER(:email)', { email: dto.email.trim() })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated by an administrator');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user.id);
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['candidateProfile', 'recruiterProfile'],
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['candidateProfile', 'recruiterProfile'],
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (dto.fullName) {
      user.fullName = dto.fullName.trim();
      await this.userRepo.save(user);
    }

    if (user.role === UserRole.CANDIDATE) {
      const profile =
        user.candidateProfile ??
        this.candidateRepo.create({ userId: user.id });
      if (dto.headline !== undefined) profile.headline = dto.headline;
      if (dto.bio !== undefined) profile.bio = dto.bio;
      if (dto.skills !== undefined) profile.skills = dto.skills;
      if (dto.experienceYears !== undefined) profile.experienceYears = dto.experienceYears;
      if (dto.resumeText !== undefined) profile.resumeText = dto.resumeText;
      if (dto.portfolioUrl !== undefined) profile.portfolioUrl = dto.portfolioUrl;
      await this.candidateRepo.save(profile);
    } else if (user.role === UserRole.RECRUITER) {
      const profile =
        user.recruiterProfile ??
        this.recruiterRepo.create({ userId: user.id });
      if (dto.companyName !== undefined) profile.companyName = dto.companyName;
      if (dto.companyWebsite !== undefined) profile.companyWebsite = dto.companyWebsite;
      if (dto.industry !== undefined) profile.industry = dto.industry;
      if (dto.department !== undefined) profile.department = dto.department;
      await this.recruiterRepo.save(profile);
    }

    return this.getProfile(userId);
  }

  private async buildAuthResponse(userId: string) {
    const user = await this.getProfile(userId);
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
      user,
    };
  }
}
