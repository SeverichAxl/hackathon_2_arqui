import { Module } from '@nestjs/common';
import { EventosAuditoriaController } from './eventos-auditoria.controller';
import { EventosAuditoriaService } from './eventos-auditoria.service';

@Module({
  controllers: [EventosAuditoriaController],
  providers: [EventosAuditoriaService],
  exports: [EventosAuditoriaService],
})
export class EventosAuditoriaModule {}
