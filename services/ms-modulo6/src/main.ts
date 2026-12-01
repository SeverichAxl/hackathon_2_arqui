import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('ms-auditoria (ms-modulo6)')
    .setDescription('UrbanFlow – Trazabilidad regulatoria append-only con hash encadenado SHA-256')
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = process.env.PORT ?? 3006;
  await app.listen(port);
  console.log(`ms-auditoria (ms-modulo6) escuchando en http://localhost:${port} (Swagger: /docs)`);
}
bootstrap();
