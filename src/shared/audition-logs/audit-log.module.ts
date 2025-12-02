import { BullModule } from '@nestjs/bull';
import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { AuditLogService } from './audit-log.service';
import { AuditLogProcessor } from './audit-log.processor';

@Global() // Torna o serviço disponível em toda a aplicação sem precisar importar o módulo
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: 'audit-log-queue',
    }),
  ],
  providers: [AuditLogService, AuditLogProcessor],
  exports: [AuditLogService],
})
export class AuditLogModule {}
