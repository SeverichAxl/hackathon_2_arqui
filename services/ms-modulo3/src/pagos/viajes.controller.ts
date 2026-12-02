import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PagosService } from './pagos.service';
import { CobrarViajeDto } from './dto/cobrar-viaje.dto';

@ApiTags('viajes')
@Controller('viajes')
export class ViajesController {
  constructor(private readonly pagos: PagosService) {}

  @Post('cobrar')
  @ApiOperation({ summary: 'Cobrar viaje multimodal con descuento automático en transacción ACID' })
  cobrar(@Body() dto: CobrarViajeDto) {
    return this.pagos.cobrarViaje(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar historial de viajes cobrados' })
  @ApiQuery({ name: 'medioPagoId', required: false, type: Number })
  listar(@Query('medioPagoId') medioPagoId?: string) {
    const id = medioPagoId !== undefined && medioPagoId !== '' ? Number(medioPagoId) : undefined;
    return this.pagos.listarViajes(Number.isFinite(id) ? id : undefined);
  }
}
