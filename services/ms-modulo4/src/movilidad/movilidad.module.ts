import { Module } from '@nestjs/common';
import { MovilidadService } from './movilidad.service';
import { UnidadesController } from './unidades.controller';
import { ReservasController } from './reservas.controller';
import { DaniosController } from './danios.controller';
import { StatsController } from './stats.controller';

@Module({
  controllers: [
    UnidadesController,
    ReservasController,
    DaniosController,
    StatsController,
  ],
  providers: [MovilidadService],
})
export class MovilidadModule {}
