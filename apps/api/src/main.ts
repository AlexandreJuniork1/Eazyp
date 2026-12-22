import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

/** Sobe a API e publica a documentação OpenAPI em /docs. */
async function iniciar() {
  const app = await NestFactory.create(AppModule);
  const documento = new DocumentBuilder().setTitle('API do Eazyp').setVersion('0.1.0').build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, documento));
  // Só aceita conexões locais; o contêiner define HOST=0.0.0.0.
  await app.listen(process.env.PORT ?? 3000, process.env.HOST ?? '127.0.0.1');
}
await iniciar();
