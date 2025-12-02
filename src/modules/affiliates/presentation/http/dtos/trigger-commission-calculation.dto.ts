import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class TriggerCommissionCalculationDto {
  @ApiProperty({
    description: 'A data de início do período de cálculo (formato ISO 8601).',
    example: '2025-07-01T00:00:00.000Z',
  })
  @IsDateString()
  startDate: Date;

  @ApiProperty({
    description: 'A data de fim do período de cálculo (formato ISO 8601).',
    example: '2025-08-01T00:00:00.000Z',
  })
  @IsDateString()
  endDate: Date;
}
