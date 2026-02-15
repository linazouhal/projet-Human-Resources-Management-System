
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Leave } from './Entities/leave.entity.js';
import { User } from '../users/entities/user.entity.js';
import { NotificationsGateway } from '../notification/notifications.gateway'; 

@Injectable()
export class LeavesService {
  constructor(
    @InjectRepository(Leave)
    private leavesRepository: Repository<Leave>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private dataSource: DataSource,
    private readonly notificationsGateway: NotificationsGateway, 
  ) {}

 
  async create(data: {
    userId: number;
    type: 'paid' | 'sick' | 'maternity' | 'unpaid'; 
    startDate: string;
    endDate: string;
    workDays: number;
    reason?: string;
  }) {
    const user = await this.usersRepository.findOne({ where: { id: data.userId } });
    
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (data.type === 'paid' && user.leaveBalance < data.workDays) {
      throw new BadRequestException(
        `Solde insuffisant. Disponible: ${user.leaveBalance} jours`,
      );
    }

    const leave = this.leavesRepository.create({
      ...data,
      status: 'pending',
    });

    const savedLeave = await this.leavesRepository.save(leave);

  
    this.notificationsGateway.notifyAdmins(
      `Nouvelle demande de congé de ${user.firstName} ${user.lastName}`,
      { leaveId: savedLeave.id, type: data.type }
    );

    return savedLeave;
  }

 
  async approve(id: number, adminId: number, response?: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const leave = await queryRunner.manager.findOne(Leave, {
        where: { id },
        relations: ['user'],
      });

      if (!leave) throw new NotFoundException('Demande introuvable');
      if (leave.status !== 'pending') throw new BadRequestException('Cette demande a déjà été traitée');

    if (leave.type === 'paid' && leave.user) {
    if (leave.user.leaveBalance < leave.workDays) {
        throw new BadRequestException('Le solde est devenu insuffisant');
    }
 
    leave.user.leaveBalance -= leave.workDays;
    await queryRunner.manager.save(leave.user); 
}

      leave.status = 'approved';
      leave.approvedBy = adminId;
      leave.hrResponse = response ?? 'Approuvé';

      const savedLeave = await queryRunner.manager.save(leave);
      await queryRunner.commitTransaction();

      
      this.notificationsGateway.notifyUser(
        leave.userId, 
        `✅ Votre demande de congé du ${leave.startDate} a été approuvée !`
      );

      return savedLeave;

    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

 
  async reject(id: number, adminId: number, response?: string) {
    const leave = await this.leavesRepository.findOne({ where: { id }, relations: ['user'] });
    if (!leave) throw new NotFoundException('Demande introuvable');
    if (leave.status !== 'pending') throw new BadRequestException('Déjà traitée');

    leave.status = 'rejected';
    leave.approvedBy = adminId;
    leave.hrResponse = response ?? 'Refusé';

    const savedLeave = await this.leavesRepository.save(leave);

    
    this.notificationsGateway.notifyUser(
      leave.userId, 
      `❌ Votre demande de congé a été refusée : ${leave.hrResponse}`
    );

    return savedLeave;
  }

  
  async getUserStats(userId: number) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const leaves = await this.leavesRepository.find({ where: { userId } });
    
    const usedDays = leaves
      .filter(l => l.status === 'approved' && l.type === 'paid')
      .reduce((sum, l) => sum + (Number(l.workDays) || 0), 0);

    return {
      remainingDays: user.leaveBalance || 0,
      usedDays,
      totalInitial: 25,
    };
  }

 
  async getStatistics() {
    const stats = await this.leavesRepository
      .createQueryBuilder('leave')
      .select('leave.status', 'status')
      .addSelect('COUNT(leave.id)', 'count')
      .groupBy('leave.status')
      .getRawMany();

    const results = { total: 0, pending: 0, approved: 0, rejected: 0 };
    stats.forEach(s => {
      results[s.status] = parseInt(s.count);
      results.total += parseInt(s.count);
    });
    return results;
  }

  async findAll(status?: string, type?: string) {
    const query = this.leavesRepository.createQueryBuilder('leave')
      .leftJoinAndSelect('leave.user', 'user')
      .orderBy('leave.createdAt', 'DESC');

    if (status) query.andWhere('leave.status = :status', { status });
    if (type) query.andWhere('leave.type = :type', { type });

    return await query.getMany();
  }

  async findByUser(userId: number) {
    return await this.leavesRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}