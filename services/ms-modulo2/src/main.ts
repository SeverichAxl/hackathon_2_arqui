import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('ms-transporte (ms-modulo2)')
    .setDescription('UrbanFlow – Telemetría GPS en tiempo real (TimescaleDB) y Semáforos NTCIP (<=256B)')
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = process.env.PORT ?? 3002;
  await app.listen(port);
  console.log(`ms-transporte (ms-modulo2) escuchando en http://localhost:${port} (Swagger: /docs)`);
}
bootstrap();
