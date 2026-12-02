import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export const MOTIVOS = ['EMERGENCIA', 'BUS_RETRASADO', 'OVERRIDE_OPERADOR'] as const;
export const TIPOS_MENSAJE = ['FORZAR_FASE', 'EXTENDER_VERDE', 'RESTAURAR_PLAN'] as const;
export const FASES = ['VERDE_NS', 'VERDE_EO', 'ROJO'] as const;

export class SolicitarPrioridadDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  semaforoId: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  vehiculoId?: number;

  @ApiProperty({ example: 'BUS_RETRASADO', enum: MOTIVOS })
  @IsIn(MOTIVOS as unknown as string[])
  motivo: string;

  @ApiPropertyOptional({ example: 'EXTENDER_VERDE', enum: TIPOS_MENSAJE })
  @IsOptional()
  @IsIn(TIPOS_MENSAJE as unknown as string[])
  tipoMensaje?: string;

  @ApiProperty({ example: 'VERDE_NS', enum: FASES })
  @IsIn(FASES as unknown as string[])
  faseObjetivo: string;

  @ApiProperty({ example: 30, description: 'Duración de la prioridad en segundos (5..180)' })
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(180)
  duracionSeg: number;

  @ApiPropertyOptional({ example: 'linea=L1-NORTE', description: 'Datos extra que viajan en la trama NTCIP. Si supera 256 bytes se rechaza.' })
  @IsOptional()
  @IsString()
  payloadExtra?: string;
}
