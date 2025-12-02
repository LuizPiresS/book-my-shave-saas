import {
  Body,
  Controller,
  Post,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { AuthUser } from '../../../../auth/decorators/auth-user.decorator';
import { AuthenticatedUser } from '../../../../auth/domain/strategies/jwt.strategy';
import { AffiliateDto } from '../dtos/affiliate.dto';
import { RolesGuard } from '../../../../auth/application/guards/roles.guard';
import { Roles } from '../../../../auth/decorators/roles.decorator';
import { RoleName } from '../../../../roles/domain/enums/role-name.enum';
import { TriggerCommissionCalculationDto } from '../dtos/trigger-commission-calculation.dto';
import { RegisterAffiliateUseCase } from '../../../application/use-cases/register-affiliate/register-affiliate.usecase';
import { CalculateCommissionsUseCase } from '../../../application/use-cases/calculate-commissions/calculate-commissions.usecase';
import { ConfigService } from '@nestjs/config';

@ApiTags('Afiliados')
@Controller('affiliates')
export class AffiliatesController {
  constructor(
    private readonly registerAffiliateUseCase: RegisterAffiliateUseCase,
    private readonly calculateCommissionsUseCase: CalculateCommissionsUseCase,
    private readonly configService: ConfigService, // Injeta o ConfigService
  ) {}

  @Post('register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registra o usuário logado como um afiliado',
    description:
      'Gera um perfil de afiliado, um código de referência e um link de indicação único para o usuário autenticado.',
  })
  @ApiCreatedResponse({
    description: 'Perfil de afiliado criado com sucesso.',
    type: AffiliateDto,
  })
  @ApiConflictResponse({
    description: 'O usuário já possui um perfil de afiliado.',
  })
  async register(@AuthUser() user: AuthenticatedUser): Promise<AffiliateDto> {
    const affiliate = await this.registerAffiliateUseCase.execute(user.id);

    const baseUrl = this.configService.get<string>('BASE_URL');
    const referralLink = `${baseUrl}/register?ref=${affiliate.referralCode}`;

    return {
      id: affiliate.id,
      referralCode: affiliate.referralCode,
      referralLink: referralLink,
      commissionRate: affiliate.commissionRate,
      createdAt: affiliate.createdAt,
    };
  }

  @Post('admin/calculate-commissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Dispara manualmente o cálculo de comissões (Acesso de Admin)',
    description:
      'Permite que um administrador inicie o processo de cálculo de comissões para um período específico.',
  })
  @ApiResponse({
    status: 200,
    description: 'Cálculo de comissões iniciado com sucesso.',
  })
  async triggerCommissionCalculation(
    @Body() triggerDto: TriggerCommissionCalculationDto,
  ) {
    // Não aguardamos a conclusão para não bloquear a requisição.
    // A tarefa rodará em background e o admin pode acompanhar pelos logs.
    this.calculateCommissionsUseCase.execute(
      new Date(triggerDto.startDate),
      new Date(triggerDto.endDate),
    );

    return { message: 'Cálculo de comissões iniciado com sucesso.' };
  }
}
