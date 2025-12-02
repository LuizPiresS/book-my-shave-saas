import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../../domain/repositories/user.repository.interface';

@Injectable()
export class ActivateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(token: string): Promise<{ message: string }> {
    // 1. Encontra o usuário pelo token de ativação.
    const user = await this.userRepository.findFirst({
      // Agora espera o objeto de argumentos completo
      where: {
        activationToken: token,
      },
    });

    if (!user) {
      throw new NotFoundException('Token de ativação inválido ou expirado.');
    }

    // 2. Verifica se a conta já não está ativa.
    if (user.isActive) {
      throw new BadRequestException('Esta conta já foi ativada.');
    }

    // 3. Atualiza o usuário para o estado ativo e limpa o token.
    await this.userRepository.update(
      { id: user.id },
      {
        isActive: true,
        emailVerifiedAt: new Date(),
        activationToken: null, // Limpa o token após o uso
      },
    );

    return { message: 'Conta ativada com sucesso! Você já pode fazer login.' };
  }
}
