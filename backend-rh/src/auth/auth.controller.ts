
import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}


  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    console.log('📡 POST /auth/login - Email:', body.email);
    return this.authService.login(body.email, body.password);
  }

 
  @Post('register')
  async register(
    @Body() body: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role?: string;
    },
  ) {
    console.log('📡 POST /auth/register - Email:', body.email);
    return this.authService.register(body);
  }

 
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @Request() req,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    console.log('📡 POST /auth/change-password - UserId:', req.user.id);
    return this.authService.changePassword(
      req.user.id,
      body.currentPassword,
      body.newPassword,
    );
  }
}