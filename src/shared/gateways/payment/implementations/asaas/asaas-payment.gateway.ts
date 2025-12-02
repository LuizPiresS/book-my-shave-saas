import { HttpService } from '@nestjs/axios';
import {
  ForbiddenException,
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import {
  CreateChargeDto,
  PixChargeResponseDto,
  CreatePayoutDto,
  PayoutResponseDto,
  IPaymentGateway,
  WebhookEvent,
} from '../../payment-gateway.interface';

@Injectable()
export class AsaasPaymentGateway implements IPaymentGateway {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly webhookSecret: string;
  private readonly pixChargeType: 'DYNAMIC' | 'STATIC';
  private readonly logger = new Logger(AsaasPaymentGateway.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiUrl = this.configService.getOrThrow<string>('ASAAS_API_URL');
    this.apiKey = this.configService.getOrThrow<string>('ASAAS_API_KEY');
    this.webhookSecret = this.configService.getOrThrow<string>(
      'ASAAS_WEBHOOK_SECRET',
    );
    this.pixChargeType = this.configService.get<string>(
      'ASAAS_PIX_CHARGE_TYPE',
      'DYNAMIC', // DYNAMIC é o padrão recomendado
    ) as 'DYNAMIC' | 'STATIC';
  }

  /**
   * Busca um cliente no Asaas pelo CPF ou o cria se não existir.
   * @returns O ID do cliente no Asaas.
   */
  private async findOrCreateCustomer(
    name: string,
    email: string,
    cpf: string,
  ): Promise<string> {
    try {
      // 1. Tenta buscar o cliente pelo CPF.
      const searchUrl = `${this.apiUrl}/customers?cpfCnpj=${cpf}`;
      const searchResponse = await firstValueFrom(
        this.httpService.get(searchUrl, {
          headers: { access_token: this.apiKey },
          timeout: 10000, // Timeout de 10 segundos
        }),
      );

      if (searchResponse.data.data.length > 0) {
        return searchResponse.data.data[0].id; // Retorna o ID do cliente existente.
      }

      // 2. Se não encontrar, cria um novo cliente.
      const createUrl = `${this.apiUrl}/customers`;
      const createPayload = { name, email, cpfCnpj: cpf };
      const createResponse = await firstValueFrom(
        this.httpService.post(createUrl, createPayload, {
          headers: { access_token: this.apiKey },
          timeout: 10000, // Timeout de 10 segundos
        }),
      );
      return createResponse.data.id;
    } catch (error) {
      console.error(
        'Erro ao buscar ou criar cliente no Asaas:',
        error.response?.data,
      );
      throw new InternalServerErrorException(
        'Falha na comunicação com o gateway de pagamento para gerenciar clientes.',
      );
    }
  }

  async createPixCharge(data: CreateChargeDto): Promise<PixChargeResponseDto> {
    if (this.pixChargeType === 'STATIC') {
      console.log('Gateway Asaas: Usando modo de cobrança PIX ESTÁTICO.');
      return this.createStaticPixCharge(data);
    }

    // O padrão é o modo DINÂMICO
    console.log('Gateway Asaas: Usando modo de cobrança PIX DINÂMICO.');
    return this.createDynamicPixCharge(data);
  }

  /**
   * Cria uma cobrança PIX dinâmica, associada a um cliente específico.
   * Este é o método padrão e recomendado.
   */
  private async createDynamicPixCharge(
    data: CreateChargeDto,
  ): Promise<PixChargeResponseDto> {
    const customerId = await this.findOrCreateCustomer(
      data.customer.name, // O UseCase está enviando o e-mail do usuário como nome.
      data.customer.name,
      data.customer.cpf,
    );

    const url = `${this.apiUrl}/payments`;
    const payload = {
      customer: customerId,
      billingType: 'PIX',
      value: data.amount,
      dueDate: new Date(Date.now() + 2 * 3600 * 1000)
        .toISOString()
        .split('T')[0], // Expira em 2 horas
      description: data.description,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post(url, payload, {
          headers: {
            access_token: this.apiKey,
            'Content-Type': 'application/json',
          },
          timeout: 15000, // Timeout de 15 segundos para a criação da cobrança
        }),
      );

      // Adiciona um log para depurar a resposta completa do Asaas.
      console.log(
        'Resposta da criação de cobrança Asaas:',
        JSON.stringify(response.data, null, 2),
      );

      // Verifica se o QR Code foi retornado na resposta inicial.
      // O ambiente Sandbox do Asaas pode, às vezes, não retornar o QR Code imediatamente.
      if (response.data.pixQrCode) {
        return {
          chargeId: response.data.id,
          qrCodeImage: response.data.pixQrCode.encodedImage,
          qrCodePayload: response.data.pixQrCode.payload,
        };
      }

      // Se o QR Code não veio, busca-o separadamente para maior robustez.
      console.log(
        `QR Code não encontrado na resposta inicial. Buscando separadamente para a cobrança ${response.data.id}...`,
      );
      const qrCodeUrl = `${this.apiUrl}/payments/${response.data.id}/pixQrCode`;
      const qrCodeResponse = await firstValueFrom(
        this.httpService.get(qrCodeUrl, {
          headers: { access_token: this.apiKey },
          timeout: 10000,
        }),
      );

      return {
        chargeId: response.data.id,
        qrCodeImage: qrCodeResponse.data.encodedImage,
        qrCodePayload: qrCodeResponse.data.payload,
      };
    } catch (error) {
      // Lógica de tratamento de erro aprimorada
      let errorMessage = 'Erro desconhecido do gateway.';
      if (error.code === 'ECONNABORTED') {
        errorMessage =
          'O gateway de pagamento demorou muito para responder (timeout). A cobrança pode ter sido criada. Verifique o painel do Asaas.';
      } else if (error.response?.data?.errors?.[0]?.description) {
        errorMessage = error.response.data.errors[0].description;
      }

      console.error(
        'Erro ao criar cobrança PIX no Asaas:',
        // Loga o objeto de erro inteiro para ter mais contexto
        // especialmente para erros de rede/timeout onde 'response' pode não existir.
        error,
      );
      throw new InternalServerErrorException(
        // Retorna a mensagem de erro específica para o cliente da API.
        `Não foi possível gerar a cobrança PIX. (Gateway: ${errorMessage})`,
      );
    }
  }

  /**
   * Gera um QR Code PIX estático.
   * Este método requer que uma chave PIX padrão esteja configurada na sua conta Asaas.
   */
  private async createStaticPixCharge(
    data: CreateChargeDto,
  ): Promise<PixChargeResponseDto> {
    const url = `${this.apiUrl}/pix/qrCodes/static`;

    // A API do Asaas para QR Codes estáticos tem um limite de 37 caracteres na descrição.
    // A descrição completa é "Depósito Golden Tiger 777 - Usuário: {uuid}".
    // Vamos extrair apenas o UUID, que é a parte mais importante e cabe no limite.
    const userIdMatch = data.description.match(/Usuário: (\S+)/);
    const shortDescription = userIdMatch
      ? userIdMatch[1] // O UUID tem 36 caracteres.
      : data.description.substring(0, 37); // Fallback para truncar a descrição.

    const payload = {
      value: data.amount,
      description: shortDescription,
      format: 'ALL', // Para obter a imagem e o payload (copia e cola)
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post(url, payload, {
          headers: { access_token: this.apiKey },
          timeout: 10000, // Timeout de 10 segundos
        }),
      );

      return {
        // QR Codes estáticos também retornam um ID para referência
        chargeId: response.data.id,
        qrCodeImage: response.data.encodedImage,
        qrCodePayload: response.data.payload,
      };
    } catch (error) {
      const errorMessage = error.response?.data?.errors?.[0]?.description;
      console.error(
        'Erro ao criar QR Code PIX Estático no Asaas:',
        errorMessage,
      );
      throw new InternalServerErrorException(
        `Não foi possível gerar a cobrança PIX estática. Verifique se uma chave PIX padrão está configurada na sua conta Asaas. (Erro: ${errorMessage})`,
      );
    }
  }

  async handleWebhook(
    payload: any,
    signature: string,
    rawBody: Buffer,
  ): Promise<WebhookEvent> {
    // Lógica de validação condicional para lidar com a inconsistência do Asaas Sandbox.
    if (process.env.NODE_ENV !== 'production') {
      // --- VALIDAÇÃO PARA O SANDBOX ---
      // O Sandbox envia o token secreto diretamente no header, que o controller nos passa
      // no parâmetro 'signature'. Aqui, apenas comparamos se os tokens são iguais.
      const receivedToken = signature;
      if (!receivedToken || receivedToken !== this.webhookSecret) {
        console.error(
          `Falha na validação do Webhook (Sandbox): Token recebido (${receivedToken}) não confere com o esperado.`,
        );
        throw new ForbiddenException(
          'Token do webhook inválido (Modo Sandbox).',
        );
      }
      console.log('Webhook validado com sucesso (Modo Sandbox).');
    } else {
      // --- VALIDAÇÃO PARA PRODUÇÃO (CORRETA) ---
      // Em produção, esperamos receber o HMAC-SHA256 da assinatura.
      const hmac = crypto.createHmac('sha256', this.webhookSecret);
      const computedSignature = hmac
        .update(rawBody) // Usa o corpo bruto da requisição
        .digest('hex');

      if (computedSignature !== signature) {
        throw new ForbiddenException('Assinatura do webhook inválida.');
      }
    }

    this.logger.debug(
      `Webhook do Asaas recebido e validado. Evento: ${payload.event}`,
    );

    // 2. Mapeia o evento para o nosso DTO genérico
    switch (payload.event) {
      case 'PAYMENT_RECEIVED':
        return {
          type: 'DEPOSIT_CONFIRMED',
          chargeId: payload.payment.id,
          amount: parseFloat(payload.payment.value),
          metadata: payload,
        };

      case 'TRANSFER_DONE':
        return {
          type: 'WITHDRAWAL_COMPLETED',
          chargeId: payload.transfer.id,
          metadata: payload,
        };

      case 'TRANSFER_FAILED':
        return {
          type: 'WITHDRAWAL_FAILED',
          chargeId: payload.transfer.id,
          reason: payload.transfer.failReason,
          metadata: payload,
        };

      default:
        this.logger.log(
          `Evento de webhook desconhecido ou não tratado recebido: ${payload.event}`,
        );
        return {
          type: 'UNKNOWN',
          metadata: payload,
        };
    }
  }

  async createPixPayout(data: CreatePayoutDto): Promise<PayoutResponseDto> {
    const url = `${this.apiUrl}/transfers`;

    const payload = {
      value: data.amount,
      pixAddressKey: data.pixKey,
      pixAddressKeyType: data.pixKeyType,
      description: data.description,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post(url, payload, {
          headers: {
            access_token: this.apiKey,
            'Content-Type': 'application/json',
          },
          timeout: 15000, // Timeout de 15 segundos para a criação do payout
        }),
      );

      const asaasStatus = response.data.status;
      let internalStatus: 'SUCCESS' | 'FAILED' | 'PENDING' = 'PENDING';

      if (asaasStatus === 'DONE' || asaasStatus === 'CONFIRMED') {
        internalStatus = 'SUCCESS';
      } else if (asaasStatus === 'CANCELLED' || asaasStatus === 'FAILED') {
        internalStatus = 'FAILED';
      }

      return {
        status: internalStatus,
        payoutId: response.data.id,
        gatewayResponse: response.data,
      };
    } catch (error) {
      console.error('Erro ao criar PIX Payout no Asaas:', error.response?.data);
      // Retorna um objeto de falha para que o job possa ser tratado
      return {
        status: 'FAILED',
        payoutId: null,
        gatewayResponse: error.response?.data,
      };
    }
  }
}
