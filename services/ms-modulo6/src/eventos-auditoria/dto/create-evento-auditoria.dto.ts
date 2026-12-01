import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateEventoAuditoriaDto {
  @ApiPropertyOptional({ description: 'Sobre opcional de Plan B HTTP ({ topico, payload })' })
  @IsOptional()
  @IsString()
  topico?: string;

  @ApiPropertyOptional({ description: 'Payload del sobre Plan B HTTP' })
  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'TARIFA', enum: ['REENRUTAMIENTO', 'TARIFA'] })
  @IsOptional()
  @IsString()
  cadena?: string;

  @ApiPropertyOptional({ example: 'eb8a9f20-4c12-4a89-9a10-001122334455' })
  @IsOptional()
  @IsString()
  eventoOrigenId?: string;

  @ApiPropertyOptional({ example: 'CORR-ORD-102' })
  @IsOptional()
  @IsString()
  correlacionId?: string;

  @ApiPropertyOptional({ example: 'CAMBIO_TARIFA' })
  @IsOptional()
  @IsString()
  tipo?: string;

  @ApiPropertyOptional({ example: 'TARIFA_CREADA' })
  @IsOptional()
  @IsString()
  etapa?: string;

  @ApiPropertyOptional({ example: 'ms-pagos' })
  @IsOptional()
  @IsString()
  servicioOrigen?: string;

  @ApiPropertyOptional({ example: 'Tarifa' })
  @IsOptional()
  @IsString()
  entidad?: string;

  @ApiPropertyOptional({ example: 'METRO-v2' })
  @IsOptional()
  @IsString()
  entidadId?: string;

  @ApiPropertyOptional({ example: 'USUARIO' })
  @IsOptional()
  @IsString()
  actorTipo?: string;

  @ApiPropertyOptional({ example: 'admin.tarifas' })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  payloadAntes?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  payloadDespues?: Record<string, unknown>;
}

export class SellarCheckpointDto {
  @ApiProperty({ example: 'REENRUTAMIENTO', enum: ['REENRUTAMIENTO', 'TARIFA'] })
  @IsString()
  @IsNotEmpty()
  cadena: string;

  @ApiProperty({ example: '2026-T4' })
  @IsString()
  @IsNotEmpty()
  trimestre: string;

  @ApiProperty({ example: 'ente.regulador.transporte' })
  @IsString()
  @IsNotEmpty()
  firmadoPor: string;
}
