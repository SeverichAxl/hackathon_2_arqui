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
import { CambiarTarifaDto, PatchTarifaDto } from './dto/cambiar-tarifa.dto';

@ApiTags('tarifas')
@Controller('tarifas')
export class TarifasController {
  constructor(private readonly pagos: PagosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar tarifas (por defecto solo vigentes)' })
  @ApiQuery({ name: 'soloVigentes', required: false, type: Boolean })
  listar(@Query('soloVigentes') soloVigentes?: string) {
    const vigentes = soloVigentes === undefined ? true : soloVigentes === 'true';
    return this.pagos.listarTarifas(vigentes);
  }

  @Post('cambiar')
  @ApiOperation({ summary: 'Crear nueva versión inmutable de tarifa y emitir evento auditable' })
  cambiar(@Body() dto: CambiarTarifaDto) {
    return this.pagos.cambiarTarifa(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Alias de cambio de tarifa versionado a partir de una tarifa existente' })
  actualizarPorId(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PatchTarifaDto,
  ) {
    return this.pagos.cambiarTarifaPorId(id, dto);
  }
}
