import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors();

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Cocos Capital - Trading API')
    .setDescription(
      'API REST para trading de activos financieros. Permite gestionar órdenes de compra/venta, consultar portfolio y buscar instrumentos.',
    )
    .setVersion('1.0')
    .addTag('orders', 'Gestión de órdenes de compra y venta')
    .addTag('portfolio', 'Consulta de portfolio del usuario')
    .addTag('instruments', 'Búsqueda de activos financieros')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger documentation: http://localhost:${port}/api`);
}

bootstrap();
