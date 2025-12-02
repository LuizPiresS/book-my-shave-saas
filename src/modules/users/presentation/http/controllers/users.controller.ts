import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UserService } from '../../../application/services/users.service';
import { CreateUserDto } from '../dtos/create-user.dto';
import { ResendActivationDto } from '../dtos/resend-activation.dto';
import { UpdateUserDto } from '../dtos/update-user.dto';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../auth/application/guards/roles.guard';

@ApiTags('Usuários / Jogadores')
@Controller('users')
export class UsersController {
  constructor(private readonly userService: UserService) {}

  // --- ROTA PÚBLICA ---
  @Post()
  // Sobrescreve a regra global para ser mais restritivo neste endpoint.
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 requisições por minuto
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Registra um novo jogador',
    description:
      'Endpoint público para que novos jogadores possam criar suas contas. Um e-mail de ativação será enviado.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Registro bem-sucedido. Verifique seu e-mail para ativar a conta.',
    schema: {
      example: {
        message:
          'Registro realizado com sucesso. Verifique seu e-mail para ativar sua conta.',
      },
    },
  })
  @ApiResponse({
    status: 409,
    description:
      'Conflito, o e-mail ou CPF fornecido já está em uso por outro jogador.',
  })
  async create(
    @Body() createUserDto: CreateUserDto,
    // A lógica de IP foi removida. O fingerprint agora vem diretamente no DTO.
  ) {
    await this.userService.create(createUserDto);
    return {
      message:
        'Registro realizado com sucesso. Verifique seu e-mail para ativar sua conta.',
    };
  }

  @Get('activate/:token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ativa a conta de um jogador' })
  @ApiResponse({
    status: 200,
    description: 'Conta ativada com sucesso.',
    schema: {
      example: {
        message: 'Conta ativada com sucesso! Você já pode fazer login.',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Token de ativação inválido ou expirado.',
  })
  activate(@Param('token') token: string) {
    return this.userService.activate(token);
  }

  @Post('resend-activation')
  // Aplica um limite de requisições muito restrito para evitar abuso/spam de e-mails.
  @Throttle({ default: { limit: 2, ttl: 60000 * 5 } }) // 2 requisições a cada 5 minutos por IP
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reenvia o e-mail de ativação da conta' })
  @ApiResponse({
    status: 200,
    description:
      'Confirmação de que a solicitação foi recebida. Por segurança, a mensagem é a mesma, existindo ou não a conta.',
    schema: {
      example: {
        message:
          'Se uma conta com este e-mail existir e não estiver ativa, um novo link de ativação foi enviado.',
      },
    },
  })
  async resendActivation(@Body() resendActivationDto: ResendActivationDto) {
    await this.userService.resendActivation(resendActivationDto);
    // Retorna sempre uma mensagem genérica para não revelar se um e-mail está ou não cadastrado.
    return {
      message:
        'Se uma conta com este e-mail existir e não estiver ativa, um novo link de ativação foi enviado.',
    };
  }

  // --- ROTAS PROTEGIDAS (Acesso de Administrador) ---

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Lista todos os jogadores (Acesso de Administrador)',
    description:
      'Retorna uma lista de todos os jogadores cadastrados na plataforma. Requer permissão de administrador.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de jogadores retornada com sucesso.',
  })
  findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Busca um jogador pelo ID (Acesso de Administrador)',
    description:
      'Retorna os detalhes de um jogador específico. Requer permissão de administrador.',
  })
  @ApiParam({ name: 'id', description: 'ID do jogador', type: String })
  @ApiResponse({
    status: 200,
    description: 'Dados do jogador encontrados.',
  })
  @ApiResponse({ status: 404, description: 'Jogador não encontrado.' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Atualiza dados de um jogador (Acesso de Administrador)',
    description:
      'Permite a um administrador atualizar informações de um jogador. Requer permissão de administrador.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do jogador a ser atualizado',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Dados do jogador atualizados com sucesso.',
  })
  @ApiResponse({ status: 404, description: 'Jogador não encontrado.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove ou desativa um jogador (Acesso de Administrador)',
    description:
      'Permite a um administrador remover (soft delete) a conta de um jogador. Requer permissão de administrador.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do jogador a ser removido',
    type: String,
  })
  @ApiResponse({ status: 204, description: 'Jogador removido com sucesso.' })
  @ApiResponse({ status: 404, description: 'Jogador não encontrado.' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.remove(id);
  }
}
