import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableCors({
    origin: '*',
  });

  const config = new DocumentBuilder()
    .setTitle('Kira Payments API')
    .setDescription(
      'Backend API for Kira Payments processing system with PSP orchestration, fee calculation, and webhook management',
    )
    .setVersion('1.0')
    .addTag('payment-links', 'Payment links CRUD operations')
    .addTag('fees', 'Fee calculation engine')
    .addTag('psp-orchestration', 'Payment service provider orchestration')
    .addTag('webhooks', 'Webhook simulation and management')
    .addTag('health', 'Health check and system status')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`🚀 Kira Payments API is running on: http://localhost:${port}`);
  console.log(`📖 Swagger documentation: http://localhost:${port}/api`);
}
bootstrap();
