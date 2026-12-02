import { Module } from '@nestjs/common';
import { SemaforosModule } from './semaforos.module';
import { TransporteController } from './transporte.controller';
import { TransporteService } from './transporte.service';

@Module({
  imports: [SemaforosModule],
  controllers: [TransporteController],
  providers: [TransporteService],
  exports: [TransporteService],
})
export class TransporteModule {}
