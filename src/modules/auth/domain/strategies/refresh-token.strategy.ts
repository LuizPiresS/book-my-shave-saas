import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface RefreshTokenPayload {
  sub: string;
  email: string;
}

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true, // Precisamos do request para pegar o token bruto
    });
  }

  validate(req: Request, payload: RefreshTokenPayload) {
    // A função validate só é chamada se o token for extraído com sucesso,
    // então podemos garantir que o cabeçalho 'authorization' existe.
    // Usamos o operador '!' para informar isso ao TypeScript.
    const refreshToken = req.get('authorization')!.replace('Bearer', '').trim();
    return { ...payload, refreshToken };
  }
}
