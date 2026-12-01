import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreateEventoAuditoriaDto, SellarCheckpointDto } from './dto/create-evento-auditoria.dto';
import { EventosAuditoriaService } from './eventos-auditoria.service';

@ApiTags('auditoria-regulatoria')
@Controller()
export class EventosAuditoriaController {
  constructor(private readonly service: EventosAuditoriaService) {}

  @Get('eventos')
  @ApiOperation({ summary: 'Listar eventos auditables inmutables (re-enrutamientos y tarifas)' })
  @ApiQuery({ name: 'cadena', required: false, enum: ['REENRUTAMIENTO', 'TARIFA'] })
  @ApiQuery({ name: 'tipo', required: false })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  findAll(
    @Query('cadena') cadena?: string,
    @Query('tipo') tipo?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.service.findAll(cadena, tipo, desde, hasta);
  }

  @Get('eventos/verificar')
  @ApiOperation({ summary: 'Recalcula y verifica la integridad de la cadena de hashes SHA-256' })
  @ApiQuery({ name: 'cadena', required: false })
  verificar(@Query('cadena') cadena?: string) {
    return this.service.verificarIntegridad(cadena);
  }

  @Get('eventos/:id')
  @ApiOperation({ summary: 'Obtener detalle de un eslabón de auditoría por ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post('eventos')
  @ApiOperation({ summary: 'Ingestar evento inmutable (Append-Only + SHA-256 encadenado + Plan B HTTP)' })
  ingestar(@Body() dto: CreateEventoAuditoriaDto) {
    return this.service.ingestar(dto);
  }

  @Get('reportes/trimestral')
  @ApiOperation({ summary: 'Reporte regulatorio trimestral para el Ente Regulador Nacional' })
  @ApiQuery({ name: 'anio', required: false, example: 2026 })
  @ApiQuery({ name: 'trimestre', required: false, example: 4 })
  reporteTrimestral(@Query('anio') anio?: string, @Query('trimestre') trimestre?: string) {
    return this.service.reporteTrimestral(anio ? Number(anio) : 2026, trimestre ? Number(trimestre) : 4);
  }

  @Post('checkpoints/sellar')
  @ApiOperation({ summary: 'Generar sello trimestral (Checkpoint raíz SHA-256) sin alterar eventos' })
  sellar(@Body() dto: SellarCheckpointDto) {
    return this.service.sellarCheckpoint(dto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'KPIs de auditoría para el Panel de Analítica' })
  stats() {
    return this.service.stats();
  }
}
