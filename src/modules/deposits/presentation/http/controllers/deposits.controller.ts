import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query,
  UseGuards,
  Headers,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExcludeEndpoint,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { AuthUser } from '../../../../auth/decorators/auth-user.decorator';
import { AuthenticatedUser } from '../../../../auth/domain/strategies/jwt.strategy';
import { CreateDepositDto } from '../dtos/create-deposit.dto';
import { CreatePixDepositUseCase } from '../../../application/use-cases/create-pix-deposit.usecase';
import { HandlePaymentWebhookUseCase } from '../../../application/use-cases/handle-payment-webhook.usecase';
import { ListMyDepositsUseCase } from '../../../application/use-cases/list-my-deposits.usecase';
import {
  ListMyDepositsQueryDto,
  ListMyDepositsResponseDto,
} from '../dtos/list-my-deposits.dto';

@ApiTags('Depósitos')
@Controller('deposits')
export class DepositsController {
  constructor(
    private readonly createPixDepositUseCase: CreatePixDepositUseCase,
    private readonly handlePaymentWebhookUseCase: HandlePaymentWebhookUseCase,
    private readonly listMyDepositsUseCase: ListMyDepositsUseCase,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Lista o histórico de depósitos do usuário logado' })
  @ApiResponse({
    status: 200,
    description: 'Histórico de depósitos retornado com sucesso.',
    type: ListMyDepositsResponseDto,
  })
  listMyDeposits(
    @AuthUser() user: AuthenticatedUser,
    @Query() query: ListMyDepositsQueryDto,
  ): Promise<ListMyDepositsResponseDto> {
    return this.listMyDepositsUseCase.execute(user.id, query);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Cria uma nova cobrança PIX para depósito' })
  create(
    @AuthUser() user: AuthenticatedUser,
    @Body() createDepositDto: CreateDepositDto,
  ) {
    return this.createPixDepositUseCase.execute(user.id, createDepositDto);
  }

  @Post('webhook/asaas')
  @SkipThrottle() // Ignora o rate limiting global para este endpoint específico.
  @HttpCode(HttpStatus.OK)
  @ApiExcludeEndpoint() // Esconde este endpoint da documentação do Swagger
  async handleAsaasWebhook(
    @Body() payload: any,
    @Req() req: Request,
  ) {
    // --- DEBUGGING HEADERS ---
    // Loga todos os headers recebidos para verificar se a assinatura está presente.
    console.log('--- DEBUG: HEADERS RECEBIDOS NO WEBHOOK ---');
    console.log(JSON.stringify(req.headers, null, 2));
    console.log('--- FIM DEBUG HEADERS ---');

    // Acessa a assinatura diretamente do objeto de headers da requisição.
    // Frameworks como o Express normalizam os nomes dos headers para minúsculas.
    // WORKAROUND: O Sandbox do Asaas envia o token no header 'asaas-access-token'
    // em vez da assinatura no 'asaas-webhook-signature'. Este código lida com ambos os casos,
    // priorizando o header oficial para compatibilidade com a produção.
    const signature =
      (req.headers['asaas-webhook-signature'] as string) ||
      (req.headers['asaas-access-token'] as string);

    // Delega toda a lógica de tratamento do webhook para o caso de uso,
    // mantendo o controller limpo e focado em receber a requisição.
    await this.handlePaymentWebhookUseCase.execute({
      payload,
      signature,
      rawBody: (req as any).rawBody,
    });
  }
}
