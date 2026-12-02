import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MovilidadService } from './movilidad.service';
import { CreateUnidadDto } from './dto/create-unidad.dto';
import { CreateReporteDanioDto } from './dto/create-danio.dto';

@ApiTags('unidades')
@Controller('unidades')
export class UnidadesController {
  constructor(private readonly movilidad: MovilidadService) {}

  @Get()
  @ApiOperation({ summary: 'Listar unidades de movilidad compartida (scooters, bicis, carpooling)' })
  @ApiQuery({ name: 'estado', required: false, description: 'DISPONIBLE | RESERVADA | EN_USO | DANADA' })
  @ApiQuery({ name: 'tipo', required: false, description: 'SCOOTER | BICI | CARPOOLING' })
  @ApiQuery({ name: 'zona', required: false })
  @ApiQuery({ name: 'activo', required: false, type: Boolean })
  listar(
    @Query('estado') estado?: string,
    @Query('tipo') tipo?: string,
    @Query('zona') zona?: string,
    @Query('activo') activo?: string,
  ) {
    const activoBool = activo === undefined ? undefined : activo === 'true';
    return this.movilidad.listarUnidades(estado, tipo, zona, activoBool);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de una unidad' })
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.movilidad.obtenerUnidad(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar nueva unidad compartida' })
  crear(@Body() dto: CreateUnidadDto) {
    return this.movilidad.crearUnidad(dto);
  }

  @Patch(':id/baja')
  @ApiOperation({ summary: 'Dar de baja lógica a una unidad' })
  baja(@Param('id', ParseIntPipe) id: number) {
    return this.movilidad.bajaUnidad(id);
  }

  @Post(':id/danios')
  @ApiOperation({ summary: 'Reportar daño y bloquear inmediatamente la unidad como DANADA' })
  reportarDanio(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReporteDanioDto,
  ) {
    return this.movilidad.reportarDanio(id, dto);
  }
}
