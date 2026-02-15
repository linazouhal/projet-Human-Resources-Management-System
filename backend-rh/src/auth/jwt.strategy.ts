
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'SECRET_KEY_CHANGE_IN_PRODUCTION',
    });
  }


  async validate(payload: any) {
    console.log('🔍 Validation JWT - Payload:', { 
      userId: payload.sub, 
      email: payload.email, 
      role: payload.role 
    });

   
    const user = await this.authService.validateUser(payload.sub);

    if (!user) {
      console.error('❌ Utilisateur non trouvé ou désactivé');
      throw new UnauthorizedException('Token invalide ou utilisateur désactivé');
    }

    console.log('✅ JWT valide - Utilisateur autorisé:', user.id);

  
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }
}