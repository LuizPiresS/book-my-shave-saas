import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { LoginUseCase } from './application/use-cases/login/login.usecase';
import { LogoutUseCase } from './application/use-cases/logout/logout.usecase';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token/refresh-token.usecase';
import { JwtStrategy } from './domain/strategies/jwt.strategy';
import { RefreshTokenStrategy } from './domain/strategies/refresh-token.strategy';
import { AuthController } from './presentation/http/controllers/auth.controller';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.getOrThrow<string>('JWT_EXPIRES_IN'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    RefreshTokenUseCase,
    LogoutUseCase,
    JwtStrategy,
    RefreshTokenStrategy,
  ],
  exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
