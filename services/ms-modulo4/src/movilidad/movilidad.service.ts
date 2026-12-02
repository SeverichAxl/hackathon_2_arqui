import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EventosService } from '../eventos/eventos.service';
import { CreateUnidadDto } from './dto/create-unidad.dto';
import {
  CreateReservaDto,
  DesbloquearReservaDto,
  FinalizarReservaDto,
} from './dto/reserva.dto';
import { CreateReporteDanioDto } from './dto/create-danio.dto';

const BATERIA_MINIMA_RESERVA = 20;
const EXPIRACION_RESERVA_MS = 10 * 60 * 1000;

@Injectable()
export class MovilidadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
  ) {}

  private anonimizarUsuario(usuario: string, reservaId: number): string {
    const hashCorto = crypto
      .createHash('sha256')
      .update(`${usuario}:${reservaId}`)
      .digest('hex')
      .slice(0, 10)
      .toUpperCase();
    return `ANON-${hashCorto}`;
  }

  // ───────────────────────── Unidades ─────────────────────────

  listarUnidades(estado?: string, tipo?: string, zona?: string, activo?: boolean) {
    return this.prisma.unidad.findMany({
      where: {
        ...(estado ? { estado: estado.trim().toUpperCase() } : {}),
        ...(tipo ? { tipo: tipo.trim().toUpperCase() } : {}),
        ...(zona ? { zona: { contains: zona.trim(), mode: 'insensitive' } } : {}),
        ...(activo !== undefined ? { activo } : {}),
      },
      orderBy: { id: 'asc' },
    });
  }

  async obtenerUnidad(id: number) {
    const unidad = await this.prisma.unidad.findUnique({ where: { id } });
    if (!unidad) throw new NotFoundException(`La unidad ${id} no existe`);
    return unidad;
  }

  async crearUnidad(dto: CreateUnidadDto) {
    const codigo = dto.codigo.trim().toUpperCase();
    const existente = await this.prisma.unidad.findUnique({ where: { codigo } });
    if (existente) {
      throw new ConflictException(`El código de unidad ${codigo} ya existe`);
    }

    return this.prisma.unidad.create({
      data: {
        codigo,
        tipo: dto.tipo,
        proveedor: dto.proveedor.trim(),
        zona: dto.zona.trim(),
        bateriaPct: dto.bateriaPct ?? 100,
        lat: dto.lat,
        lng: dto.lng,
        estado: 'DISPONIBLE',
      },
    });
  }

  async bajaUnidad(id: number) {
    await this.obtenerUnidad(id);
    return this.prisma.unidad.update({
      where: { id },
      data: { activo: false },
    });
  }

  // ───────────────────────── Reservas, Desbloqueo y Devolución ─────────────────────────

  async crearReserva(dto: CreateReservaDto) {
    return this.prisma.$transaction(async (tx) => {
      const unidad = await tx.unidad.findUnique({ where: { id: dto.unidadId } });
      if (!unidad) throw new NotFoundException(`La unidad ${dto.unidadId} no existe`);
      if (!unidad.activo) {
        throw new BadRequestException(`La unidad ${unidad.codigo} está dada de baja`);
      }
      if (unidad.estado === 'DANADA') {
        throw new BadRequestException(`La unidad ${unidad.codigo} está reportada como DANADA y no puede reservarse`);
      }
      if (unidad.estado !== 'DISPONIBLE') {
        throw new BadRequestException(`La unidad ${unidad.codigo} no está disponible (estado actual: ${unidad.estado})`);
      }
      if (unidad.bateriaPct < BATERIA_MINIMA_RESERVA) {
        throw new BadRequestException(
          `La unidad ${unidad.codigo} tiene batería insuficiente (${unidad.bateriaPct}% < ${BATERIA_MINIMA_RESERVA}%)`,
        );
      }

      const creadaEn = new Date();
      const expiraEn = new Date(creadaEn.getTime() + EXPIRACION_RESERVA_MS);

      await tx.unidad.update({
        where: { id: unidad.id },
        data: { estado: 'RESERVADA' },
      });

      return tx.reserva.create({
        data: {
          unidadId: unidad.id,
          usuario: dto.usuario.trim(),
          estado: 'ACTIVA',
          creadaEn,
          expiraEn,
          ubicacionUsuarioPurgada: false,
        },
        include: { unidad: true },
      });
    });
  }

  listarReservas(estado?: string) {
    return this.prisma.reserva.findMany({
      where: estado ? { estado: estado.trim().toUpperCase() } : undefined,
      include: { unidad: true },
      orderBy: { id: 'desc' },
    });
  }

  async desbloquearReserva(id: number, dto: DesbloquearReservaDto) {
    const reserva = await this.prisma.reserva.findUnique({
      where: { id },
      include: { unidad: true },
    });
    if (!reserva) throw new NotFoundException(`La reserva ${id} no existe`);

    if (reserva.estado !== 'ACTIVA') {
      throw new BadRequestException(
        `La reserva ${id} no puede desbloquearse en estado ${reserva.estado}`,
      );
    }

    if (reserva.usuario.trim().toLowerCase() !== dto.usuario.trim().toLowerCase()) {
      throw new BadRequestException('Solo el titular de la reserva puede desbloquear la unidad');
    }

    const ahora = new Date();
    if (ahora > reserva.expiraEn) {
      await this.prisma.$transaction([
        this.prisma.reserva.update({
          where: { id },
          data: { estado: 'EXPIRADA' },
        }),
        this.prisma.unidad.update({
          where: { id: reserva.unidadId },
          data: { estado: 'DISPONIBLE' },
        }),
      ]);
      throw new BadRequestException(
        'La reserva expiró (superó los 10 minutos); la unidad fue liberada a DISPONIBLE',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.unidad.update({
        where: { id: reserva.unidadId },
        data: { estado: 'EN_USO' },
      });

      return tx.reserva.update({
        where: { id },
        data: {
          estado: 'EN_USO',
          metodoDesbloqueo: dto.metodo,
          desbloqueadaEn: ahora,
        },
        include: { unidad: true },
      });
    });
  }

  async finalizarReserva(id: number, dto: FinalizarReservaDto) {
    const reserva = await this.prisma.reserva.findUnique({
      where: { id },
      include: { unidad: true },
    });
    if (!reserva) throw new NotFoundException(`La reserva ${id} no existe`);

    if (reserva.estado !== 'EN_USO') {
      throw new BadRequestException(
        `Solo se pueden finalizar reservas EN_USO (estado actual: ${reserva.estado})`,
      );
    }

    const ahora = new Date();
    const usuarioAnonimizado = this.anonimizarUsuario(reserva.usuario, reserva.id);

    const reservaFinalizada = await this.prisma.$transaction(async (tx) => {
      // Actualiza solo el punto final de estacionamiento de la unidad; no se persiste trayectoria del usuario
      await tx.unidad.update({
        where: { id: reserva.unidadId },
        data: {
          estado: 'DISPONIBLE',
          ...(dto.zonaFin ? { zona: dto.zonaFin.trim() } : {}),
          ...(dto.lat !== undefined ? { lat: dto.lat } : {}),
          ...(dto.lng !== undefined ? { lng: dto.lng } : {}),
        },
      });

      return tx.reserva.update({
        where: { id },
        data: {
          estado: 'FINALIZADA',
          finalizadaEn: ahora,
          distanciaM: dto.distanciaM ?? 0,
          usuario: usuarioAnonimizado,
          ubicacionUsuarioPurgada: true,
        },
        include: { unidad: true },
      });
    });

    await this.eventos
      .publicar('micromovilidad.uso.finalizado', {
        eventoOrigenId: crypto.randomUUID(),
        reservaId: reservaFinalizada.id,
        unidadId: reservaFinalizada.unidadId,
        unidadCodigo: reservaFinalizada.unidad.codigo,
        distanciaM: reservaFinalizada.distanciaM ?? 0,
        ubicacionUsuarioPurgada: true,
        ts: ahora.toISOString(),
      })
      .catch(() => undefined);

    return reservaFinalizada;
  }

  // ───────────────────────── Reportes de Daño ─────────────────────────

  async reportarDanio(unidadId: number, dto: CreateReporteDanioDto) {
    const resultado = await this.prisma.$transaction(async (tx) => {
      const unidad = await tx.unidad.findUnique({ where: { id: unidadId } });
      if (!unidad) throw new NotFoundException(`La unidad ${unidadId} no existe`);
      if (!unidad.activo) {
        throw new BadRequestException(`La unidad ${unidad.codigo} está dada de baja`);
      }

      const reporte = await tx.reporteDanio.create({
        data: {
          unidadId,
          reportadoPor: dto.reportadoPor.trim(),
          descripcion: dto.descripcion.trim(),
          severidad: dto.severidad,
          estado: 'ABIERTO',
        },
      });

      const unidadActualizada = await tx.unidad.update({
        where: { id: unidadId },
        data: { estado: 'DANADA' },
      });

      return { reporte, unidad: unidadActualizada };
    });

    await this.eventos
      .publicar('unidad.danada', {
        eventoOrigenId: crypto.randomUUID(),
        unidadId: resultado.unidad.id,
        unidadCodigo: resultado.unidad.codigo,
        severidad: resultado.reporte.severidad,
        descripcion: resultado.reporte.descripcion,
        ts: resultado.reporte.ts.toISOString(),
      })
      .catch(() => undefined);

    return resultado;
  }

  listarDanios() {
    return this.prisma.reporteDanio.findMany({
      include: { unidad: true },
      orderBy: { ts: 'desc' },
    });
  }

  // ───────────────────────── Estadísticas para Panel Analítica ─────────────────────────

  async obtenerStats() {
    const [
      totalUnidades,
      disponibles,
      enUso,
      danadas,
      reservasActivas,
      usosFinalizados,
      distanciaAgg,
    ] = await Promise.all([
      this.prisma.unidad.count({ where: { activo: true } }),
      this.prisma.unidad.count({ where: { activo: true, estado: 'DISPONIBLE' } }),
      this.prisma.unidad.count({ where: { activo: true, estado: 'EN_USO' } }),
      this.prisma.unidad.count({ where: { activo: true, estado: 'DANADA' } }),
      this.prisma.reserva.count({ where: { estado: 'ACTIVA' } }),
      this.prisma.reserva.count({ where: { estado: 'FINALIZADA' } }),
      this.prisma.reserva.aggregate({
        where: { estado: 'FINALIZADA' },
        _sum: { distanciaM: true },
      }),
    ]);

    const distanciaTotalKm =
      Math.round((((distanciaAgg._sum.distanciaM ?? 0) / 1000) + Number.EPSILON) * 100) / 100;

    return {
      totalUnidades,
      disponibles,
      enUso,
      danadas,
      reservasActivas,
      usosFinalizados,
      distanciaTotalKm,
    };
  }
}
