import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MovilidadService } from './movilidad.service';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly movilidad: MovilidadService) {}

  @Get()
  @ApiOperation({ summary: 'KPIs de movilidad compartida para el Panel de Analítica' })
  obtenerStats() {
    return this.movilidad.obtenerStats();
  }
}
