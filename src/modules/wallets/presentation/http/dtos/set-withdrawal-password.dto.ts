import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class SetWithdrawalPasswordDto {
  @ApiProperty({
    description: 'A senha de login atual do usuário, para autorização.',
    example: 'ApostaGanha#123',
    minLength: 6,
  })
  @IsString()
  @IsNotEmpty({ message: 'A senha atual não pode estar vazia.' })
  currentPassword: string;

  @ApiProperty({
    description: 'A nova senha de saque, que deve ter 6 dígitos.',
    example: '123456',
    minLength: 6,
    maxLength: 6,
  })
  @IsString()
  @IsNotEmpty({ message: 'A nova senha de saque não pode estar vazia.' })
  @Length(6, 6, { message: 'A senha de saque deve ter exatamente 6 dígitos.' })
  newWithdrawalPassword: string;
}