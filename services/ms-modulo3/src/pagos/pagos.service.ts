import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EventosService } from '../eventos/eventos.service';
import { LegadoClient } from '../integracion/legado.client';
import { CreateMedioPagoDto } from './dto/create-medio-pago.dto';
import { RecargarMedioPagoDto } from './dto/recargar-medio-pago.dto';
import { CobrarViajeDto } from './dto/cobrar-viaje.dto';
import { CambiarTarifaDto, PatchTarifaDto } from './dto/cambiar-tarifa.dto';

export interface CargoTramo {
  orden: number;
  modo: string;
  tarifaVersion: number;
  brutoBs: number;
  descuentoPct: number;
  descuentoBs: number;
  netoBs: number;
}

@Injectable()
export class PagosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
    private readonly legado: LegadoClient,
  ) {}

  private round2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private factorPagoPorPosicion(indice: number): { factorPago: number; descuentoPct: number } {
    if (indice === 0) return { factorPago: 1, descuentoPct: 0 };
    if (indice === 1) return { factorPago: 0.5, descuentoPct: 50 };
    return { factorPago: 0.25, descuentoPct: 75 };
  }

  // ───────────────────────── Medios de Pago ─────────────────────────

  listarMediosPago(tipo?: string, q?: string, activo?: boolean) {
    return this.prisma.medioPago.findMany({
      where: {
        ...(tipo ? { tipo: tipo.trim().toUpperCase() } : {}),
        ...(activo !== undefined ? { activo } : {}),
        ...(q
          ? {
              OR: [
                { codigo: { contains: q, mode: 'insensitive' } },
                { titular: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { id: 'desc' },
    });
  }

  async obtenerMedioPago(id: number) {
    const medio = await this.prisma.medioPago.findUnique({ where: { id } });
    if (!medio) throw new NotFoundException(`El medio de pago ${id} no existe`);
    return medio;
  }

  async crearMedioPago(dto: CreateMedioPagoDto) {
    const codigo = dto.codigo.trim().toUpperCase();
    const existente = await this.prisma.medioPago.findUnique({ where: { codigo } });
    if (existente) {
      throw new ConflictException(`El código de medio de pago ${codigo} ya está registrado`);
    }

    return this.prisma.medioPago.create({
      data: {
        codigo,
        titular: dto.titular.trim(),
        tipo: dto.tipo,
        saldoBs: this.round2(dto.saldoInicialBs ?? 0),
        entidadFinanciera: dto.entidadFinanciera?.trim() || 'Banco Unión',
      },
    });
  }

  async bajaMedioPago(id: number) {
    await this.obtenerMedioPago(id);
    return this.prisma.medioPago.update({
      where: { id },
      data: { activo: false },
    });
  }

  async recargarMedioPago(id: number, dto: RecargarMedioPagoDto) {
    return this.prisma.$transaction(async (tx) => {
      const medio = await tx.medioPago.findUnique({ where: { id } });
      if (!medio) throw new NotFoundException(`El medio de pago ${id} no existe`);
      if (!medio.activo) {
        throw new BadRequestException('No se puede recargar un medio de pago dado de baja');
      }

      const monto = this.round2(dto.montoBs);
      const entidad = dto.entidadFinanciera?.trim() || medio.entidadFinanciera;

      const medioPago = await tx.medioPago.update({
        where: { id },
        data: { saldoBs: { increment: monto } },
      });

      const recarga = await tx.recarga.create({
        data: {
          medioPagoId: id,
          montoBs: monto,
          entidadFinanciera: entidad,
        },
      });

      return { medioPago, recarga };
    });
  }

  // ───────────────────────── Viajes y Cobro Multimodal ─────────────────────────

  async cobrarViaje(dto: CobrarViajeDto) {
    const viaje = await this.prisma.$transaction(async (tx) => {
      const medio = await tx.medioPago.findUnique({ where: { id: dto.medioPagoId } });
      if (!medio) throw new NotFoundException(`El medio de pago ${dto.medioPagoId} no existe`);
      if (!medio.activo) {
        throw new BadRequestException('El medio de pago está inactivo y no permite cobros');
      }

      const tarifasActivas = await tx.tarifa.findMany({ where: { activo: true } });
      const mapaTarifas = new Map(tarifasActivas.map((t) => [t.modo.toUpperCase(), t]));

      let montoBrutoBs = 0;
      let descuentoBs = 0;
      let montoCobradoBs = 0;
      const detalleTramos: CargoTramo[] = [];

      for (let i = 0; i < dto.modos.length; i++) {
        const modo = dto.modos[i];
        const { factorPago, descuentoPct } = this.factorPagoPorPosicion(i);

        if (modo === 'CAMINATA') {
          detalleTramos.push({
            orden: i + 1,
            modo,
            tarifaVersion: 0,
            brutoBs: 0,
            descuentoPct: 0,
            descuentoBs: 0,
            netoBs: 0,
          });
          continue;
        }

        const tarifa = mapaTarifas.get(modo);
        if (!tarifa) {
          throw new BadRequestException(`No existe una tarifa vigente configurada para el modo ${modo}`);
        }

        const bruto = this.round2(Number(tarifa.montoBaseBs));
        const neto = this.round2(bruto * factorPago);
        const desc = this.round2(bruto - neto);

        montoBrutoBs = this.round2(montoBrutoBs + bruto);
        descuentoBs = this.round2(descuentoBs + desc);
        montoCobradoBs = this.round2(montoCobradoBs + neto);

        detalleTramos.push({
          orden: i + 1,
          modo,
          tarifaVersion: tarifa.version,
          brutoBs: bruto,
          descuentoPct,
          descuentoBs: desc,
          netoBs: neto,
        });
      }

      const saldoActual = this.round2(Number(medio.saldoBs));
      if (saldoActual < montoCobradoBs) {
        throw new BadRequestException('Saldo insuficiente para cubrir el viaje multimodal');
      }

      await tx.medioPago.update({
        where: { id: medio.id },
        data: { saldoBs: this.round2(saldoActual - montoCobradoBs) },
      });

      const referenciaBancaria = `LIQ-${Date.now().toString().slice(-6)}-${crypto
        .randomUUID()
        .slice(0, 6)
        .toUpperCase()}`;

      return tx.viaje.create({
        data: {
          medioPagoId: medio.id,
          modos: dto.modos,
          montoBrutoBs,
          descuentoBs,
          montoCobradoBs,
          detalleTramos: detalleTramos as any,
          referenciaBancaria,
          estado: 'CONFIRMADA',
        },
        include: { medioPago: true },
      });
    });

    // Liquidación mock con entidad financiera + evento Kafka/Plan B HTTP fuera de la transacción ACID
    await Promise.allSettled([
      this.legado.emitirMensajeLegado({
        referenciaBancaria: viaje.referenciaBancaria,
        entidadFinanciera: viaje.medioPago.entidadFinanciera,
        tipo: viaje.medioPago.tipo,
        montoBs: Number(viaje.montoCobradoBs),
      }),
      this.eventos.publicar('pago.realizado', {
        eventoOrigenId: crypto.randomUUID(),
        viajeId: viaje.id,
        medioPagoId: viaje.medioPagoId,
        tipoMedioPago: viaje.medioPago.tipo,
        modos: viaje.modos,
        montoBrutoBs: Number(viaje.montoBrutoBs),
        descuentoBs: Number(viaje.descuentoBs),
        montoCobradoBs: Number(viaje.montoCobradoBs),
        referenciaBancaria: viaje.referenciaBancaria,
        ts: viaje.ts.toISOString(),
      }),
    ]);

    return viaje;
  }

  listarViajes(medioPagoId?: number) {
    return this.prisma.viaje.findMany({
      where: medioPagoId !== undefined ? { medioPagoId } : undefined,
      include: { medioPago: true },
      orderBy: { ts: 'desc' },
    });
  }

  // ───────────────────────── Tarifas Versionadas e Inmutables ─────────────────────────

  listarTarifas(soloVigentes = true) {
    return this.prisma.tarifa.findMany({
      where: soloVigentes ? { activo: true } : undefined,
      orderBy: [{ modo: 'asc' }, { version: 'desc' }],
    });
  }

  async cambiarTarifa(dto: CambiarTarifaDto) {
    const ahora = new Date();
    const eventoAuditoriaId = crypto.randomUUID();
    const nuevoMonto = this.round2(dto.nuevoMontoBs);
    const creadoPor = dto.creadoPor?.trim() || 'admin.tarifas';

    const { anterior, nueva } = await this.prisma.$transaction(async (tx) => {
      const vigente = await tx.tarifa.findFirst({
        where: { modo: dto.modo, activo: true },
        orderBy: { version: 'desc' },
      });

      if (vigente) {
        await tx.tarifa.update({
          where: { id: vigente.id },
          data: { activo: false, vigenteHasta: ahora },
        });
      }

      const ultima =
        vigente ??
        (await tx.tarifa.findFirst({
          where: { modo: dto.modo },
          orderBy: { version: 'desc' },
        }));

      const version = (ultima?.version ?? 0) + 1;

      const creada = await tx.tarifa.create({
        data: {
          modo: dto.modo,
          montoBaseBs: nuevoMonto,
          version,
          vigenteDesde: ahora,
          vigenteHasta: null,
          motivo: dto.motivo.trim(),
          creadoPor,
          eventoAuditoriaId,
          activo: true,
        },
      });

      return { anterior: vigente, nueva: creada };
    });

    await this.eventos.publicar('tarifa.cambiada', {
      eventoOrigenId: nueva.eventoAuditoriaId,
      cadena: 'TARIFA',
      tipo: 'CAMBIO_TARIFA',
      etapa: 'TARIFA_CREADA',
      servicioOrigen: 'ms-pagos',
      entidad: 'Tarifa',
      entidadId: `${nueva.modo}-v${nueva.version}`,
      actorTipo: 'USUARIO',
      actorId: nueva.creadoPor,
      modo: nueva.modo,
      payloadAntes: anterior
        ? {
            id: anterior.id,
            modo: anterior.modo,
            montoBaseBs: Number(anterior.montoBaseBs),
            version: anterior.version,
            vigenteDesde: anterior.vigenteDesde,
          }
        : null,
      payloadDespues: {
        id: nueva.id,
        modo: nueva.modo,
        montoBaseBs: Number(nueva.montoBaseBs),
        version: nueva.version,
        motivo: nueva.motivo,
        creadoPor: nueva.creadoPor,
        eventoAuditoriaId: nueva.eventoAuditoriaId,
        vigenteDesde: nueva.vigenteDesde,
      },
    });

    return nueva;
  }

  async cambiarTarifaPorId(id: number, dto: PatchTarifaDto) {
    const tarifa = await this.prisma.tarifa.findUnique({ where: { id } });
    if (!tarifa) throw new NotFoundException(`La tarifa ${id} no existe`);

    return this.cambiarTarifa({
      modo: dto.modo ?? tarifa.modo,
      nuevoMontoBs: dto.nuevoMontoBs,
      motivo: dto.motivo?.trim() || `Actualización desde tarifa #${id}`,
      creadoPor: dto.creadoPor,
    });
  }

  // ───────────────────────── Estadísticas para Panel Analítica ─────────────────────────

  async obtenerStats() {
    const [viajesConfirmados, totales] = await Promise.all([
      this.prisma.viaje.findMany({
        where: { estado: 'CONFIRMADA' },
        include: { medioPago: { select: { tipo: true } } },
      }),
      this.prisma.viaje.aggregate({
        where: { estado: 'CONFIRMADA' },
        _count: { _all: true },
        _sum: { montoCobradoBs: true, descuentoBs: true },
      }),
    ]);

    const mapaMetodo = new Map<string, { tipo: string; cantidad: number; recaudacionBs: number }>();
    const mapaModo = new Map<string, { modo: string; cantidad: number }>();

    for (const v of viajesConfirmados) {
      const tipo = v.medioPago.tipo;
      const actualMetodo = mapaMetodo.get(tipo) ?? { tipo, cantidad: 0, recaudacionBs: 0 };
      actualMetodo.cantidad += 1;
      actualMetodo.recaudacionBs = this.round2(actualMetodo.recaudacionBs + Number(v.montoCobradoBs));
      mapaMetodo.set(tipo, actualMetodo);

      for (const modo of v.modos) {
        const actualModo = mapaModo.get(modo) ?? { modo, cantidad: 0 };
        actualModo.cantidad += 1;
        mapaModo.set(modo, actualModo);
      }
    }

    return {
      totalViajesPagados: totales._count._all,
      recaudacionTotalBs: this.round2(Number(totales._sum.montoCobradoBs ?? 0)),
      ahorroCiudadanosBs: this.round2(Number(totales._sum.descuentoBs ?? 0)),
      porMetodoPago: Array.from(mapaMetodo.values()),
      porModo: Array.from(mapaModo.values()),
    };
  }
}
