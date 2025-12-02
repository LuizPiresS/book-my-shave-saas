import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserProfile } from '@prisma/client';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { AuthUser } from '../../../../auth/decorators/auth-user.decorator';
import { AuthenticatedUser } from '../../../../auth/domain/strategies/jwt.strategy';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { UpdateUserProfileUseCase } from '../../../application/use-cases/update-user-profile.usecase';
import {
  ProfileResponseDto,
  UpdateProfileDto,
} from '../dtos/profile.dto';

@ApiTags('Perfil do Usuário')
@Controller('profiles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ProfilesController {
  constructor(
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly prisma: PrismaService, // Usado para a busca simples
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Busca o perfil do usuário logado' })
  @ApiResponse({
    status: 200,
    description: 'Perfil do usuário retornado com sucesso.',
    type: ProfileResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Perfil não encontrado.' })
  async getMyProfile(
    @AuthUser() user: AuthenticatedUser,
  ): Promise<UserProfile> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      throw new NotFoundException('Nenhum perfil encontrado para este usuário.');
    }
    return profile;
  }

  @Put('me')
  @ApiOperation({ summary: 'Cria ou atualiza o perfil do usuário logado' })
  @ApiResponse({ status: 200, type: ProfileResponseDto })
  updateMyProfile(
    @AuthUser() user: AuthenticatedUser,
    @Body() updateProfileDto: UpdateProfileDto,
  ): Promise<UserProfile> {
    return this.updateUserProfileUseCase.execute(user.id, updateProfileDto);
  }
}