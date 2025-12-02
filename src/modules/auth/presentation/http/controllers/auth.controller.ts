import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { LoginUseCase } from '../../../application/use-cases/login/login.usecase';
import { LogoutUseCase } from '../../../application/use-cases/logout/logout.usecase';
import { RefreshTokenUseCase } from '../../../application/use-cases/refresh-token/refresh-token.usecase';
import { JwtAuthGuard } from '../../../application/guards/jwt-auth.guard';
import { RefreshTokenGuard } from '../../../application/guards/refresh-token.guard';
import { AuthUser } from '../../../decorators/auth-user.decorator';
import { LoginDto } from '../dtos/login.dto';

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autentica um usuário e retorna um JWT' })
  @ApiResponse({
    status: 200,
    description: 'Usuário autenticado com sucesso.',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas.' })
  login(@Body() loginDto: LoginDto) {
    return this.loginUseCase.execute(loginDto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Desloga o usuário' })
  @ApiResponse({ status: 200, description: 'Logout realizado com sucesso.' })
  logout(@AuthUser() user: { sub: string }) {
    return this.logoutUseCase.execute(user.sub);
  }

  @Post('refresh')
  @UseGuards(RefreshTokenGuard)
  @ApiBearerAuth('JWT-auth') // O refresh token também é enviado como Bearer
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renova o token de acesso' })
  @ApiResponse({
    status: 200,
    description: 'Token de acesso renovado com sucesso.',
  })
  refreshTokens(@AuthUser() user: { sub: string; refreshToken: string }) {
    return this.refreshTokenUseCase.execute(user.sub, user.refreshToken);
  }
}
