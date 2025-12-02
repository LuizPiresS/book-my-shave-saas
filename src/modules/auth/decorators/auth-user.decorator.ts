import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const AuthUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    // request.user é populado pela estratégia do Passport (JwtStrategy ou RefreshTokenStrategy)
    return request.user;
  },
);