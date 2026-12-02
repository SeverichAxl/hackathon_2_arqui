import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, Min } from 'class-validator';

export const MODOS_VIAJE_VALIDOS = ['BUS', 'METRO', 'SCOOTER', 'BICI', 'CARPOOL', 'CAMINATA'] as const;

export class CobrarViajeDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'medioPagoId debe ser un número entero' })
  @Min(1, { message: 'medioPagoId debe ser mayor o igual a 1' })
  medioPagoId: number;

  @ApiProperty({
    example: ['BUS', 'METRO', 'SCOOTER'],
    enum: MODOS_VIAJE_VALIDOS,
    isArray: true,
  })
  @IsArray({ message: 'modos debe ser un arreglo de modos de transporte' })
  @ArrayMinSize(1, { message: 'Debe incluir al menos un modo de transporte' })
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.trim().toUpperCase() : v)) : value,
  )
  @IsIn(MODOS_VIAJE_VALIDOS, {
    each: true,
    message: 'Cada modo debe ser BUS, METRO, SCOOTER, BICI, CARPOOL o CAMINATA',
  })
  modos: string[];
}
