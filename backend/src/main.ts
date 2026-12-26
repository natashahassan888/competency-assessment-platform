import { formError, certificateId } from './fields';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Never cache private records.
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    {
      transform(value, meta) {
        if (meta.type === 'body' && meta.data && typeof value !== 'boolean')
          throw new BadRequestException('A true or false value is required.');
        if (
          meta.type === 'body' &&
          !meta.data &&
          (!value || Array.isArray(value) || typeof value !== 'object')
        )
          throw new BadRequestException('Enter a valid form.');
        if (meta.type === 'body' && !meta.data) {
          const error = formError(value, meta.metatype?.name === 'RegisterDto');
          if (error) throw new BadRequestException(error);
        }
        if (
          meta.type === 'param' &&
          meta.data === 'code' &&
          !certificateId.test(value)
        )
          throw new BadRequestException('Check the certificate ID.');
        return value;
      },
    },

    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const corsOrigin = config.get<string>('CORS_ORIGIN', 'http://localhost:5173');
  app.enableCors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SkillAssess AI API')
    .setDescription(
      'Competency Assessment, Recruitment Testing and Certification Platform',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(config.get<number>('PORT', 3000));
  await app.listen(port);
  console.log(
    `SkillAssess AI Backend running on http://localhost:${port}/api/v1`,
  );
  console.log(`Swagger Docs available at http://localhost:${port}/api/docs`);
}
bootstrap();
