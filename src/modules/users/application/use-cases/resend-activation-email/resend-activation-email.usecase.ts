import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import {
  EMAIL_SERVICE_TOKEN,
  IEmailService,
} from '../../../../../shared/notifications/domain/email.service.interface';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../../domain/repositories/user.repository.interface';
import { ResendActivationDto } from '../../../presentation/http/dtos/resend-activation.dto';

@Injectable()
export class ResendActivationEmailUseCase {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    @Inject(EMAIL_SERVICE_TOKEN) private readonly emailService: IEmailService,
    private readonly configService: ConfigService,
  ) {}

  async execute(dto: ResendActivationDto): Promise<void> {
    const user = await this.userRepository.findByEmail(dto.email);

    // Por segurança, não retornamos erro se o usuário não existe ou já está ativo.
    // Apenas processamos a lógica se as condições forem atendidas.
    // Isso previne que um atacante descubra quais e-mails estão cadastrados.
    if (!user || user.isActive) {
      return;
    }

    // Gera um novo token de ativação
    const activationToken = crypto.randomBytes(32).toString('hex');

    // Atualiza o usuário com o novo token
    await this.userRepository.update(
      { id: user.id },
      {
        activationToken,
      },
    );

    // Envia o novo e-mail de ativação
    const activationUrl = `${this.configService.get<string>(
      'BASE_URL',
    )}/users/activate/${activationToken}`;

    await this.emailService.sendMail({
      to: user.email,
      subject: 'Golden Tiger - Novo Link de Ativação de Conta',
      template: 'user-activation', // Reutiliza o mesmo template
      context: {
        name: user.email,
        url: activationUrl,
      },
    });
  }
}