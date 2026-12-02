import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export const METODOS_DESBLOQUEO = ['QR', 'APP'] as const;

export class CreateReservaDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'unidadId debe ser un número entero' })
  @Min(1, { message: 'unidadId debe ser mayor o igual a 1' })
  unidadId: number;

  @ApiProperty({ example: 'ciudadano.ana@urbanflow.bo' })
  @IsString()
  @IsNotEmpty({ message: 'El identificador de usuario es obligatorio' })
  usuario: string;
}

export class DesbloquearReservaDto {
  @ApiProperty({ example: 'ciudadano.ana@urbanflow.bo' })
  @IsString()
  @IsNotEmpty({ message: 'El usuario es obligatorio para validar titularidad' })
  usuario: string;

  @ApiProperty({ enum: METODOS_DESBLOQUEO, example: 'QR' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(METODOS_DESBLOQUEO, { message: 'El método de desbloqueo debe ser QR o APP' })
  metodo: string;
}

export class FinalizarReservaDto {
  @ApiPropertyOptional({ example: 'Zona Prado' })
  @IsOptional()
  @IsString()
  zonaFin?: string;

  @ApiPropertyOptional({ example: -16.5021 })
  @IsOptional()
  @IsNumber({}, { message: 'lat debe ser numérico' })
  lat?: number;

  @ApiPropertyOptional({ example: -68.1319 })
  @IsOptional()
  @IsNumber({}, { message: 'lng debe ser numérico' })
  lng?: number;

  @ApiPropertyOptional({ example: 1850 })
  @IsOptional()
  @IsInt({ message: 'distanciaM debe ser entero en metros' })
  @Min(0, { message: 'distanciaM no puede ser negativa' })
  distanciaM?: number;
}
