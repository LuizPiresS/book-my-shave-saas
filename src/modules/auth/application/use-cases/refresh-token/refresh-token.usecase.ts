import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service';
import { LoginUseCase } from '../login/login.usecase';
import * as bcrypt from 'bcrypt';

@Injectable()
export class RefreshTokenUseCase {
  constructor(
    private readonly prisma: PrismaService,
    // Reutilizamos o LoginUseCase para gerar os novos tokens
    private readonly loginUseCase: LoginUseCase,
  ) {}

  async execute(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.refreshToken) {
      throw new ForbiddenException('Acesso Negado');
    }

    // Compara o token recebido com o hash armazenado no banco
    const tokensMatch = await bcrypt.compare(refreshToken, user.refreshToken);

    if (!tokensMatch) {
      throw new ForbiddenException('Acesso Negado');
    }

    // Gera um novo par de tokens
    const tokens = await this.loginUseCase.getTokens(user.id, user.email);

    // Atualiza o hash do novo refresh token no banco (Rotação de Token)
    await this.loginUseCase.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }
}
