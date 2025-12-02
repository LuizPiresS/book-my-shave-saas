import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description: 'Nome completo do usuário.',
    example: 'João da Silva',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @ApiPropertyOptional({
    description: 'Data de nascimento no formato YYYY-MM-DD.',
    example: '1990-01-15',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'Número de telefone com código do país.',
    example: '+5511999998888',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @ApiPropertyOptional({ description: 'Endereço, linha 1.', example: 'Rua Principal, 123' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine1?: string;

  @ApiPropertyOptional({ description: 'Endereço, linha 2 (complemento).', example: 'Apto 4B' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @ApiPropertyOptional({ description: 'Cidade.', example: 'São Paulo' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ description: 'Estado ou Província.', example: 'SP' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional({ description: 'Código Postal (CEP).', example: '01001-000' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  zipCode?: string;

  @ApiPropertyOptional({ description: 'País.', example: 'Brasil' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;
}

export class ProfileResponseDto extends UpdateProfileDto {
  @ApiProperty({ example: 'c1b2a3d4-...' })
  id: string;

  @ApiProperty({ example: 'a1b2c3d4-...' })
  userId: string;
}