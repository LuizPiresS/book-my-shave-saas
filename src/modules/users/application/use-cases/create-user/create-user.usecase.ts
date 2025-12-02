import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { CreateUserDto } from '../../../presentation/http/dtos/create-user.dto';
import { RoleName } from '../../../../roles/domain/enums/role-name.enum';
import { User } from '@prisma/client';
import {
  EMAIL_SERVICE_TOKEN,
  IEmailService,
} from '../../../../../shared/notifications/domain/email.service.interface';
import {
  AFFILIATE_REPOSITORY_TOKEN,
  IAffiliateRepository,
} from '../../../../affiliates/domain/repositories/affiliate.repository.interface';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../../domain/repositories/user.repository.interface';
import {
  IRoleRepository,
  ROLE_REPOSITORY_TOKEN,
} from '../../../../roles/domain/repositories/role.repository.interface';

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    @Inject(ROLE_REPOSITORY_TOKEN)
    private readonly roleRepository: IRoleRepository,
    @Inject(EMAIL_SERVICE_TOKEN) private readonly emailService: IEmailService,
    private readonly configService: ConfigService,
    @Inject(AFFILIATE_REPOSITORY_TOKEN)
    private readonly affiliateRepository: IAffiliateRepository,
  ) {}

  async execute(createUserDto: CreateUserDto): Promise<Omit<User, 'password'>> {
    // 1. Verifica se o e-mail ou CPF já existem.
    // Esta verificação é feita no repositório para manter a lógica de acesso a dados encapsulada.
    const existingUser = await this.userRepository.findFirst({
      where: {
        OR: [{ email: createUserDto.email }, { cpf: createUserDto.cpf }],
      },
      select: {
        email: true,
        cpf: true,
      },
    });

    if (existingUser) {
      if (existingUser.email === createUserDto.email) {
        throw new ConflictException('O e-mail fornecido já está em uso.');
      }
      if (existingUser.cpf === createUserDto.cpf) {
        throw new ConflictException('O CPF fornecido já está em uso.');
      }
    }

    // 2. Busca a role padrão 'CLIENT' usando o repositório de roles.
    const clientRole = await this.roleRepository.findByName(RoleName.CLIENT);

    if (!clientRole) {
      throw new InternalServerErrorException(
        'Configuração de Role de Cliente não encontrada.',
      );
    }

    // 3. Valida o código de referência e previne a auto-referência.
    let affiliateId: string | undefined = undefined;
    if (createUserDto.referralCode) {
      const affiliate = await this.affiliateRepository.findByReferralCode(
        createUserDto.referralCode,
      );
      if (affiliate) {
        // Busca o usuário que é o afiliado para obter seu fingerprint.
        const affiliateUser = await this.userRepository.findByUnique({
          id: affiliate.userId,
        });

        // Compara o fingerprint do novo usuário com o do afiliado.
        if (
          affiliateUser &&
          affiliateUser.deviceFingerprint === createUserDto.deviceFingerprint
        ) {
          throw new ForbiddenException('Auto-referência não é permitida.');
        }

        affiliateId = affiliate.id;
      } else {
        throw new BadRequestException(
          'O código de referência fornecido é inválido.',
        );
      }
    }

    // 3. Generate an activation token
    const activationToken = crypto.randomBytes(32).toString('hex'); // 4. Gera o token de ativação.

    // 5. Criptografa a senha.
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10); // 5. Criptografa a senha.

    // 6. Cria o novo usuário e sua carteira.
    const { password, ...newUser } = await this.userRepository.create({
      email: createUserDto.email,
      cpf: createUserDto.cpf,
      password: hashedPassword,
      deviceFingerprint: createUserDto.deviceFingerprint, // Salva o fingerprint
      isActive: false,
      activationToken,
      roles: { connect: { id: clientRole.id } },
      Wallet: { create: {} },
      // Conecta o usuário ao afiliado, se um código de referência válido foi fornecido.
      ...(affiliateId && { referredBy: { connect: { id: affiliateId } } }),
    });

    // 7. Envia o e-mail de confirmação de forma assíncrona.
    const activationUrl = `${this.configService.get<string>(
      'BASE_URL',
    )}/users/activate/${activationToken}`;

    await this.emailService.sendMail({
      to: newUser.email,
      subject: 'Bem-vindo ao Golden Tiger! Ative sua conta',
      template: 'user-activation',
      context: {
        name: newUser.email, // Futuramente, pode ser um nome de perfil
        url: activationUrl,
      },
    });

    return newUser;
  }
}
