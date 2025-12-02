import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  IPaymentGateway,
  PAYMENT_GATEWAY_TOKEN,
} from '../../../../shared/gateways/payment/payment-gateway.interface';
import { ConfirmDepositUseCase } from './confirm-deposit.usecase';
import { CompleteWithdrawalUseCase } from '../../../withdrawals/application/use-cases/complete-withdrawal.usecase';
import { FailWithdrawalUseCase } from '../../../withdrawals/application/use-cases/fail-withdrawal.usecase';

// Define um tipo de entrada claro para este caso de uso.
interface HandleWebhookInput {
  payload: any;
  signature: string;
  rawBody: Buffer;
}

/**
 * Orquestra o tratamento de todos os webhooks de status final de pagamento (depósitos e saques).
 * Sua responsabilidade é validar a autenticidade do webhook, identificar o tipo de evento
 * e delegar a lógica de negócio para o caso de uso apropriado.
 */
@Injectable()
export class HandlePaymentWebhookUseCase {
  private readonly logger = new Logger(HandlePaymentWebhookUseCase.name);

  constructor(
    @Inject(PAYMENT_GATEWAY_TOKEN)
    private readonly paymentGateway: IPaymentGateway,
    private readonly confirmDepositUseCase: ConfirmDepositUseCase,
    private readonly completeWithdrawalUseCase: CompleteWithdrawalUseCase,
    private readonly failWithdrawalUseCase: FailWithdrawalUseCase,
  ) {}

  async execute(input: HandleWebhookInput): Promise<void> {
    // 1. Delega a validação da assinatura e o parsing do evento para o gateway.
    // O gateway é a camada que conhece os detalhes do provedor (Asaas).
    const webhookData = await this.paymentGateway.handleWebhook(
      input.payload,
      input.signature,
      input.rawBody,
    );

    // O ID só existe nos eventos que nos interessam. Para o log, verificamos sua existência.
    const id = 'chargeId' in webhookData ? webhookData.chargeId : 'N/A';
    this.logger.log(
      `Webhook processado pelo gateway. Evento: ${webhookData.type}. ID: ${id}`,
    );

    // Loga a resposta completa do Asaas, como solicitado.
    this.logger.debug(
      'Payload completo do webhook:',
      JSON.stringify(webhookData.metadata, null, 2),
    );

    // 2. Roteia o evento para o caso de uso correto.
    switch (webhookData.type) {
      case 'DEPOSIT_CONFIRMED':
        await this.confirmDepositUseCase.execute({
          gatewayChargeId: webhookData.chargeId,
          amount: webhookData.amount,
        });
        break;

      case 'WITHDRAWAL_COMPLETED':
        await this.completeWithdrawalUseCase.execute({
          gatewayChargeId: webhookData.chargeId,
        });
        break;

      case 'WITHDRAWAL_FAILED':
        await this.failWithdrawalUseCase.execute({
          gatewayChargeId: webhookData.chargeId,
          reason: webhookData.reason,
          gatewayResponse: webhookData.metadata,
        });
        break;

      case 'UNKNOWN':
        // Apenas ignora eventos que não nos interessam.
        this.logger.log(
          `Evento de webhook do tipo ${webhookData.type} ignorado.`,
        );
        break;
    }
  }
}
