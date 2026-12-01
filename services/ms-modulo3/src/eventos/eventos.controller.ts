import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { EventosService } from './eventos.service';

export class RecibirEventoDto {
  @IsString()
  @IsNotEmpty()
  topico: string;

  @IsObject()
  @IsOptional()
  payload?: Record<string, unknown>;
}

@ApiTags('eventos')
@Controller('eventos')
export class EventosController {
  constructor(private readonly eventos: EventosService) {}

  @Post()
  @ApiOperation({ summary: 'Receptor de eventos (Plan B HTTP compatible con formato Kafka)' })
  recibir(@Body() dto: RecibirEventoDto) {
    return this.eventos.procesarEntrante(dto.topico, dto.payload ?? {}, 'HTTP_PLAN_B');
  }

  @Get()
  @ApiOperation({ summary: 'Estado del bus Kafka/Redpanda y últimos eventos procesados' })
  listar() {
    return this.eventos.listarRecientes();
  }
}
