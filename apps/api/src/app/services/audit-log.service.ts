import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(
    userId: string,
    action: string,
    resource: string,
    resourceId: string | null,
    ipAddress: string,
    userAgent: string,
    metadata?: Record<string, any>,
  ) {
    const log = this.auditLogRepository.create({
      userId,
      action,
      resource,
      resourceId,
      ipAddress,
      userAgent,
      metadata,
    });

    await this.auditLogRepository.save(log);

    // Also log to console for development
    console.log(
      `[AUDIT] ${new Date().toISOString()} - User: ${userId} - Action: ${action} - Resource: ${resource}${resourceId ? ` (${resourceId})` : ''}`,
    );
  }

  async findAll(userId?: string, limit: number = 100) {
    const query = this.auditLogRepository.createQueryBuilder('log');

    if (userId) {
      query.where('log.userId = :userId', { userId });
    }

    return query.orderBy('log.timestamp', 'DESC').limit(limit).getMany();
  }
}

