import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bull';

export interface AuditLogData {
  tenantId?: string;
  userId?: string;
  action: string;
  details?: any;
  level?: 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
  correlationId?: string;
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectQueue('audit-log-queue') private readonly auditLogQueue: Queue,
  ) {}

  /**
   * Adiciona um evento de log à fila para processamento assíncrono.
   * @param data Os dados do log de auditoria.
   */
  async log(data: AuditLogData): Promise<void> {
    await this.auditLogQueue.add('log-action', data, {
      removeOnComplete: true, // Remove o job da fila após o sucesso
      removeOnFail: true, // Remove o job da fila após falhar (evita reprocessamento infinito)
      attempts: 3, // Tenta reprocessar até 3 vezes em caso de falha
    });
  }
}
