
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Leave } from '../leaves/Entities/leave.entity';
import { Attendance } from '../attendances/entities/attendance.entity';
import { Department } from '../departement/entities/departement.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Leave)
    private leavesRepository: Repository<Leave>,
    @InjectRepository(Attendance)
    private attendancesRepository: Repository<Attendance>,
    @InjectRepository(Department)
    private departmentsRepository: Repository<Department>,
  ) {}

 
  async getStats(period = 'month') {
    console.log('📊 Calcul statistiques - Période:', period);

    try {
    
      const totalEmployees = await this.usersRepository.count({ 
        where: { role: 'employee' } 
      });
      console.log('✅ Total employés:', totalEmployees);

     
      const totalDepts = await this.departmentsRepository.count();
      console.log('✅ Total départements:', totalDepts);

     
      const pendingLeaves = await this.leavesRepository.count({ 
        where: { status: 'pending' } 
      });
      console.log('✅ Congés en attente:', pendingLeaves);

      
      const openPositions = 2;

      const trend = await this.calculateTrend(period, totalEmployees);
      console.log('✅ Tendance:', trend);

    
      const chartLabels = this.getChartLabels(period);
      const chartValues = await this.getChartValues(period, totalEmployees);

      const response = {
        totalEmployees,
        totalDepts,
        pendingLeaves,
        openPositions,
        trend,
        chartLabels,
        chartValues,
      };

      console.log('✅ Réponse stats:', response);
      return response;

    } catch (error) {
      console.error('❌ Erreur calcul stats:', error);
      throw error;
    }
  }

  
  private async calculateTrend(period: string, currentTotal: number): Promise<number> {
    try {
      const now = new Date();
      let startDate: Date;

      if (period === 'day') {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1);
      } else if (period === 'month') {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      } else if (period === 'year') {
        startDate = new Date(now.getFullYear() - 1, 0, 1);
      } else {
        return 0;
      }

      
      const previousTotal = Math.floor(currentTotal * 0.95); 
      
      const difference = currentTotal - previousTotal;
      const trend = previousTotal > 0 
        ? Math.round((difference / previousTotal) * 100) 
        : 0;

      return trend;

    } catch (error) {
      console.error('❌ Erreur calcul tendance:', error);
      return 0;
    }
  }

  
  private getChartLabels(period: string): string[] {
    if (period === 'day') return ['08h', '10h', '12h', '14h', '16h', '18h'];
    if (period === 'month') return ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
    if (period === 'year') return ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    return ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
  }

 
  private async getChartValues(period: string, currentTotal: number): Promise<number[]> {
    if (period === 'day') {
      return [
        currentTotal - 2,
        currentTotal - 1,
        currentTotal - 1,
        currentTotal,
        currentTotal,
        currentTotal,
      ];
    }

    if (period === 'month') {
      const growth = Math.floor(currentTotal * 0.03); 
      return [
        currentTotal - growth * 3,
        currentTotal - growth * 2,
        currentTotal - growth,
        currentTotal,
      ];
    }

    if (period === 'year') {
      const monthlyGrowth = Math.floor(currentTotal * 0.025); 
      return Array.from({ length: 12 }, (_, i) => currentTotal - monthlyGrowth * (11 - i));
    }

    return [currentTotal];
  }

  
  async getAdvancedStats() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const attendanceStats = await this.attendancesRepository
      .createQueryBuilder('attendance')
      .select('attendance.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('attendance.date >= :startDate', { startDate: startOfMonth })
      .groupBy('attendance.status')
      .getRawMany();

    const leaveStats = await this.leavesRepository
      .createQueryBuilder('leave')
      .select('leave.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .groupBy('leave.type')
      .getRawMany();

    return {
      attendanceStats,
      leaveStats,
    };
  }
}