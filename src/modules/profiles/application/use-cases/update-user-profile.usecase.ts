import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { UpdateProfileDto } from '../../presentation/http/dtos/profile.dto';

@Injectable()
export class UpdateUserProfileUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    userId: string,
    data: UpdateProfileDto,
  ): Promise<UserProfile> {
    const profileData = {
      ...data,
      ...(data.dateOfBirth && { dateOfBirth: new Date(data.dateOfBirth) }),
    };

    // `upsert` é perfeito aqui: cria se não existir, atualiza se já existir.
    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      update: profileData,
      create: {
        userId,
        ...profileData,
      },
    });

    // Garante que o usuário principal seja marcado como tendo um perfil preenchido.
    await this.prisma.user.update({
      where: { id: userId },
      data: { hasFilledProfile: true },
    });

    return profile;
  }
}