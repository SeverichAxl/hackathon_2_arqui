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
import { PagosService } from './pagos.service';
import { CreateMedioPagoDto } from './dto/create-medio-pago.dto';
import { RecargarMedioPagoDto } from './dto/recargar-medio-pago.dto';

@ApiTags('medios-pago')
@Controller('medios-pago')
export class MediosPagoController {
  constructor(private readonly pagos: PagosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar medios de pago (NFC, APP, QR)' })
  @ApiQuery({ name: 'tipo', required: false, description: 'NFC | APP | QR' })
  @ApiQuery({ name: 'q', required: false, description: 'Buscar por código o titular' })
  @ApiQuery({ name: 'activo', required: false, type: Boolean })
  listar(
    @Query('tipo') tipo?: string,
    @Query('q') q?: string,
    @Query('activo') activo?: string,
  ) {
    const activoBool = activo === undefined ? undefined : activo === 'true';
    return this.pagos.listarMediosPago(tipo, q, activoBool);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un medio de pago por ID' })
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.pagos.obtenerMedioPago(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un nuevo medio de pago unificado' })
  crear(@Body() dto: CreateMedioPagoDto) {
    return this.pagos.crearMedioPago(dto);
  }

  @Patch(':id/baja')
  @ApiOperation({ summary: 'Dar de baja lógica un medio de pago' })
  baja(@Param('id', ParseIntPipe) id: number) {
    return this.pagos.bajaMedioPago(id);
  }

  @Post(':id/recargas')
  @ApiOperation({ summary: 'Recargar saldo en Bs de un medio de pago' })
  recargar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecargarMedioPagoDto,
  ) {
    return this.pagos.recargarMedioPago(id, dto);
  }
}
