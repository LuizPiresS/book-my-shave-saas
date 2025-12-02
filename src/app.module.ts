import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { UsersModule } from './modules/users/users.module';
import { NotificationsModule } from './shared/notifications/notifications.module';
import { PrismaModule } from './infrastructure/database/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { RolesModule } from './modules/roles/roles.module';
import { WalletsModule } from './modules/wallets/wallets.module';
import { GamesModule } from './modules/games/games.module';
import { GameEngineModule } from './modules/game-engine/game-engine.module';
import { CommandModule } from './shared/commands/command.module';
import { AdminModule } from './modules/admin/admin.module';
import { AffiliatesModule } from './modules/affiliates/affiliates.module'; // Mantido
import { PaymentGatewayModule } from './shared/gateways/payment/payment-gateway.module'; // O módulo correto já está aqui
import { DepositsModule } from './modules/deposits/deposits.module';
import { WithdrawalsModule } from './modules/withdrawals/withdrawals.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { AuditLogModule } from './shared/audition-logs/audit-log.module';

@Module({
  imports: [
    // Módulo de Rate Limiting para proteger contra ataques de força bruta.
    // Limita a 10 requisições por minuto por IP para a maioria dos endpoints.
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minuto em milissegundos
        limit: 10,
      },
    ]),
    ScheduleModule.forRoot(), // Habilita o agendamento de tarefas na aplicação
    CacheModule.register({
      isGlobal: true, // Torna o cache disponível globalmente
      ttl: 3600, // Tempo de vida do cache em segundos (1 hora)
      max: 100, // Número máximo de jogos diferentes no cache
    }),
    ConfigModule.forRoot({ isGlobal: true }),
    // Configuração raiz do Bull para conectar ao Redis
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST', 'redis'),
          port: 6379,
        },
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
    UsersModule,
    NotificationsModule,
    AuthModule,
    RolesModule,
    WalletsModule,
    GamesModule,
    GameEngineModule,
    AdminModule,
    AffiliatesModule,
    PaymentGatewayModule, // Apenas este é necessário para os gateways
    DepositsModule,
    WithdrawalsModule,
    ProfilesModule,
    CommandModule, // Adiciona o módulo de comandos para o CLI
    AuditLogModule, // Adiciona o módulo de log de auditoria
  ],
  controllers: [],
  providers: [
    // Aplica o ThrottlerGuard globalmente a todos os endpoints.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
