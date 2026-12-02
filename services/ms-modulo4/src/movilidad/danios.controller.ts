import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MovilidadService } from './movilidad.service';

@ApiTags('danios')
@Controller('danios')
export class DaniosController {
  constructor(private readonly movilidad: MovilidadService) {}

  @Get()
  @ApiOperation({ summary: 'Listar reportes de daños de unidades' })
  listar() {
    return this.movilidad.listarDanios();
  }
}
