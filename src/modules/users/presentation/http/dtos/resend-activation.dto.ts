import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class ResendActivationDto {
  @ApiProperty({
    description: 'O endereço de e-mail da conta que precisa de reativação.',
    example: 'jogador.esquecido@email.com',
  })
  @IsEmail({}, { message: 'Por favor, forneça um email válido.' })
  @IsNotEmpty({ message: 'O email não pode estar vazio.' })
  email: string;
}
