import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { MovilidadModule } from './movilidad/movilidad.module';
import { IntegracionModule } from './integracion/integracion.module';
import { EventosModule } from './eventos/eventos.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, MovilidadModule, IntegracionModule, EventosModule],
  controllers: [HealthController],
})
export class AppModule {}
