import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ActualizarRutaDto, CreateVehiculoDto, RegistrarPosicionDto } from './transporte.dto';
import { TransporteService } from './transporte.service';

@ApiTags('transporte')
@Controller()
export class TransporteController {
  constructor(private readonly service: TransporteService) {}

  @Get('vehiculos')
  @ApiQuery({ name: 'tipo', required: false })
  @ApiQuery({ name: 'corredor', required: false })
  @ApiQuery({ name: 'activo', required: false, type: Boolean })
  listarVehiculos(
    @Query('tipo') tipo?: string,
    @Query('corredor') corredor?: string,
    @Query('activo') activo?: string,
  ) {
    return this.service.listarVehiculos(tipo, corredor, activo === undefined ? undefined : activo === 'true');
  }

  @Post('vehiculos')
  crearVehiculo(@Body() dto: CreateVehiculoDto) {
    return this.service.crearVehiculo(dto);
  }

  @Patch('vehiculos/:id/baja')
  bajaVehiculo(@Param('id', ParseIntPipe) id: number) {
    return this.service.bajaVehiculo(id);
  }

  @Patch('vehiculos/:id/ruta')
  @ApiOperation({ summary: 'Asignar origen y destino de la ruta del vehículo' })
  asignarRuta(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarRutaDto) {
    return this.service.asignarRuta(id, dto);
  }

  @Post('telemetria/posiciones')
  @ApiOperation({ summary: 'Registrar GPS, llegada exacta, retraso y prioridad automática' })
  registrarPosicion(@Body() dto: RegistrarPosicionDto) {
    return this.service.registrarPosicion(dto);
  }

  @Get('vehiculos/:id/ultima-posicion')
  ultimaPosicion(@Param('id', ParseIntPipe) id: number) {
    return this.service.ultimaPosicion(id);
  }

  @Get('paradas/:codigo/llegadas')
  llegadasPorParada(@Param('codigo') codigo: string) {
    return this.service.llegadasPorParada(codigo);
  }

  @Get('stats')
  stats() {
    return this.service.stats();
  }
}
