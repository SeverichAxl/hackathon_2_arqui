import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

export type EventoHandler = (payload: Record<string, unknown>, topico: string) => Promise<void> | void;

/**
 * Bus híbrido de eventos (Kafka/Redpanda + Plan B HTTP POST /eventos).
 * - Publica en Redpanda/Kafka si `kafkajs` y el broker responden.
 * - Si Kafka no está disponible, hace fallback automático vía HTTP POST /eventos a los servicios suscritos.
 * - Permite registrar handlers con `suscribir(topico, fn)` que reciben tanto por Kafka como por HTTP.
 */
@Injectable()
export class EventosService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventosService.name);
  private readonly handlers = new Map<string, EventoHandler[]>();
  private readonly historialReciente: { topico: string; payload: Record<string, unknown>; via: string; ts: string }[] = [];
  private producer: any = null;
  private consumer: any = null;
  private kafkaActivo = false;

  private readonly rutasFallbackHttp: Record<string, string[]> = {
    'bus.retraso': [process.env.MS_MODULO5_URL ?? 'http://localhost:3005'],
    'bus.reenrutado': [
      process.env.MS_MODULO6_URL ?? 'http://localhost:3006',
      process.env.MS_MODULO2_URL ?? 'http://localhost:3002',
      process.env.MS_MODULO1_URL ?? 'http://localhost:3001',
    ],
    'tarifa.cambiada': [
      process.env.MS_MODULO6_URL ?? 'http://localhost:3006',
      process.env.MS_MODULO1_URL ?? 'http://localhost:3001',
    ],
    'semaforo.comando': [],
    'pago.realizado': [],
    'notificacion.enviada': [],
  };

  async onModuleInit() {
    const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',').map((b) => b.trim()).filter(Boolean);
    if (process.env.DISABLE_KAFKA === 'true') return;

    try {
      // Carga dinámica para no bloquear arranque si aún no corrieron npm install
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Kafka, logLevel } = require('kafkajs');
      const serviceName = process.env.SERVICE_NAME ?? `urbanflow-ms-${process.env.PORT ?? 'app'}`;
      const kafka = new Kafka({
        clientId: serviceName,
        brokers,
        connectionTimeout: 1500,
        retry: { initialRetryTime: 200, retries: 2 },
        logLevel: logLevel.NOTHING,
      });

      this.producer = kafka.producer();
      await this.producer.connect();
      this.kafkaActivo = true;
      this.logger.log(`Conectado a Kafka/Redpanda en ${brokers.join(', ')}`);

      if (this.handlers.size > 0) {
        await this.iniciarConsumidorKafka(kafka, serviceName);
      }
    } catch {
      this.kafkaActivo = false;
      this.logger.warn('Kafka/Redpanda no disponible en este momento; activo Plan B HTTP (/eventos)');
    }
  }

  private async iniciarConsumidorKafka(kafka: any, groupId: string) {
    try {
      this.consumer = kafka.consumer({ groupId: `${groupId}-group` });
      await this.consumer.connect();
      for (const topico of this.handlers.keys()) {
        await this.consumer.subscribe({ topic: topico, fromBeginning: false });
      }
      await this.consumer.run({
        eachMessage: async ({ topic, message }: any) => {
          const raw = message?.value?.toString();
          if (!raw) return;
          const parsed = JSON.parse(raw);
          await this.procesarEntrante(topic, parsed, 'KAFKA');
        },
      });
    } catch {
      this.logger.warn('Consumidor Kafka no pudo suscribirse; escuchando por POST /eventos');
    }
  }

  suscribir(topico: string, handler: EventoHandler) {
    const lista = this.handlers.get(topico) ?? [];
    lista.push(handler);
    this.handlers.set(topico, lista);
  }

  async publicar(topico: string, payload: Record<string, unknown>) {
    let enviadoKafka = false;
    if (this.kafkaActivo && this.producer) {
      try {
        await this.producer.send({
          topic: topico,
          messages: [{ key: String(payload.eventoOrigenId ?? payload.correlacionId ?? Date.now()), value: JSON.stringify(payload) }],
        });
        enviadoKafka = true;
      } catch {
        this.logger.warn(`Fallo envío Kafka para ${topico}; ejecutando Plan B HTTP`);
      }
    }

    // Si Kafka no está activo (o para asegurar entrega en Plan B), envía por HTTP POST /eventos
    if (!enviadoKafka) {
      const destinos = this.rutasFallbackHttp[topico] ?? [];
      await Promise.allSettled(
        destinos.map((baseUrl) =>
          fetch(`${baseUrl}/eventos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topico, payload }),
          }),
        ),
      );
    }

    this.registrarHistorial(topico, payload, enviadoKafka ? 'KAFKA_OUT' : 'HTTP_OUT');
    return { topico, via: enviadoKafka ? 'KAFKA' : 'HTTP_PLAN_B', ts: new Date().toISOString() };
  }

  async procesarEntrante(topico: string, payload: Record<string, unknown>, via = 'HTTP') {
    this.registrarHistorial(topico, payload, via);
    const subs = this.handlers.get(topico) ?? [];
    for (const fn of subs) {
      await fn(payload, topico);
    }
    return { recibido: true, topico, via, handlersEjecutados: subs.length };
  }

  listarRecientes() {
    return { kafkaActivo: this.kafkaActivo, eventos: this.historialReciente.slice(0, 30) };
  }

  private registrarHistorial(topico: string, payload: Record<string, unknown>, via: string) {
    this.historialReciente.unshift({ topico, payload, via, ts: new Date().toISOString() });
    if (this.historialReciente.length > 50) this.historialReciente.pop();
  }

  async onModuleDestroy() {
    try {
      if (this.consumer) await this.consumer.disconnect();
      if (this.producer) await this.producer.disconnect();
    } catch {}
  }
}
