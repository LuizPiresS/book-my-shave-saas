import { Injectable } from '@nestjs/common';
import { Game, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { IGameRepository } from '../../domain/repositories/game.repository.interface';

@Injectable()
export class PrismaGameRepository implements IGameRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.GameCreateInput): Promise<Game> {
    return this.prisma.game.create({ data });
  }

  findMany(options?: Prisma.GameFindManyArgs): Promise<Game[]> {
    return this.prisma.game.findMany(options);
  }

  findById(id: string): Promise<Game | null> {
    return this.prisma.game.findUnique({ where: { id } });
  }

  findByName(name: string): Promise<Game | null> {
    return this.prisma.game.findUnique({ where: { name } });
  }

  findActiveById(id: string): Promise<Game | null> {
    return this.prisma.game.findFirst({ where: { id, isActive: true } });
  }

  update(id: string, data: Prisma.GameUpdateInput): Promise<Game> {
    return this.prisma.game.update({ where: { id }, data });
  }
}
