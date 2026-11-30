import { Global, Module } from '@nestjs/common';
import { IntegracionController } from './integracion.controller';
import { Modulo1Client } from './modulo1.client';
import { LegadoClient } from './legado.client';

@Global()
@Module({
  controllers: [IntegracionController],
  providers: [Modulo1Client, LegadoClient],
  exports: [Modulo1Client, LegadoClient],
})
export class IntegracionModule {}
