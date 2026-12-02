import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { EventosModule } from '../eventos/eventos.module';
import { AristasController, NodosController, RutasController, StatsController } from './rutas.controller';
import { RutasService } from './rutas.service';

@Module({
  imports: [PrismaModule, EventosModule],
  controllers: [NodosController, AristasController, RutasController, StatsController],
  providers: [RutasService],
})
export class RutasModule {}
