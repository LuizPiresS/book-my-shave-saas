import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

/**
 * Representa o conteúdo bruto decodificado do token JWT.
 */
export interface JwtPayload {
  sub: string; // 'sub' (subject) é o ID do usuário por convenção JWT.
  email: string;
  roles: string[];
}

/**
 * Representa o objeto `user` que será anexado a cada requisição autenticada.
 * É uma boa prática ter um tipo específico para isso.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    this.logger.debug(
      `[JWT-VALIDATION] Validating JWT Payload: ${JSON.stringify(payload)}`,
    );

    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles,
    };
  }
}
