import { Controller, Get, UseGuards } from '@nestjs/common';
import { Roles } from '../../../decorators/roles.decorator';
import { RolesGuard } from '../../../application/guards/roles.guard';
import { JwtStrategy } from '../../../domain/strategies/jwt.strategy';

@Controller('roles')
@UseGuards(JwtStrategy, RolesGuard) // Aplica os guards em todos os endpoints
export class RolesController {
  // ...

  @Get()
  @Roles('ADMIN') // Apenas usuários com a role 'ADMIN' podem listar as roles
  findAll() {
    // ... lógica para listar roles
  }
}
