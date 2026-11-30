import { Injectable, Logger } from '@nestjs/common';

export interface RespuestaLegado<T = any> {
  fuente: string;
  timestamp: string;
  exito: boolean;
  datos: T;
}

/**
 * Cliente Mock para Sistemas Legados y Servicios Externos.
 * Útil para:
 * - Kata 3: Mainframe LMS / Servicio de plagio TurnItIn
 * - Kata 4: Registro Civil COBOL (solo lectura) / Laboratorios externos
 * - Kata 5: Protocolo de semáforos NTCIP / AWS S3 Data Lake
 */
@Injectable()
export class LegadoClient {
  private readonly logger = new Logger(LegadoClient.name);

  /**
   * Consulta a sistema legado (simulado, determinista y seguro).
   */
  async consultarLegado(codigoOIdentificador: string): Promise<RespuestaLegado> {
    this.logger.log(`Consultando sistema legado externo para identificador: ${codigoOIdentificador}`);
    
    // Simulación de respuesta inmediata o fallback
    return {
      fuente: 'SISTEMA_LEGADO_MAINFRAME_COBOL_O_NTCIP',
      timestamp: new Date().toISOString(),
      exito: true,
      datos: {
        identificador: codigoOIdentificador,
        estado: 'ACTIVO_VALIDADO',
        metadatosLegado: {
          sistemaOrigen: 'SISTEMA_EXTERNO_MOCK',
          tiempoRespuestaMs: 45,
          valido: true,
        },
      },
    };
  }

  /**
   * Envío de evento o mensaje a sistema externo (ej. NTCIP <= 256 bytes o webhook)
   */
  async emitirMensajeLegado(payload: Record<string, any>): Promise<RespuestaLegado> {
    const jsonStr = JSON.stringify(payload);
    const tamanoBytes = Buffer.byteLength(jsonStr, 'utf8');

    this.logger.log(`Emitiendo mensaje a servicio externo. Tamaño: ${tamanoBytes} bytes`);

    return {
      fuente: 'SISTEMA_EXTERNO_EMITIDO',
      timestamp: new Date().toISOString(),
      exito: true,
      datos: {
        recibido: true,
        bytes: tamanoBytes,
        protocolo: 'NTCIP/REST/MQ',
      },
    };
  }
}
