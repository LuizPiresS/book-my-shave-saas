import {
  Body,
  Controller,
  Get,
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
import { CreateGameDto } from '../dtos/create-game.dto';
import { JwtAuthGuard } from '../../../../auth/application/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../auth/application/guards/roles.guard';
import { Roles } from '../../../../auth/decorators/roles.decorator';
import { RoleName } from '../../../../roles/domain/enums/role-name.enum';
import { GamesService } from '../../../application/services/games.service';

@ApiTags('Jogos (Games)')
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista todos os jogos ativos para os jogadores' })
  @ApiResponse({
    status: 200,
    description: 'Lista de jogos ativos retornada com sucesso.',
  })
  findAllActive() {
    return this.gamesService.findAllActive();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cria um novo jogo (Acesso de Administrador)',
  })
  @ApiResponse({
    status: 201,
    description: 'O jogo foi criado com sucesso.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflito, um jogo com este nome já existe.',
  })
  create(@Body() createGameDto: CreateGameDto) {
    return this.gamesService.create(createGameDto);
  }
}
