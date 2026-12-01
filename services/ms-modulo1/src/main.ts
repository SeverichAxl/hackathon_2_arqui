import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, transform: true,
    exceptionFactory: errors => new BadRequestException({
      message: 'Datos de entrada inválidos', campos: errors.map(error => error.property),
    }),
  }));

  const config = new DocumentBuilder()
    .setTitle('ms-rutas (ms-modulo1)')
    .setDescription('UrbanFlow – Planificación de rutas multimodales (Grafo + Privacidad)')
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`ms-rutas (ms-modulo1) escuchando en http://localhost:${port} (Swagger: /docs)`);
}
bootstrap();
