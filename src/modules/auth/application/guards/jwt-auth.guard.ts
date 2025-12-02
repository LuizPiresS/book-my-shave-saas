import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Este é o Guard de autenticação. Ele será usado com o decorator @UseGuards()
 * nos endpoints que requerem um usuário autenticado.
 *
 * Ao estender AuthGuard('jwt'), ele automaticamente invoca a JwtStrategy
 * que configuramos.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
