import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export const TIPOS_MEDIO_PAGO = ['NFC', 'APP', 'QR'] as const;

export class CreateMedioPagoDto {
  @ApiProperty({ example: 'NFC-8842' })
  @IsString()
  @IsNotEmpty({ message: 'El código del medio de pago es obligatorio' })
  codigo: string;

  @ApiProperty({ example: 'Sofía Vargas' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del titular es obligatorio' })
  titular: string;

  @ApiProperty({ enum: TIPOS_MEDIO_PAGO, example: 'NFC' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(TIPOS_MEDIO_PAGO, { message: 'El tipo de medio de pago debe ser NFC, APP o QR' })
  tipo: string;

  @ApiPropertyOptional({ example: 50, default: 0 })
  @IsOptional()
  @IsNumber({}, { message: 'El saldo inicial debe ser numérico' })
  @Min(0, { message: 'El saldo inicial no puede ser negativo' })
  saldoInicialBs?: number;

  @ApiPropertyOptional({ example: 'Banco Unión' })
  @IsOptional()
  @IsString()
  entidadFinanciera?: string;
}
