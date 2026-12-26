import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Certificate } from '../../database/entities';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CertificatesService {
  constructor(
    @InjectRepository(Certificate)
    private readonly certRepo: Repository<Certificate>,
    private readonly auditService: AuditService,
  ) {}

  findByCandidate(candidateId: string) {
    return this.certRepo.find({
      where: { candidateId },
      relations: ['assessment', 'candidate'],
      order: { issuedAt: 'DESC' },
    });
  }

  findAll() {
    return this.certRepo.find({
      relations: ['assessment', 'candidate'],
      order: { issuedAt: 'DESC' },
    });
  }

  findByOrganizationCreator(creatorId: string) {
    return this.certRepo
      .createQueryBuilder('cert')
      .leftJoinAndSelect('cert.assessment', 'assessment')
      .leftJoinAndSelect('cert.candidate', 'candidate')
      .where('assessment.createdById = :creatorId', { creatorId })
      .orderBy('cert.issuedAt', 'DESC')
      .getMany();
  }

  async verifyByCode(code: string) {
    const cert = await this.certRepo.findOne({
      where: { certificateCode: code.trim().toUpperCase() },
      relations: ['assessment', 'candidate'],
    });
    if (!cert) {
      throw new NotFoundException('Certificate code not found');
    }
    return {
      valid: !cert.isRevoked && (!cert.expiresAt || cert.expiresAt > new Date()),
      expiresAt: cert.expiresAt,
      organizationName: cert.snapshot?.issuer,
      isRevoked: cert.isRevoked,
      certificateCode: cert.certificateCode,
      title: cert.title,
      candidateName: cert.snapshot?.holder || cert.candidate.fullName,
      assessmentTitle: cert.title,

      competencyTier: cert.competencyTier,
      issuedAt: cert.issuedAt,
    };
  }

  async toggleRevoke(id: string, isRevoked: boolean, actorId: string) {
    const cert = await this.certRepo.findOne({ where: { id } });
    if (!cert) {
      throw new NotFoundException('Certificate not found');
    }
    cert.isRevoked = isRevoked;
    const saved = await this.certRepo.save(cert);
    await this.auditService.log({
      actorId,
      action: isRevoked ? 'CERTIFICATE_REVOKED' : 'CERTIFICATE_RESTORED',
      entityType: 'Certificate',
      entityId: cert.id,
      metadata: { certificateCode: cert.certificateCode },
    });
    return saved;
  }
}
