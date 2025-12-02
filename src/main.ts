import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { json } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Habilita o rawBody para que possamos verificar a assinatura do webhook.
  // Esta configuração deve vir ANTES de outros middlewares que leem o corpo.
  app.use(
    json({
      verify: (req: any, res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  const appPort = configService.get<number>('APP_PORT', 3000);
  const appName = configService.get<string>('APP_NAME', 'Golden Tiger 777');
  const frontendUrl = configService.get<string>('FRONTEND_URL');

  // --- Middlewares de Segurança ---
  app.use(helmet()); // Aplica um conjunto de headers de segurança
  app.enableCors({
    origin: (origin, callback) => {
      const whitelist: string[] = [];

      // Adiciona as URLs do frontend a partir da variável de ambiente.
      // Suporta múltiplas URLs separadas por vírgula.
      if (frontendUrl) {
        whitelist.push(...frontendUrl.split(','));
      }

      // Em ambiente de desenvolvimento, adiciona a URL do próprio backend
      // para permitir que o Swagger UI funcione corretamente.
      if (process.env.NODE_ENV !== 'production') {
        const backendUrl = `http://localhost:${appPort}`;
        if (!whitelist.includes(backendUrl)) {
          whitelist.push(backendUrl);
        }
        // Adiciona o localhost como uma origem permitida para o emulador Android.
        // O WebView do Android geralmente envia 'http://localhost' como a origem.
        const emulatorOrigin = 'http://localhost';
        if (!whitelist.includes(emulatorOrigin)) {
          whitelist.push(emulatorOrigin);
        }
      }

      // Permite requisições sem 'origin' (ex: Postman) ou se a origem estiver na whitelist.
      if (!origin || whitelist.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // --- Swagger API Documentation ---
  // Habilita o Swagger apenas em ambientes que não são de produção.
  if (process.env.NODE_ENV !== 'production') {
    // O nome-chave que usaremos para a segurança.
    const SECURITY_SCHEME_KEY = 'JWT-auth';

    const config = new DocumentBuilder()
      .setTitle(appName)
      .setDescription(
        'API para a plataforma de cassino online Golden Tiger 777. Gerencia usuários, jogos, carteiras e afiliados.',
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          description: 'Insira o token JWT no formato: Bearer <token>',
          in: 'header',
        },
        SECURITY_SCHEME_KEY, // Usamos a constante para garantir consistência.
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('api', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        security: [{ [SECURITY_SCHEME_KEY]: [] }],
      },
    });
    Logger.log(
      `📚 Documentação da API disponível em http://localhost:${String(
        appPort,
      )}/api`,
      'Bootstrap',
    );
    Logger.log(
      `📬 E-mails de desenvolvimento podem ser vistos em http://localhost:1080`,
      'Bootstrap',
    );
  } else {
    Logger.log('Swagger UI desabilitado em ambiente de produção.', 'Bootstrap');
  }

  await app.listen(appPort);
  Logger.log(
    `🚀 Aplicação "${appName}" rodando na porta: ${String(appPort)}`,
    'Bootstrap',
  );
}
void bootstrap();
