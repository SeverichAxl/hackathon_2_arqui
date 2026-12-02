import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PagosService } from './pagos.service';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly pagos: PagosService) {}

  @Get()
  @ApiOperation({ summary: 'KPIs de recaudación y ahorro multimodal para Analítica' })
  obtenerStats() {
    return this.pagos.obtenerStats();
  }
}
