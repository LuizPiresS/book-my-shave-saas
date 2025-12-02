import { Module } from '@nestjs/common';
import { ROLE_REPOSITORY_TOKEN } from './domain/repositories/role.repository.interface';
import { RoleRepository } from './infrastructure/repositories/role.repository';
import { PrismaService } from '../../infrastructure/database/prisma/prisma.service';

@Module({
  providers: [
    PrismaService,
    {
      provide: ROLE_REPOSITORY_TOKEN,
      useClass: RoleRepository,
    },
  ],
  exports: [ROLE_REPOSITORY_TOKEN],
})
export class RolesModule {}
