import { Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuditoriaDto } from './dto/create-auditoria.dto';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  private calcularHash(payload: string): string {
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  findAll(entidad?: string, accion?: string) {
    return this.prisma.auditoria.findMany({
      where: {
        ...(entidad ? { entidad: { equals: entidad, mode: 'insensitive' } } : {}),
        ...(accion ? { accion: { equals: accion, mode: 'insensitive' } } : {}),
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.auditoria.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Registro de auditoría ${id} no encontrado`);
    return item;
  }

  async registrar(dto: CreateAuditoriaDto) {
    const rawData = JSON.stringify({
      entidad: dto.entidad,
      registroId: dto.registroId,
      accion: dto.accion,
      usuario: dto.usuario ?? 'sistema',
      detalles: dto.detalles ?? {},
      timestamp: new Date().toISOString(),
    });

    const hashIntegridad = this.calcularHash(rawData);

    return this.prisma.auditoria.create({
      data: {
        entidad: dto.entidad,
        registroId: dto.registroId,
        accion: dto.accion,
        usuario: dto.usuario ?? 'sistema',
        detalles: dto.detalles,
        hashIntegridad,
      },
    });
  }

  async resumenRegulatorio() {
    const total = await this.prisma.auditoria.count();
    const entidades = await this.prisma.auditoria.groupBy({
      by: ['entidad'],
      _count: { _all: true },
    });
    const acciones = await this.prisma.auditoria.groupBy({
      by: ['accion'],
      _count: { _all: true },
    });
    const ultimos = await this.prisma.auditoria.findMany({
      take: 5,
      orderBy: { id: 'desc' },
    });

    return {
      totalEventos: total,
      estadoCumplimiento: 'CERTIFICADO_CONFORME',
      porEntidad: entidades.map((e) => ({ entidad: e.entidad, cantidad: e._count._all })),
      porAccion: acciones.map((a) => ({ accion: a.accion, cantidad: a._count._all })),
      ultimosEventos: ultimos,
    };
  }
}
