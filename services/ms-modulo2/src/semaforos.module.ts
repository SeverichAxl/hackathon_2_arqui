import { Module } from '@nestjs/common';
import { LegadoClient } from './integracion/legado.client';
import { SemaforosController } from './semaforos.controller';
import { SemaforosService } from './semaforos.service';

@Module({
  controllers: [SemaforosController],
  providers: [SemaforosService, LegadoClient],
  exports: [SemaforosService],
})
export class SemaforosModule {}
