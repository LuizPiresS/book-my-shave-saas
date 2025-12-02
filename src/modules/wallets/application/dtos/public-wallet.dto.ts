import { Decimal } from '@prisma/client/runtime/library';

/**
 * DTO (Data Transfer Object) para representar a visão pública de uma carteira.
 * Omitimos dados sensíveis como chaves PIX para garantir a segurança.
 */
export class PublicWalletDto {
  id: string;
  balance: Decimal;
  updatedAt: Date;
}
