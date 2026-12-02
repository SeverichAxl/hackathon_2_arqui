import { Module } from '@nestjs/common';
import { PagosService } from './pagos.service';
import { MediosPagoController } from './medios-pago.controller';
import { ViajesController } from './viajes.controller';
import { TarifasController } from './tarifas.controller';
import { StatsController } from './stats.controller';

@Module({
  controllers: [
    MediosPagoController,
    ViajesController,
    TarifasController,
    StatsController,
  ],
  providers: [PagosService],
})
export class PagosModule {}
