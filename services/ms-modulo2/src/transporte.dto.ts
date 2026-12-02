import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export const TIPOS_VEHICULO = ['BUS', 'METRO', 'AMBULANCIA', 'BOMBEROS', 'POLICIA'] as const;
export const TIPOS_EMERGENCIA = ['AMBULANCIA', 'BOMBEROS', 'POLICIA'];

export class ActualizarRutaDto {
  @ApiProperty({ example: 1, description: 'ID del nodo de origen en M1' })
  @IsInt() @Min(1)
  origenId: number;

  @ApiProperty({ example: 6, description: 'ID del nodo de destino en M1' })
  @IsInt() @Min(1)
  destinoId: number;
}

export class CreateVehiculoDto {
  @ApiProperty({ example: 'BUS-103' })
  @IsString()
  @IsNotEmpty()
  codigo: string;

  @ApiProperty({ example: 'BUS', enum: TIPOS_VEHICULO })
  @IsIn(TIPOS_VEHICULO as unknown as string[])
  tipo: string;

  @ApiPropertyOptional({ example: 'L1-NORTE' })
  @IsOptional()
  @IsString()
  lineaCodigo?: string;

  @ApiProperty({ example: 'Corredor Norte-Sur' })
  @IsString()
  @IsNotEmpty()
  corredor: string;

  @ApiProperty({ example: 'cond.ana' })
  @IsString()
  @IsNotEmpty()
  conductor: string;

  @ApiPropertyOptional({ example: 80 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacidad?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  ocupacionPct?: number;

  @ApiPropertyOptional({ example: false, description: 'Se fuerza a true para AMBULANCIA, BOMBEROS y POLICIA' })
  @IsOptional()
  @IsBoolean()
  emergencia?: boolean;
}

export class RegistrarPosicionDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  vehiculoId: number;

  @ApiProperty({ example: -16.5002 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: -68.1342 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiProperty({ example: 14.5 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  velocidadKmh: number;

  @ApiPropertyOptional({ example: 88 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  ocupacionPct?: number;

  @ApiPropertyOptional({ example: 7, description: 'Minutos de retraso respecto a la franja programada' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  retrasoMin?: number;

  @ApiPropertyOptional({ example: 'PAR-03' })
  @IsOptional()
  @IsString()
  paradaCercana?: string;

  @ApiPropertyOptional({ example: 'NTCIP-INT-01', description: 'Semáforo de la intersección próxima' })
  @IsOptional()
  @IsString()
  semaforoCodigo?: string;
}
