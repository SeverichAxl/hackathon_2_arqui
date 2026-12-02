import { Body, Controller, Get, Param, ParseBoolPipe, ParseEnumPipe, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ModoTransporte, TipoNodo } from '@prisma/client';
import { ActualizarNodoDto, AlternativaDto, CrearAristaDto, CrearNodoDto, IniciarViajeDto, PlanificarDto } from './rutas.dto';
import { RutasService } from './rutas.service';

@ApiTags('Paradas y estaciones')
@Controller('nodos')
export class NodosController {
  constructor(private readonly rutas: RutasService) {}
  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'tipo', enum: TipoNodo, required: false })
  @ApiQuery({ name: 'activo', required: false, type: Boolean })
  listar(@Query('q') q?: string, @Query('tipo', new ParseEnumPipe(TipoNodo, { optional: true })) tipo?: TipoNodo, @Query('activo', new ParseBoolPipe({ optional: true })) activo?: boolean) { return this.rutas.nodos(q, tipo, activo); }
  @Get(':id') obtener(@Param('id', ParseIntPipe) id: number) { return this.rutas.nodo(id); }
  @Post() crear(@Body() dto: CrearNodoDto) { return this.rutas.crearNodo(dto); }
  @Patch(':id') actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarNodoDto) { return this.rutas.actualizarNodo(id, dto); }
  @Patch(':id/baja') baja(@Param('id', ParseIntPipe) id: number) { return this.rutas.actualizarNodo(id, { activo: false }); }
}

@ApiTags('Tramos multimodales')
@Controller('aristas')
export class AristasController {
  constructor(private readonly rutas: RutasService) {}
  @Get()
  @ApiQuery({ name: 'modo', enum: ModoTransporte, required: false })
  @ApiQuery({ name: 'activo', required: false, type: Boolean })
  listar(@Query('modo', new ParseEnumPipe(ModoTransporte, { optional: true })) modo?: ModoTransporte, @Query('activo', new ParseBoolPipe({ optional: true })) activo?: boolean) { return this.rutas.aristas(modo, activo); }
  @Post() crear(@Body() dto: CrearAristaDto) { return this.rutas.crearArista(dto); }
  @Patch(':id/baja') baja(@Param('id', ParseIntPipe) id: number) { return this.rutas.bajaArista(id); }
}

@ApiTags('Planificación y viajes')
@Controller('rutas')
export class RutasController {
  constructor(private readonly rutas: RutasService) {}
  @Post('planificar') @ApiOperation({ summary: 'Hasta tres opciones únicas por tiempo, costo y CO₂' })
  planificar(@Body() dto: PlanificarDto) { return this.rutas.planificar(dto); }
  @Get('alternativa') alternativa(@Query() dto: AlternativaDto) { return this.rutas.alternativa(dto.origenId, dto.destinoId, dto.evitarCorredor, dto.modo); }
  @Get('historial') historial() { return this.rutas.historial(); }
  @Post(':id/iniciar') iniciar(@Param('id', ParseIntPipe) id: number, @Body() dto: IniciarViajeDto) { return this.rutas.iniciar(id, dto.ciudadanoRef); }
  @Patch(':id/finalizar') finalizar(@Param('id', ParseIntPipe) id: number) { return this.rutas.finalizar(id); }
}

@ApiTags('Analítica')
@Controller('stats')
export class StatsController {
  constructor(private readonly rutas: RutasService) {}
  @Get() obtener() { return this.rutas.stats(); }
}
