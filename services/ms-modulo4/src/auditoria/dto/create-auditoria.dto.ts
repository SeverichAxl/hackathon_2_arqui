import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAuditoriaDto {
  @ApiProperty({ example: 'HistoriaClinica' })
  @IsString()
  @IsNotEmpty()
  entidad: string;

  @ApiPropertyOptional({ example: 'REG-001' })
  @IsOptional()
  @IsString()
  registroId?: string;

  @ApiProperty({ example: 'ACTUALIZACION_REGULATORIA' })
  @IsString()
  @IsNotEmpty()
  accion: string;

  @ApiPropertyOptional({ example: 'auditor.regulador' })
  @IsOptional()
  @IsString()
  usuario?: string;

  @ApiPropertyOptional({ example: { evento: 'Modificacion sensible', estadoAnterior: 'ACTIVO' } })
  @IsOptional()
  detalles?: Record<string, any>;
}
