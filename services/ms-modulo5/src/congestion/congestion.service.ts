import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EventosService } from '../eventos/eventos.service';
import { CorredorDto, PrediccionDto, ReenrutamientoDto } from './dto';

@Injectable()
export class CongestionService {
  constructor(private prisma: PrismaService, private eventos: EventosService) {
    eventos.suscribir('bus.retraso', async payload => { await this.retraso(payload); });
  }
  corredores() { return this.prisma.corredor.findMany({ orderBy: { id: 'asc' } }); }
  async crearCorredor(dto: CorredorDto) {
    try { return await this.prisma.corredor.create({ data: dto }); }
    catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('El código ya existe'); throw e; }
  }
  async corredor(id: number) {
    const corredor = await this.prisma.corredor.findUnique({ where: { id } });
    if (!corredor || !corredor.activo) throw new NotFoundException('Corredor inexistente o inactivo');
    return corredor;
  }
  async predecir(dto: PrediccionDto) {
    const corredor = await this.corredor(dto.corredorId);
    const flujo = dto.flujoActualVehHora ?? corredor.flujoActualVehHora;
    const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/La_Paz', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
    const pico = dto.esHoraPico ?? ((hora >= 7 && hora < 9) || (hora >= 17 && hora < 19));
    const indice = Math.min(1, flujo / corredor.capacidadVehHora + (pico ? 0.2 : 0));
    const nivel = indice >= 0.85 ? 'CRITICO' : indice >= 0.7 ? 'ALTO' : indice >= 0.4 ? 'MEDIO' : 'BAJO';
    const ahora = new Date();
    const prediccion = await this.prisma.prediccion.create({ data: { corredorId: corredor.id, indiceCongestion: indice, nivel, modeloFuente: 'HEURISTICA_DEMO_SIN_S3', validaPara: new Date(ahora.getTime() + 1800000) } });
    if (dto.flujoActualVehHora !== undefined) await this.prisma.corredor.update({ where: { id: corredor.id }, data: { flujoActualVehHora: flujo } });
    if (indice < 0.7) return { prediccion, reenrutamientosDisparados: 0, notificacionesEnviadas: 0 };
    try {
      const base = process.env.MS_MODULO2_URL ?? 'http://localhost:3002';
      const respuesta = await fetch(`${base}/vehiculos?activo=true&tipo=BUS&corredor=${encodeURIComponent(corredor.nombre)}`, { signal: AbortSignal.timeout(2000) });
      if (!respuesta.ok) throw new Error(`Transporte respondió ${respuesta.status}`);
      const vehiculos = await respuesta.json() as Array<{ codigo: string; lineaCodigo: string | null; conductor: string; rutaActual: string | null }>;
      const resultados = await Promise.allSettled(vehiculos.filter(v => v.lineaCodigo && v.conductor).map(v => {
        const ruta = this.interpretarRuta(v.rutaActual);
        return this.crearReenrutamiento({ corredorId: corredor.id, vehiculoCodigo: v.codigo, lineaCodigo: v.lineaCodigo!, conductor: v.conductor, motivo: 'CONGESTION_PREDICHA', ...ruta }, ahora, prediccion.id);
      }));
      const emitidas = resultados.filter(r => r.status === 'fulfilled' && r.value.estado === 'EMITIDA').length;
      return { prediccion, reenrutamientosDisparados: emitidas, notificacionesEnviadas: 0, avisos: resultados.filter(r => r.status === 'rejected' || r.value.estado === 'FALLIDA').length };
    } catch {
      return { prediccion, reenrutamientosDisparados: 0, notificacionesEnviadas: 0, aviso: 'No se pudo consultar transporte; reintente la detección' };
    }
  }
  predicciones(corredorId?: number) { return this.prisma.prediccion.findMany({ where: corredorId ? { corredorId } : {}, orderBy: { generadaEn: 'desc' } }); }
  async crearReenrutamiento(dto: ReenrutamientoDto, tsDeteccion = new Date(), prediccionId?: number) {
    const corredor = await this.corredor(dto.corredorId);
    let alternativa = dto.rutaAlternativa;
    if (!alternativa && dto.origenId && dto.destinoId) {
      try {
        const base = process.env.MS_MODULO1_URL ?? 'http://localhost:3001';
        const url = `${base}/rutas/alternativa?origenId=${dto.origenId}&destinoId=${dto.destinoId}&evitarCorredor=${encodeURIComponent(corredor.codigo)}&modo=BUS`;
        const respuesta = await fetch(url, { signal: AbortSignal.timeout(1500) });
        if (respuesta.ok) alternativa = { ...await respuesta.json() as Record<string, unknown>, origenId: dto.origenId, destinoId: dto.destinoId };
      } catch { /* se registra el fallo */ }
    }
    // Un plan multimodal para pasajeros no es una ruta que pueda recorrer un bus.
    const tramos = alternativa?.tramos;
    const emitida = Array.isArray(tramos) && tramos.length > 0 && tramos.every(t => t && typeof t === 'object' && t.modo === 'BUS');
    const orden = await this.prisma.reenrutamiento.create({ data: {
      corredorId: dto.corredorId, prediccionId, vehiculoCodigo: dto.vehiculoCodigo, lineaCodigo: dto.lineaCodigo, conductor: dto.conductor,
      motivo: dto.motivo, rutaAnterior: (dto.rutaAnterior ?? {}) as Prisma.InputJsonValue,
      rutaAlternativa: (alternativa ?? {}) as Prisma.InputJsonValue, tsDeteccion, estado: emitida ? 'EMITIDA' : 'FALLIDA',
    } });
    if (emitida) await this.publicarOrden(orden, 'EMITIDO', corredor.codigo);
    if (emitida) {
      const notificacion = await this.prisma.notificacion.create({ data: { destinoTipo: 'CONDUCTOR', destinatario: dto.conductor, lineaCodigo: dto.lineaCodigo, tipo: 'ORDEN_RUTA', canal: 'WEBSOCKET', mensaje: `Nueva ruta para ${dto.vehiculoCodigo}` } });
      // La bandeja persiste la orden; todavía no existe entrega WebSocket/push.
    }
    return orden;
  }
  async publicarOrden(orden: any, etapa: string, corredorCodigo: string) {
    await this.eventos.publicar('bus.reenrutado', { eventoOrigenId: randomUUID(), cadena: 'REENRUTAMIENTO', tipo: 'REENRUTAMIENTO', etapa, correlacionId: orden.correlacionId, servicioOrigen: 'ms-congestion', entidad: 'Reenrutamiento', entidadId: String(orden.id), corredorCodigo, vehiculoCodigo: orden.vehiculoCodigo, rutaAlternativa: orden.rutaAlternativa, payloadAntes: orden.rutaAnterior, payloadDespues: { corredorCodigo, rutaAlternativa: orden.rutaAlternativa, estado: orden.estado } });
  }
  reenrutamientos() { return this.prisma.reenrutamiento.findMany({ orderBy: { tsDeteccion: 'desc' } }); }
  async ack(id: number, conductor?: string) {
    const orden = await this.prisma.reenrutamiento.findUnique({ where: { id }, include: { corredor: true } });
    if (!orden) throw new NotFoundException('Reenrutamiento inexistente');
    if (conductor && conductor !== orden.conductor) throw new ConflictException('El conductor no corresponde a la orden');
    if (orden.tsAck) return orden;
    if (orden.estado !== 'EMITIDA') throw new ConflictException('La orden no fue emitida');
    const tsAck = new Date();
    const actualizado = await this.prisma.reenrutamiento.update({ where: { id }, data: { tsAck, slaMs: tsAck.getTime() - orden.tsDeteccion.getTime(), estado: 'RECONOCIDA' } });
    await this.publicarOrden(actualizado, 'RECONOCIDO', orden.corredor.codigo);
    return actualizado;
  }
  notificaciones(destinoTipo?: string, destinatario?: string, leida?: boolean) { return this.prisma.notificacion.findMany({ where: { destinoTipo, destinatario, leida }, orderBy: { enviadaEn: 'desc' } }); }
  async leer(id: number) {
    const existe = await this.prisma.notificacion.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException('Notificación inexistente');
    return this.prisma.notificacion.update({ where: { id }, data: { leida: true } });
  }
  async stats() {
    const [predicciones, ordenes, notificacionesEnviadas] = await Promise.all([this.prisma.prediccion.findMany({ orderBy: { generadaEn: 'desc' } }), this.prisma.reenrutamiento.findMany(), this.prisma.notificacion.count()]);
    const ultimas = [...new Map(predicciones.map(p => [p.corredorId, p] as const).reverse()).values()];
    const conAck = ordenes.filter(o => o.slaMs !== null);
    return { corredoresCriticos: ultimas.filter(p => p.nivel === 'CRITICO').length, indiceCongestionPromedio: ultimas.length ? ultimas.reduce((s, p) => s + p.indiceCongestion, 0) / ultimas.length : 0, totalReenrutamientos: ordenes.length, slaPromedioMs: conAck.length ? conAck.reduce((s, o) => s + o.slaMs!, 0) / conAck.length : 0, cumplimientoSla10sPct: conAck.length ? conAck.filter(o => o.slaMs! < 10000).length * 100 / conAck.length : 0, notificacionesEnviadas };
  }
  async retraso(payload: Record<string, unknown>) {
    const codigo = payload.corredor;
    const corredor = typeof codigo === 'string' ? await this.prisma.corredor.findFirst({ where: { activo: true, OR: [{ codigo: { equals: codigo, mode: 'insensitive' } }, { nombre: { equals: codigo, mode: 'insensitive' } }] } }) : null;
    if (!corredor || typeof payload.codigo !== 'string' || typeof payload.lineaCodigo !== 'string' || typeof payload.conductor !== 'string') throw new BadRequestException('Evento bus.retraso requiere corredor, código, línea y conductor');
    const base = process.env.MS_MODULO2_URL ?? 'http://localhost:3002';
    let ruta: ReturnType<CongestionService['interpretarRuta']> = {};
    try {
      const respuesta = await fetch(`${base}/vehiculos?activo=true&corredor=${encodeURIComponent(corredor.nombre)}`, { signal: AbortSignal.timeout(1500) });
      if (respuesta.ok) {
        const vehiculos = await respuesta.json() as Array<{ codigo: string; rutaActual: string | null }>;
        ruta = this.interpretarRuta(vehiculos.find(v => v.codigo === payload.codigo)?.rutaActual ?? null);
      }
    } catch { /* La orden quedará fallida si faltan extremos. */ }
    const ts = typeof payload.ts === 'string' ? new Date(payload.ts) : new Date();
    return this.crearReenrutamiento({ corredorId: corredor.id, vehiculoCodigo: payload.codigo, lineaCodigo: payload.lineaCodigo, conductor: payload.conductor, motivo: 'RETRASO', ...ruta }, Number.isNaN(ts.getTime()) ? new Date() : ts);
  }
  private interpretarRuta(rutaActual: string | null): { origenId?: number; destinoId?: number; rutaAnterior?: Record<string, unknown> } {
    if (!rutaActual) return {};
    try {
      const ruta = JSON.parse(rutaActual) as Record<string, unknown>;
      if (!ruta || typeof ruta !== 'object' || Array.isArray(ruta)) return {};
      const origenId = Number(ruta.origenId), destinoId = Number(ruta.destinoId);
      if (!Number.isInteger(origenId) || origenId < 1 || !Number.isInteger(destinoId) || destinoId < 1) return { rutaAnterior: ruta };
      return { origenId, destinoId, rutaAnterior: ruta };
    } catch { return {}; }
  }
}
