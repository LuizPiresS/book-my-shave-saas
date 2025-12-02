import { PartialType } from '@nestjs/swagger';
import { CreateGameDto } from './create-game.dto';

// UpdateGameDto herda todas as validações de CreateGameDto, mas torna todos os campos opcionais.
export class UpdateGameDto extends PartialType(CreateGameDto) {}
