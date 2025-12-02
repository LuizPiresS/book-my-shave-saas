import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PixKeyType } from '@prisma/client';

export class UpdateWalletDto {
  @ApiProperty({
    description: 'O tipo da chave PIX a ser definida na carteira.',
    enum: PixKeyType,
    example: PixKeyType.CPF,
    required: false,
  })
  @IsOptional()
  @IsEnum(PixKeyType)
  pixKeyType?: PixKeyType;

  @ApiProperty({
    description: 'A chave PIX a ser definida na carteira.',
    example: '12345678901',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  pixKey?: string;
}