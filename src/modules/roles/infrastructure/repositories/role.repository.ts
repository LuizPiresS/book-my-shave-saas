import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { IRoleRepository } from '../../domain/repositories/role.repository.interface';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { RoleName } from '../../domain/enums/role-name.enum';

@Injectable()
export class RoleRepository implements IRoleRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByName(name: RoleName): Promise<Role | null> {
    return this.prisma.role.findUnique({
      where: { name },
    });
  }
}
