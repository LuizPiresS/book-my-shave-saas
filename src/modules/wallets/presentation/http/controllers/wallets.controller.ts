import {
  Body,
  Controller,
  Get,
  Param,
  HttpCode,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../auth/application/guards/roles.guard';
import { Roles } from '../../../../auth/decorators/roles.decorator';
import { AuthUser } from '../../../../auth/decorators/auth-user.decorator';
import { AuthenticatedUser } from '../../../../auth/domain/strategies/jwt.strategy';
import { WalletSummaryDto } from '../dtos/wallet-summary.dto';
import { WalletDto } from '../dtos/wallet.dto';
import { RoleName } from '../../../../roles/domain/enums/role-name.enum';
import { UpdateWalletDto } from '../dtos/update-wallet.dto';
import { GrantBonusDto } from '../dtos/grant-bonus.dto';
import { SetWithdrawalPasswordDto } from '../dtos/set-withdrawal-password.dto';
import { RequestWithdrawalDto } from '../dtos/request-withdrawal.dto';
import { FindUserWalletUseCase } from '../../../application/use-cases/find-user-wallet/find-user-wallet.usecase';
import { UpdateUserWalletUseCase } from '../../../application/use-cases/update-user-wallet/update-user-wallet.usecase';
import { SetWithdrawalPasswordUseCase } from '../../../application/use-cases/set-withdrawal-password/set-withdrawal-password.usecase';
import { RequestWithdrawalUseCase } from '../../../application/use-cases/request-withdrawal/request-withdrawal.usecase';
import { GetUserWalletSummaryUseCase } from '../../../application/use-cases/get-user-wallet-summary/get-user-wallet-summary.usecase';
import { GrantBonusUseCase } from '../../../application/use-cases/grant-bonus/grant-bonus.usecase';

@ApiTags('Carteiras (Wallets)')
@Controller()
export class WalletsController {
  constructor(
    private readonly findUserWalletUseCase: FindUserWalletUseCase,
    private readonly updateUserWalletUseCase: UpdateUserWalletUseCase,
    private readonly setWithdrawalPasswordUseCase: SetWithdrawalPasswordUseCase,
    private readonly requestWithdrawalUseCase: RequestWithdrawalUseCase,
    private readonly getUserWalletSummaryUseCase: GetUserWalletSummaryUseCase,
    private readonly grantBonusUseCase: GrantBonusUseCase,
  ) {}

  // --- Endpoints para o próprio usuário ---

  @Get('wallets/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Busca os detalhes da carteira do usuário logado' })
  @ApiResponse({
    status: 200,
    description: 'Detalhes da carteira retornados com sucesso.',
    type: WalletDto,
  })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada.' })
  getOwnWallet(@AuthUser() user: AuthenticatedUser) {
    return this.findUserWalletUseCase.execute(user.id);
  }

  @Patch('wallets/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Atualiza os dados da carteira do usuário logado (ex: chave PIX)',
  })
  @ApiResponse({
    status: 200,
    description: 'Carteira atualizada com sucesso.',
    type: WalletDto,
  })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada.' })
  updateUserWallet(
    @AuthUser() user: AuthenticatedUser,
    @Body() updateWalletDto: UpdateWalletDto,
  ) {
    return this.updateUserWalletUseCase.execute(user.id, updateWalletDto);
  }

  @Post('wallets/me/set-withdrawal-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Define a senha de saque do usuário pela primeira vez',
  })
  @ApiResponse({
    status: 204,
    description: 'Senha de saque definida com sucesso.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflito. A senha de saque já foi definida.',
  })
  @ApiResponse({
    status: 401,
    description: 'A senha de login atual está incorreta.',
  })
  setWithdrawalPassword(
    @AuthUser() user: AuthenticatedUser,
    @Body() setWithdrawalPasswordDto: SetWithdrawalPasswordDto,
  ) {
    return this.setWithdrawalPasswordUseCase.execute(
      user.id,
      setWithdrawalPasswordDto,
    );
  }

  @Post('wallets/me/request-withdrawal')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Solicita um saque do saldo real do usuário',
  })
  @ApiResponse({
    status: 204,
    description: 'Solicitação de saque processada com sucesso.',
  })
  @ApiResponse({
    status: 422,
    description: 'Regra de negócio violada (ex: saldo insuficiente).',
  })
  @ApiResponse({
    status: 401,
    description: 'Senha de saque incorreta.',
  })
  requestWithdrawal(
    @AuthUser() user: AuthenticatedUser,
    @Body() requestWithdrawalDto: RequestWithdrawalDto,
  ) {
    return this.requestWithdrawalUseCase.execute(user.id, requestWithdrawalDto);
  }

  @Get('wallets/me/summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Busca o resumo financeiro da carteira do usuário logado',
    description:
      'Retorna um resumo com totais de depósitos, saques, apostas e ganhos para o usuário autenticado.',
  })
  @ApiResponse({
    status: 200,
    description: 'Resumo da carteira retornado com sucesso.',
    type: WalletSummaryDto,
  })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada.' })
  getOwnWalletSummary(@AuthUser() user: AuthenticatedUser) {
    return this.getUserWalletSummaryUseCase.execute(user.id);
  }

  // --- Endpoints para Administradores ---

  @Get('users/:userId/wallet')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary:
      'Busca os detalhes da carteira de um usuário (Acesso de Administrador)',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalhes da carteira do usuário retornados com sucesso.',
    type: WalletDto,
  })
  @ApiResponse({ status: 404, description: 'Carteira não encontrada.' })
  getUserWallet(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.findUserWalletUseCase.execute(userId);
  }

  @Get('users/:userId/wallet/summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary:
      'Busca o resumo financeiro da carteira de um usuário específico (Acesso de Administrador)',
    description:
      'Retorna um resumo com totais de depósitos, saques, apostas e ganhos para um usuário específico. Requer permissão de administrador.',
  })
  @ApiResponse({
    status: 200,
    description: 'Resumo da carteira do usuário retornado com sucesso.',
    type: WalletSummaryDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Carteira para o usuário especificado não encontrada.',
  })
  getUserWalletSummary(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<WalletSummaryDto> {
    return this.getUserWalletSummaryUseCase.execute(userId);
  }

  @Post('admin/wallets/grant-bonus')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Concede um bônus a um jogador (Acesso de Administrador)',
  })
  @ApiResponse({
    status: 201,
    description: 'Bônus concedido com sucesso.',
    type: WalletDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário ou carteira não encontrada.',
  })
  grantBonus(@Body() grantBonusDto: GrantBonusDto) {
    return this.grantBonusUseCase.execute(grantBonusDto);
  }
}
