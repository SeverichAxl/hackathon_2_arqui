import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class RecargarMedioPagoDto {
  @ApiProperty({ example: 30 })
  @IsNumber({}, { message: 'El monto de recarga debe ser numérico' })
  @IsPositive({ message: 'El monto de recarga debe ser mayor a 0' })
  montoBs: number;

  @ApiPropertyOptional({ example: 'BNB' })
  @IsOptional()
  @IsString()
  entidadFinanciera?: string;
}
