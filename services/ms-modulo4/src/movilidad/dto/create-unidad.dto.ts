import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export const TIPOS_UNIDAD = ['SCOOTER', 'BICI', 'CARPOOLING'] as const;

export class CreateUnidadDto {
  @ApiProperty({ example: 'SCT-205' })
  @IsString()
  @IsNotEmpty({ message: 'El código de la unidad es obligatorio' })
  codigo: string;

  @ApiProperty({ enum: TIPOS_UNIDAD, example: 'SCOOTER' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(TIPOS_UNIDAD, { message: 'El tipo debe ser SCOOTER, BICI o CARPOOLING' })
  tipo: string;

  @ApiProperty({ example: 'UrbanScoot' })
  @IsString()
  @IsNotEmpty({ message: 'El proveedor es obligatorio' })
  proveedor: string;

  @ApiProperty({ example: 'Zona Estación Central' })
  @IsString()
  @IsNotEmpty({ message: 'La zona es obligatoria' })
  zona: string;

  @ApiPropertyOptional({ example: 90, default: 100 })
  @IsOptional()
  @IsInt({ message: 'bateriaPct debe ser un entero entre 0 y 100' })
  @Min(0, { message: 'La batería mínima es 0%' })
  @Max(100, { message: 'La batería máxima es 100%' })
  bateriaPct?: number;

  @ApiProperty({ example: -16.4955 })
  @IsNumber({}, { message: 'lat debe ser numérico' })
  lat: number;

  @ApiProperty({ example: -68.1336 })
  @IsNumber({}, { message: 'lng debe ser numérico' })
  lng: number;
}
