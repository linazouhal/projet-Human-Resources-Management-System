
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
 
  const app = await NestFactory.create(AppModule);

  
  app.enableCors({
    origin: true, 
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

 
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            
      forbidNonWhitelisted: true, 
      transform: true,           
    }),
  );

 
  const port = process.env.PORT || 3000;
  const host = '127.0.0.1';

  await app.listen(port, host);
  
  console.log(`\n---------------------------------------------------`);
  console.log(`🚀 SERVEUR RH OPÉRATIONNEL`);
  console.log(`📡 URL API : http://${host}:${port}`);
  console.log(`✨ CORS : Autorisé pour le Frontend`);
  console.log(`---------------------------------------------------\n`);
}

bootstrap();