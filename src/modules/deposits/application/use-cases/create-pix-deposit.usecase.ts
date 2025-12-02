import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateDepositDto } from '../../presentation/http/dtos/create-deposit.dto';
import {
  IPaymentGateway,
  PAYMENT_GATEWAY_TOKEN,
} from '../../../../shared/gateways/payment/payment-gateway.interface';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service';
import { TransactionType } from '@prisma/client';

@Injectable()
export class CreatePixDepositUseCase {
  constructor(
    @Inject(PAYMENT_GATEWAY_TOKEN)
    private readonly paymentGateway: IPaymentGateway,
    private readonly prisma: PrismaService, // Usado para buscar dados do usuário
  ) {}

  /**
   * Orquestra a criação de uma cobrança PIX para depósito.
   * 1. Busca os dados do usuário e sua carteira.
   * 2. Solicita ao gateway de pagamento a criação da cobrança.
   * 3. Salva uma transação PENDENTE no banco de dados com o ID do gateway.
   * 4. Retorna os dados do PIX (QR Code, Copia e Cola) para o frontend.
   */
  async execute(userId: string, createDepositDto: CreateDepositDto) {
    const { amount } = createDepositDto;

    // Busca os dados do usuário para enviar ao gateway de pagamento.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { Wallet: { select: { id: true } } },
    });

    if (!user || !user.Wallet) {
      throw new NotFoundException('Usuário ou carteira não encontrados.');
    }

    // Chama o método genérico do gateway, que será resolvido para o Asaas
    // (ou qualquer outro configurado no .env).
    const pixCharge = await this.paymentGateway.createPixCharge({
      amount,
      description: `Depósito Golden Tiger 777 - Usuário: ${userId}`,
      customer: {
        name: user.email, // Usamos o e-mail como nome do cliente para o gateway
        cpf: user.cpf,
      },
    });

    // Salva a transação como pendente para ser confirmada pelo webhook.
    await this.prisma.transaction.create({
      data: {
        walletId: user.Wallet.id,
        type: TransactionType.DEPOSIT,
        amount: amount,
        description: `Depósito PIX aguardando confirmação.`,
        gatewayChargeId: pixCharge.chargeId,
        metadata: {
          status: 'PENDING', // Status inicial
          gateway: 'ASAAS',
        },
      },
    });

    return pixCharge;
  }
}
