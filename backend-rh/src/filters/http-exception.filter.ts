
import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    
    let message = 'Erreur interne du serveur';
    
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      message = typeof res === 'object' ? (res as any).message : res;
    } 
    
    else if (exception.code === '23505') {
      message = 'Cette donnée existe déjà (doublon).';
    } 
    else if (exception.message) {
      message = exception.message;
    }

   
    console.error(`❌ [${new Date().toISOString()}] ${request.method} ${request.url} :`, exception);

   
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: message,
    });
  }
}
