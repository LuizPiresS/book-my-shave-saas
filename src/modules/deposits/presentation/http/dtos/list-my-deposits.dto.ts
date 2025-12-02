import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListMyDepositsQueryDto {
  @ApiPropertyOptional({
    description: 'Número da página para a paginação.',
    default: 1,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Número de itens por página.',
    default: 10,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}

export class DepositHistoryItemDto {
  @ApiProperty({ example: 'a1b2c3d4-...' })
  id: string;

  @ApiProperty({ example: '100.00' })
  amount: string;

  @ApiProperty({
    description: 'Status do depósito.',
    example: 'CONFIRMED',
    enum: ['PENDING', 'CONFIRMED', 'FAILED'],
  })
  status: string;

  @ApiProperty({ example: '2023-10-27T10:00:00.000Z' })
  createdAt: Date;
}

export class ListMyDepositsResponseDto {
  @ApiProperty({ type: [DepositHistoryItemDto] })
  data: DepositHistoryItemDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;
}