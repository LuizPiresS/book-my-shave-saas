import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';
import { AuditLogData } from './audit-log.service';

@Processor('audit-log-queue')
export class AuditLogProcessor {
  private readonly logger = new Logger(AuditLogProcessor.name);

  constructor(private readonly prisma: PrismaService) {}

  @Process('log-action')
  async handleLogAction(job: Job<AuditLogData>) {
    const { tenantId, userId, action, details, level, correlationId } =
      job.data;

    try {
      await this.prisma.auditLog.create({
        data: {
          tenantId,
          userId,
          action,
          details,
          level,
          correlationId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Falha ao salvar log de auditoria no banco: ${error.message}`,
        job.data,
      );
    }
  }
}
