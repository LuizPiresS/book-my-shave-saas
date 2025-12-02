import { Module } from '@nestjs/common';
import { HttpModule, HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { PAYMENT_GATEWAY_TOKEN } from './payment-gateway.interface';
import { AsaasPaymentGateway } from './implementations/asaas/asaas-payment.gateway';

@Module({
  imports: [HttpModule],
  providers: [
    {
      provide: PAYMENT_GATEWAY_TOKEN,
      useFactory: (configService: ConfigService, httpService: HttpService) => {
        const activeGateway = configService.get<string>(
          'ACTIVE_PAYMENT_GATEWAY',
        );

        switch (activeGateway?.toUpperCase()) {
          case 'ASAAS':
            return new AsaasPaymentGateway(httpService, configService);
          // case 'MERCADOPAGO':
          //   return new MercadoPagoGateway(httpService, configService);
          default:
            throw new Error(
              `Gateway de pagamento desconhecido: ${activeGateway}`,
            );
        }
      },
      inject: [ConfigService, HttpService],
    },
  ],
  exports: [PAYMENT_GATEWAY_TOKEN],
})
export class PaymentGatewayModule {}
