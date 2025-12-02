import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    description: 'O endereço de e-mail único do jogador.',
    example: 'jogador777@email.com',
  })
  @IsEmail({}, { message: 'Por favor, forneça um email válido.' })
  @IsNotEmpty({ message: 'O email não pode estar vazio.' })
  email: string;

  @ApiProperty({
    description: 'A senha do jogador, com no mínimo 6 caracteres.',
    example: 'ApostaGanha#123',
    minLength: 6,
  })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres.' })
  @IsNotEmpty({ message: 'A senha não pode estar vazia.' })
  password: string;

  @ApiProperty({
    description: 'O CPF único do jogador (apenas números).',
    example: '12345678901',
    minLength: 11,
    maxLength: 11,
  })
  @IsString()
  @IsNotEmpty({ message: 'O CPF não pode estar vazio.' })
  @Length(11, 11, { message: 'O CPF deve conter 11 dígitos.' })
  cpf: string;

  @ApiProperty({
    description: 'O código de indicação de um afiliado (opcional).',
    example: 'AFILIADO777',
    required: false,
  })
  @IsString()
  @IsOptional()
  referralCode?: string;

  @ApiProperty({
    description:
      'A impressão digital única do dispositivo/navegador do usuário, gerada pelo frontend.',
    example: 'a1b2c3d4e5f6g7h8i9j0',
  })
  @IsString()
  @IsNotEmpty()
  deviceFingerprint: string;
}
