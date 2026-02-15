
import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';


@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    
    console.log('🛡️ JWT Guard - Vérification de l\'autorisation');
    console.log('📍 Route:', request.method, request.url);
    console.log('🔑 Authorization Header:', request.headers.authorization ? 'Présent' : 'Absent');

    return super.canActivate(context);
  }

  handleRequest(err, user, info) {
    if (err || !user) {
      console.error('❌ Validation JWT échouée');
      console.error('Info:', info?.message || 'Token manquant ou invalide');
      throw err || new UnauthorizedException('Token manquant ou invalide');
    }

    console.log('✅ JWT validé - User:', user.id, user.email);
    return user;
  }
}