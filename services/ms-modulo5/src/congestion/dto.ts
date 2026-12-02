import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';

export class CorredorDto {
  @ApiProperty() @IsString() @IsNotEmpty() codigo: string;
  @ApiProperty() @IsString() @IsNotEmpty() nombre: string;
  @ApiProperty() @IsInt() @Min(1) capacidadVehHora: number;
  @ApiProperty() @IsInt() @Min(0) flujoActualVehHora: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) velocidadMediaKmh?: number;
}
export class PrediccionDto {
  @ApiProperty() @IsInt() @Min(1) corredorId: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) flujoActualVehHora?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() esHoraPico?: boolean;
}
export class ReenrutamientoDto {
  @ApiProperty() @IsInt() @Min(1) corredorId: number;
  @ApiProperty() @IsString() @IsNotEmpty() vehiculoCodigo: string;
  @ApiProperty() @IsString() @IsNotEmpty() lineaCodigo: string;
  @ApiProperty() @IsString() @IsNotEmpty() conductor: string;
  @ApiProperty({ enum: ['CONGESTION_PREDICHA', 'RETRASO', 'EMERGENCIA'] }) @IsIn(['CONGESTION_PREDICHA', 'RETRASO', 'EMERGENCIA']) motivo: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() rutaAnterior?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsObject() rutaAlternativa?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) origenId?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) destinoId?: number;
}
export class AckDto { @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() conductor?: string; }
