import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsLatitude, IsLongitude, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CriterioRuta, ModoTransporte, TipoNodo } from '@prisma/client';

export class CrearNodoDto {
  @ApiProperty({ example: 'PAR-01' }) @IsString() @IsNotEmpty() @MaxLength(50) codigo: string;
  @ApiProperty({ example: 'Estación Central' }) @IsString() @IsNotEmpty() @MaxLength(150) nombre: string;
  @ApiProperty({ enum: TipoNodo }) @IsEnum(TipoNodo) tipo: TipoNodo;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) corredor?: string;
  @ApiProperty({ example: -16.5 }) @IsNumber() @IsLatitude() lat: number;
  @ApiProperty({ example: -68.15 }) @IsNumber() @IsLongitude() lng: number;
}

export class ActualizarNodoDto extends PartialType(CrearNodoDto) {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() activo?: boolean;
}

export class CrearAristaDto {
  @ApiProperty() @IsInt() @Min(1) origenId: number;
  @ApiProperty() @IsInt() @Min(1) destinoId: number;
  @ApiProperty({ enum: ModoTransporte }) @IsEnum(ModoTransporte) modo: ModoTransporte;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(50) lineaCodigo?: string;
  @ApiProperty() @IsNumber() @Min(0) distanciaKm: number;
  @ApiProperty() @IsNumber() @Min(0) minutosBase: number;
  @ApiProperty() @IsNumber() @Min(0) costoBaseBs: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) factorCo2GKm?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) penalizacionMin?: number;
}

export class PlanificarDto {
  @ApiProperty({ example: 1 }) @IsInt() @Min(1) origenId: number;
  @ApiProperty({ example: 6 }) @IsInt() @Min(1) destinoId: number;
  @ApiProperty({ enum: CriterioRuta }) @IsEnum(CriterioRuta) criterio: CriterioRuta;
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) ciudadanoRef?: string;
}

export class IniciarViajeDto {
  @ApiProperty({ example: 'USR-CIUD-104' }) @IsString() @IsNotEmpty() @MaxLength(100) ciudadanoRef: string;
}

export class AlternativaDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) origenId: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) destinoId: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() evitarCorredor?: string;
  @ApiPropertyOptional({ enum: ModoTransporte }) @IsOptional() @IsEnum(ModoTransporte) modo?: ModoTransporte;
}
