import { Module } from '@nestjs/common';
import { EventosModule } from '../eventos/eventos.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CongestionController } from './congestion.controller';
import { CongestionService } from './congestion.service';

@Module({ imports: [PrismaModule, EventosModule], controllers: [CongestionController], providers: [CongestionService] })
export class CongestionModule {}
