import { Game, Prisma } from '@prisma/client';

export const GAME_REPOSITORY_TOKEN = Symbol('IGameRepository');

export interface IGameRepository {
  create(data: Prisma.GameCreateInput): Promise<Game>;
  findMany(options?: Prisma.GameFindManyArgs): Promise<Game[]>;
  findById(id: string): Promise<Game | null>;
  findByName(name: string): Promise<Game | null>;
  findActiveById(id: string): Promise<Game | null>;
  update(id: string, data: Prisma.GameUpdateInput): Promise<Game>;
}
