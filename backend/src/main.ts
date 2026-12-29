import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { RejectNulBytesPipe } from './common/reject-nul-bytes.pipe';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const httpServer = app.getHttpAdapter().getInstance();
  httpServer.set('trust proxy', 1);
  httpServer.disable('x-powered-by');
  app.use((_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  // Global API prefix
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: '', method: RequestMethod.GET }],
  });
  // Enable CORS for frontend development
  const configuredOrigins = process.env.FRONTEND_ORIGIN?.split(',').map(
    (origin) => origin.trim(),
  ) || [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
  ];
  const localOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
  ];
  app.enableCors({
    origin:
      process.env.NODE_ENV === 'production'
        ? configuredOrigins
        : [...new Set([...configuredOrigins, ...localOrigins])],
    credentials: true,
  });

  // Reject cross-site mutations even when CORS credentials are enabled.
  app.use('/api/v1', (request, response, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      next();
      return;
    }

    const origin = request.headers.origin;
    if (origin) {
      const allowedOrigins =
        process.env.NODE_ENV === 'production'
          ? configuredOrigins
          : [...new Set([...configuredOrigins, ...localOrigins])];
      if (!allowedOrigins.includes(origin)) {
        response.status(403).json({ message: 'Forbidden origin' });
        return;
      }
    }

    if (request.headers['x-requested-with'] !== 'XMLHttpRequest') {
      response.status(403).json({ message: 'Missing security header' });
      return;
    }
    next();
  });
  // Global validation pipe
  app.useGlobalPipes(
    new RejectNulBytesPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger setup (disabled in production)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Quoreich Marketplace API')
      .setDescription('API for mini-marketplace with products, orders, auth')
      .setVersion('1.0')
      .addCookieAuth(
        'quoreich_session',
        { type: 'apiKey', in: 'cookie' },
        'session',
      )
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/v1/docs', app, document);
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
