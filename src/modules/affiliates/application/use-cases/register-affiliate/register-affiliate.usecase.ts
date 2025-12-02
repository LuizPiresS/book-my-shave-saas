import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AFFILIATE_REPOSITORY_TOKEN,
  IAffiliateRepository,
} from '../../../domain/repositories/affiliate.repository.interface';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../../../users/domain/repositories/user.repository.interface';
import { Affiliate } from '@prisma/client';
import * as crypto from 'crypto';
import * as qrcode from 'qrcode';
import {
  EMAIL_SERVICE_TOKEN,
  IEmailService,
} from '../../../../../shared/notifications/domain/email.service.interface';

@Injectable()
export class RegisterAffiliateUseCase {
  constructor(
    @Inject(AFFILIATE_REPOSITORY_TOKEN)
    private readonly affiliateRepository: IAffiliateRepository,
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: IEmailService,
    private readonly configService: ConfigService,
  ) {}

  async execute(userId: string): Promise<Affiliate> {
    // 1. Verifica se o usuário existe.
    const user = await this.userRepository.findByUnique({ id: userId });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    // 2. Verifica se o usuário já é um afiliado.
    const existingAffiliate =
      await this.affiliateRepository.findByUserId(userId);
    if (existingAffiliate) {
      throw new ConflictException('Este usuário já é um afiliado.');
    }

    // 3. Gera um código de referência único.
    const referralCode = await this.generateUniqueReferralCode(user.email);

    // 4. Cria o registro de afiliado.
    const newAffiliate = await this.affiliateRepository.create({
      user: { connect: { id: userId } },
      referralCode,
    });

    // 5. Construir a URL de referência.
    // Ex: https://meu-frontend.com/register?ref=CODIGO123
    const frontendUrl = this.configService.getOrThrow<string>(
      'FRONTEND_URL',
    );
    const referralUrl = `${frontendUrl}/register?ref=${newAffiliate.referralCode}`;

    // 6. Gerar o QR Code como uma Data URL para embutir no e-mail.
    const qrCodeDataUrl = await qrcode.toDataURL(referralUrl);

    // 7. Enviar o e-mail de boas-vindas com o link e o QR Code.
    await this.emailService.sendMail({
      to: user.email,
      subject: 'Bem-vindo ao Programa de Afiliados Golden Tiger!',
      template: 'affiliate-welcome',
      context: {
        name: user.email.split('@')[0], // Usa a parte local do e-mail como nome provisório
        referralCode: newAffiliate.referralCode,
        referralUrl,
        qrCodeDataUrl,
      },
    });

    return newAffiliate;
  }

  private async generateUniqueReferralCode(base: string): Promise<string> {
    for (let i = 0; i < 5; i++) {
      // Pega a parte do email antes do '@', remove não alfanuméricos e capitaliza.
      const codeBase = base
        .split('@')[0]
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase();
      // Adiciona 4 caracteres aleatórios para garantir unicidade.
      const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
      const referralCode = `${codeBase}${randomPart}`;

      const existing =
        await this.affiliateRepository.findByReferralCode(referralCode);
      if (!existing) return referralCode;
    }
    // Fallback para um código totalmente aleatório se houver muitas colisões.
    return `AF${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }
}
