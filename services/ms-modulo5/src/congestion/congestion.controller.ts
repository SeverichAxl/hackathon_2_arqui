import { Body, Controller, Get, Param, ParseBoolPipe, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { CongestionService } from './congestion.service';
import { AckDto, CorredorDto, PrediccionDto, ReenrutamientoDto } from './dto';

@ApiTags('Congestión') @Controller()
export class CongestionController {
  constructor(private service: CongestionService) {}
  @Get('corredores') corredores() { return this.service.corredores(); }
  @Post('corredores') crearCorredor(@Body() dto: CorredorDto) { return this.service.crearCorredor(dto); }
  @Post('predicciones/calcular') predecir(@Body() dto: PrediccionDto) { return this.service.predecir(dto); }
  @Get('predicciones') @ApiQuery({ name: 'corredorId', required: false, type: Number }) predicciones(@Query('corredorId', new ParseIntPipe({ optional: true })) id?: number) { return this.service.predicciones(id); }
  @Post('reenrutamientos') crear(@Body() dto: ReenrutamientoDto) { return this.service.crearReenrutamiento(dto); }
  @Get('reenrutamientos') listar() { return this.service.reenrutamientos(); }
  @Patch('reenrutamientos/:id/ack') ack(@Param('id', ParseIntPipe) id: number, @Body() dto: AckDto) { return this.service.ack(id, dto.conductor); }
  @Get('notificaciones')
  @ApiQuery({ name: 'destinoTipo', required: false }) @ApiQuery({ name: 'destinatario', required: false }) @ApiQuery({ name: 'leida', required: false, type: Boolean })
  notificaciones(@Query('destinoTipo') tipo?: string, @Query('destinatario') destinatario?: string, @Query('leida', new ParseBoolPipe({ optional: true })) leida?: boolean) { return this.service.notificaciones(tipo, destinatario, leida); }
  @Patch('notificaciones/:id/leer') leer(@Param('id', ParseIntPipe) id: number) { return this.service.leer(id); }
  @Get('stats') stats() { return this.service.stats(); }
}
