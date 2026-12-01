import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { EventosAuditoriaModule } from './eventos-auditoria/eventos-auditoria.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, EventosAuditoriaModule],
  controllers: [HealthController],
})
export class AppModule {}
