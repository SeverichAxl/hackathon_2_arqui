import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { SolicitarPrioridadDto } from './solicitar-prioridad.dto';
import { SemaforosService } from './semaforos.service';

@ApiTags('semaforos-ntcip')
@Controller('semaforos')
export class SemaforosController {
  constructor(private readonly service: SemaforosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar semáforos NTCIP con estado y fase actual' })
  listar() {
    return this.service.listar();
  }

  @Post('prioridad')
  @ApiOperation({
    summary: 'Solicitar prioridad semafórica (EMERGENCIA > BUS_RETRASADO, trama NTCIP <= 256 bytes, ACK bidireccional)',
  })
  prioridad(@Body() dto: SolicitarPrioridadDto) {
    return this.service.solicitarPrioridad(dto);
  }

  @Get('comandos')
  @ApiOperation({ summary: 'Historial de comandos NTCIP enviados (con ACK, reemplazos y rechazos)' })
  @ApiQuery({ name: 'semaforoId', required: false, type: Number })
  comandos(@Query('semaforoId') semaforoId?: string) {
    return this.service.listarComandos(semaforoId ? Number(semaforoId) : undefined);
  }
}
