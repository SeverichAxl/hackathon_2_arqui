import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export const MODOS_TARIFA_VALIDOS = ['BUS', 'METRO', 'SCOOTER', 'BICI', 'CARPOOL'] as const;

export class CambiarTarifaDto {
  @ApiProperty({ enum: MODOS_TARIFA_VALIDOS, example: 'BUS' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(MODOS_TARIFA_VALIDOS, {
    message: 'El modo de tarifa debe ser BUS, METRO, SCOOTER, BICI o CARPOOL',
  })
  modo: string;

  @ApiProperty({ example: 3.0 })
  @IsNumber({}, { message: 'nuevoMontoBs debe ser numérico' })
  @IsPositive({ message: 'nuevoMontoBs debe ser mayor a 0' })
  nuevoMontoBs: number;

  @ApiProperty({ example: 'Ajuste por hora pico e incentivo eléctrico' })
  @IsString()
  @IsNotEmpty({ message: 'El motivo regulatorio del cambio es obligatorio' })
  motivo: string;

  @ApiPropertyOptional({ example: 'admin.tarifas' })
  @IsOptional()
  @IsString()
  creadoPor?: string;
}

export class PatchTarifaDto {
  @ApiPropertyOptional({ enum: MODOS_TARIFA_VALIDOS, example: 'BUS' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(MODOS_TARIFA_VALIDOS, {
    message: 'El modo de tarifa debe ser BUS, METRO, SCOOTER, BICI o CARPOOL',
  })
  modo?: string;

  @ApiProperty({ example: 3.0 })
  @IsNumber({}, { message: 'nuevoMontoBs debe ser numérico' })
  @IsPositive({ message: 'nuevoMontoBs debe ser mayor a 0' })
  nuevoMontoBs: number;

  @ApiPropertyOptional({ example: 'Actualización de tarifa vigente' })
  @IsOptional()
  @IsString()
  motivo?: string;

  @ApiPropertyOptional({ example: 'admin.tarifas' })
  @IsOptional()
  @IsString()
  creadoPor?: string;
}
