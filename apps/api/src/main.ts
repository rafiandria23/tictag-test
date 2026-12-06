import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from '@fastify/helmet';

import { DocsTag } from './common/common.constant';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // Express-style routing: `/products/` matches `/products` (the mobile app sends the slash).
    new FastifyAdapter({ routerOptions: { ignoreTrailingSlash: true } }),
  );

  const configService = app.get(ConfigService);

  const globalPrefix = '/api/v1';
  app.setGlobalPrefix(globalPrefix);

  const config = new DocumentBuilder()
    .setTitle('Tictag API')
    .setVersion('1.0')
    .addTag(DocsTag.Auth)
    .addTag(DocsTag.Dashboard)
    .addTag(DocsTag.User)
    .addTag(DocsTag.Product)
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/', app, document);

  const apiHost = configService.get<string>('api.host');
  const apiPort = configService.get<number>('api.port');

  app.enableCors();
  await app.register(helmet);
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onResponse', async (request, reply) => {
      Logger.log(
        `${request.method} ${request.url} ${reply.statusCode} - ${reply.elapsedTime.toFixed(3)} ms`,
      );
    });

  await app.listen(apiPort, apiHost);

  Logger.log(`🚀 API is running on: http://${apiHost}:${apiPort}`);
}

bootstrap();
