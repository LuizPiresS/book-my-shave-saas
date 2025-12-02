import { PixKeyType } from '@prisma/client';

export const PAYMENT_GATEWAY_TOKEN = Symbol('IPaymentGateway');

export interface CreateChargeDto {
  amount: number;
  description: string;
  customer: {
    name: string;
    cpf: string;
  };
}

export interface PixChargeResponseDto {
  chargeId: string;
  qrCodeImage: string;
  qrCodePayload: string;
}

export type WebhookEvent =
  | {
      type: 'DEPOSIT_CONFIRMED';
      chargeId: string;
      amount: number;
      metadata?: any;
    }
  | {
      type: 'WITHDRAWAL_COMPLETED';
      chargeId: string; // This would be the payout/transfer ID
      metadata?: any;
    }
  | {
      type: 'WITHDRAWAL_FAILED';
      chargeId: string; // This would be the payout/transfer ID
      reason?: string;
      metadata?: any;
    }
  | {
      type: 'UNKNOWN';
      metadata?: any;
    };

export interface CreatePayoutDto {
  amount: number;
  pixKey: string;
  pixKeyType: PixKeyType;
  description: string;
}

export interface PayoutResponseDto {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  payoutId: string | null;
  gatewayResponse: any;
}

export interface IPaymentGateway {
  createPixCharge(data: CreateChargeDto): Promise<PixChargeResponseDto>;
  handleWebhook(
    payload: any,
    signature: string,
    rawBody: Buffer,
  ): Promise<WebhookEvent>;
  createPixPayout(data: CreatePayoutDto): Promise<PayoutResponseDto>;
}