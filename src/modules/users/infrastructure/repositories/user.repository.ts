import { Injectable } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  findByUnique(where: Prisma.UserWhereUniqueInput): Promise<User | null> {
    return this.prisma.user.findUnique({ where });
  }

  update(
    where: Prisma.UserWhereUniqueInput,
    data: Prisma.UserUpdateInput,
  ): Promise<User> {
    return this.prisma.user.update({ where, data });
  }

  async delete(where: Prisma.UserWhereUniqueInput): Promise<boolean> {
    await this.prisma.user.delete({ where });
    return true;
  }

  softDelete(where: Prisma.UserWhereUniqueInput): Promise<User> {
    return this.prisma.user.update({ where, data: { isDeleted: true } });
  }

  findFirst(args: Prisma.UserFindFirstArgs): Promise<User | null> {
    return this.prisma.user.findFirst(args);
  }

  findMany(options?: Prisma.UserFindManyArgs): Promise<User[]> {
    return this.prisma.user.findMany(options);
  }

  count(where?: Prisma.UserWhereInput): Promise<number> {
    return this.prisma.user.count({ where });
  }

  async exists(where: Prisma.UserWhereInput): Promise<boolean> {
    const count = await this.prisma.user.count({ where });
    return count > 0;
  }

  async findManyWithPagination(
    page: number,
    limit: number,
    where?: Prisma.UserWhereInput,
    orderBy?:
      | Prisma.UserOrderByWithRelationInput
      | Prisma.UserOrderByWithRelationInput[],
  ): Promise<{ data: User[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findByEmailWithRoles(
    email: string,
  ): Promise<(User & { roles: Role[] }) | null> {
    return this.prisma.user.findFirst({
      where: { email },
      include: { roles: true },
    });
  }
}
