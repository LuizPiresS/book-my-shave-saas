import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminService } from '../../../application/services/admin.service';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../auth/application/guards/roles.guard';
import { Roles } from '../../../../auth/decorators/roles.decorator';
import { RoleName } from '../../../../roles/domain/enums/role-name.enum';
import { DashboardStatsDto } from '../dtos/dashboard-stats.dto';

@ApiTags('Administração')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@ApiBearerAuth('JWT-auth')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Obtém estatísticas do painel de administração',
    description:
      'Retorna um resumo de alto nível das principais métricas do cassino, como totais de jogadores, finanças e receita de jogos. Requer permissão de administrador.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estatísticas do painel retornadas com sucesso.',
    type: DashboardStatsDto,
  })
  getDashboardStats(): Promise<DashboardStatsDto> {
    return this.adminService.getDashboardStats();
  }
}
