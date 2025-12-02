import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AuthorizeWithdrawalUseCase } from '../../../application/use-cases/authorize-withdrawal.usecase';

@ApiExcludeController() // Esconde este controller da documentação do Swagger.
@Controller('withdrawals')
export class WithdrawalsWebhookController {
  constructor(
    private readonly authorizeWithdrawalUseCase: AuthorizeWithdrawalUseCase,
  ) {}

  @Post('webhook/authorize')
  @SkipThrottle()
  @HttpCode(HttpStatus.OK)
  async handleAuthorizationWebhook(
    @Body() payload: any,
    @Headers('asaas-access-token') token: string,
  ) {
    // O controller apenas extrai os dados da requisição e delega para o caso de uso.
    // O retorno do caso de uso já é o JSON que o Asaas espera.
    return this.authorizeWithdrawalUseCase.execute({
      payload,
      token,
    });
  }
}
