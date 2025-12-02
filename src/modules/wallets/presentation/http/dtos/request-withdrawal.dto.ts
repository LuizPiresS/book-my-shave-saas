import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsPositive,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

export class RequestWithdrawalDto {
  @ApiProperty({
    description: 'O valor a ser sacado. O valor mínimo é 50.',
    example: 150.5,
    type: Number, // Garante que o Swagger UI use um campo de número.
  })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message: 'O valor do saque deve ser um número com até 2 casas decimais.',
    },
  )
  @IsPositive({ message: 'O valor do saque deve ser um número positivo.' })
  @Min(5, { message: 'O valor mínimo para saque é de R$ 5,00.' })
  amount: number;

  @ApiProperty({
    description: 'A senha de 6 dígitos para confirmar o saque.',
    example: '123456',
    minLength: 6,
    maxLength: 6,
  })
  @IsString({ message: 'A senha de saque deve ser um texto.' })
  @Length(6, 6, { message: 'A senha de saque deve ter exatamente 6 dígitos.' })
  @Matches(/^[0-9]{6}$/, {
    message: 'A senha de saque deve conter apenas números.',
  })
  withdrawalPassword: string;
}
