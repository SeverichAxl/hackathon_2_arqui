import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuditoriaService } from './auditoria.service';
import { CreateAuditoriaDto } from './dto/create-auditoria.dto';

@ApiTags('auditoria')
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly service: AuditoriaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar registros de auditoría regulatoria (inmutables)' })
  @ApiQuery({ name: 'entidad', required: false })
  @ApiQuery({ name: 'accion', required: false })
  findAll(@Query('entidad') entidad?: string, @Query('accion') accion?: string) {
    return this.service.findAll(entidad, accion);
  }

  @Get('reporte/resumen')
  @ApiOperation({ summary: 'Resumen ejecutivo de auditoría para entes reguladores estatales' })
  resumenRegulatorio() {
    return this.service.resumenRegulatorio();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un evento de auditoría con hash de integridad' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un evento auditable inmutable con sello criptográfico' })
  registrar(@Body() dto: CreateAuditoriaDto) {
    return this.service.registrar(dto);
  }
}
