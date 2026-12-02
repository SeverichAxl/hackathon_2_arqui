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
import {
  CreateReservaDto,
  DesbloquearReservaDto,
  FinalizarReservaDto,
} from './dto/reserva.dto';

@ApiTags('reservas')
@Controller('reservas')
export class ReservasController {
  constructor(private readonly movilidad: MovilidadService) {}

  @Post()
  @ApiOperation({ summary: 'Reservar unidad disponible con batería >= 20% (expira en 10 min)' })
  crear(@Body() dto: CreateReservaDto) {
    return this.movilidad.crearReserva(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar reservas por estado' })
  @ApiQuery({ name: 'estado', required: false, description: 'ACTIVA | EN_USO | FINALIZADA | EXPIRADA | CANCELADA' })
  listar(@Query('estado') estado?: string) {
    return this.movilidad.listarReservas(estado);
  }

  @Patch(':id/desbloquear')
  @ApiOperation({ summary: 'Desbloquear unidad reservada (QR / APP) validando titularidad y expiración' })
  desbloquear(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DesbloquearReservaDto,
  ) {
    return this.movilidad.desbloquearReserva(id, dto);
  }

  @Patch(':id/finalizar')
  @ApiOperation({ summary: 'Finalizar uso, liberar unidad y anonimizar usuario (privacidad diferencial)' })
  finalizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FinalizarReservaDto,
  ) {
    return this.movilidad.finalizarReserva(id, dto);
  }
}
