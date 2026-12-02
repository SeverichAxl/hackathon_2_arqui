import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { IntegracionModule } from './integracion/integracion.module';
import { EventosModule } from './eventos/eventos.module';
import { SemaforosModule } from './semaforos.module';
import { TransporteModule } from './transporte.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    IntegracionModule,
    EventosModule,
    SemaforosModule,
    TransporteModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
