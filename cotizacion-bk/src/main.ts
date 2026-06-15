// Carga .env con el loader nativo de Node (sin dependencias).
// En produccion las variables las inyecta el host; por eso el try/catch.
try {
  process.loadEnvFile();
} catch {
  // .env no existe (prod) -> se usan las variables del entorno
}

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableCors({ origin: true, credentials: true });

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API corriendo en http://localhost:${port}/api`);
}
bootstrap();
