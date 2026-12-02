import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export const SEVERIDADES_DANIO = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] as const;

export class CreateReporteDanioDto {
  @ApiProperty({ example: 'ciudadano.carlos@urbanflow.bo' })
  @IsString()
  @IsNotEmpty({ message: 'reportadoPor es obligatorio' })
  reportadoPor: string;

  @ApiProperty({ example: 'Manubrio flojo y luz delantera apagada' })
  @IsString()
  @IsNotEmpty({ message: 'La descripción del daño es obligatoria' })
  descripcion: string;

  @ApiProperty({ enum: SEVERIDADES_DANIO, example: 'ALTA' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(SEVERIDADES_DANIO, {
    message: 'La severidad debe ser BAJA, MEDIA, ALTA o CRITICA',
  })
  severidad: string;
}
