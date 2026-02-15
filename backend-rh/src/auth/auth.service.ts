
import { Injectable, UnauthorizedException, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

 
  async register(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: string;
  }) {
    console.log('📝 Tentative d\'inscription:', data.email);

    const existingUser = await this.usersRepository.findOne({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = this.usersRepository.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: hashedPassword,
      role: data.role || 'employee',
      employeeNumber: `EMP${Date.now().toString().slice(-6)}`,
      leaveBalance: 25,
    });

    await this.usersRepository.save(user);
    console.log('✅ Utilisateur créé:', user.id);

    return this.login(data.email, data.password);
  }


  async login(email: string, password: string) {
    console.log('🔐 Tentative de connexion:', email);

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.department', 'department')
      .where('user.email = :email', { email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Compte désactivé');
    }

    await this.usersRepository.update(user.id, {
      lastLoginAt: new Date(),
    });

    console.log('✅ Authentification réussie');

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const access_token = this.jwtService.sign(payload);

    const { password: _, ...userWithoutPassword } = user;

    return {
      access_token,
      user: {
        id: userWithoutPassword.id,
        email: userWithoutPassword.email,
        role: userWithoutPassword.role,
        firstName: userWithoutPassword.firstName,
        lastName: userWithoutPassword.lastName,
        employeeNumber: userWithoutPassword.employeeNumber,
        department: userWithoutPassword.department?.name,
        departmentId: userWithoutPassword.departmentId,
      },
    };
  }

 
  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      throw new UnauthorizedException('Mot de passe actuel incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    await this.usersRepository.save(user);

    return { message: 'Mot de passe changé avec succès' };
  }

 
  async validateUser(userId: number): Promise<User | null> {
    const user = await this.usersRepository.findOne({
      where: { id: userId, isActive: true },
      relations: ['department'],
    });

    return user;
  }

  
  async getUserById(userId: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['department'],
    });

    
    if (!user) {
      throw new NotFoundException(`L'utilisateur avec l'ID ${userId} n'existe pas.`);
    }

    
    return user;
  }
}