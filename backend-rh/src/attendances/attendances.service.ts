
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Attendance } from './entities/attendance.entity';
import { User } from '../users/entities/user.entity';

export interface CalendarDay {
  day: number;
  date: string;
  status: string;
  checkIn: string | null;
  checkOut: string | null;
}

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private attendancesRepository: Repository<Attendance>,
    
    @InjectRepository(User)
    private usersRepository: Repository<User>, 
  ) {}



  
  async findAllByDate(date: string) {
    return await this.attendancesRepository.find({
      where: { date },
      relations: ['user'], 
      order: { checkInTime: 'DESC' },
    });
  }

  async getGlobalStatsSummary(date: string) {
    const totalEmployees = await this.usersRepository.count();
    const dailyAttendances = await this.attendancesRepository.find({ where: { date } });

    const present = dailyAttendances.filter(a => a.status === 'PRESENT').length;
    const late = dailyAttendances.filter(a => a.status === 'LATE').length;
    
    
    const absent = Math.max(0, totalEmployees - dailyAttendances.length);

    return { present, late, absent };
  }



  async checkIn(userId: number) {
    if (!userId) throw new BadRequestException('ID utilisateur manquant');
    const today = new Date().toLocaleDateString('en-CA'); 
    const now = new Date().toTimeString().split(' ')[0]; 

    const existing = await this.attendancesRepository.findOne({ where: { userId, date: today } });
    if (existing && existing.checkInTime) throw new BadRequestException('Déjà pointé aujourd\'hui');

    const attendance = existing || this.attendancesRepository.create({ userId, date: today });
    attendance.checkInTime = now;
    attendance.status = this.calculateStatus(now);
    return await this.attendancesRepository.save(attendance);
  }

  async checkOut(userId: number) {
    const today = new Date().toLocaleDateString('en-CA');
    const now = new Date().toTimeString().split(' ')[0];

    const attendance = await this.attendancesRepository.findOne({ where: { userId, date: today } });
    if (!attendance || !attendance.checkInTime) throw new BadRequestException('Pas d\'entrée trouvée');
    if (attendance.checkOutTime) throw new BadRequestException('Déjà pointé en sortie');

    attendance.checkOutTime = now;
    return await this.attendancesRepository.save(attendance);
  }

  async findByUser(userId: number) {
    return await this.attendancesRepository.find({
      where: { userId },
      order: { date: 'DESC' },
      take: 50,
    });
  }

  async findTodayByUser(userId: number) {
    const today = new Date().toLocaleDateString('en-CA');
    return await this.attendancesRepository.findOne({ where: { userId, date: today } });
  }

async getStatistics(userId: number) {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const firstDay = new Date(year, month, 1).toLocaleDateString('en-CA');
    const lastDay = new Date(year, month + 1, 0).toLocaleDateString('en-CA');

    const attendances = await this.attendancesRepository.find({ 
      where: { userId, date: Between(firstDay, lastDay) } 
    });

    const workingDaysSoFar = this.getWorkingDays(month, year, now.getDate());


    return {
      presentDays: attendances.filter(a => a.status === 'PRESENT').length,
      lateDays: attendances.filter(a => a.status === 'LATE').length,
      absentDays: Math.max(0, workingDaysSoFar - attendances.length),
      attendanceRate: workingDaysSoFar > 0 ? Math.round((attendances.length / workingDaysSoFar) * 100) : 0,
      avgWorkHours: this.calculateAvgWorkHours(attendances),
    };
  }

  async getCalendar(userId: number, month: number, year: number) {
    const firstDay = new Date(year, month - 1, 1).toLocaleDateString('en-CA');
    const lastDay = new Date(year, month, 0).toLocaleDateString('en-CA');
    const attendances = await this.attendancesRepository.find({ where: { userId, date: Between(firstDay, lastDay) } });
    const daysInMonth = new Date(year, month, 0).getDate();
    
    const calendar: CalendarDay[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = new Date(year, month - 1, d).toLocaleDateString('en-CA');
      const found = attendances.find(a => a.date === dateStr);
      calendar.push({
        day: d, date: dateStr,
        status: found ? found.status : 'ABSENT',
        checkIn: found?.checkInTime || null,
        checkOut: found?.checkOutTime || null
      });
    }
    return calendar;
  }


  private calculateStatus(checkInTime: string): string {
    const [hour, minute] = checkInTime.split(':').map(Number);
    // Retard si après 09:05
    return (hour > 9 || (hour === 9 && minute > 5)) ? 'LATE' : 'PRESENT';
  }

  private calculateAvgWorkHours(attendances: Attendance[]): number {
    const completed = attendances.filter(a => a.checkInTime && a.checkOutTime);
    if (completed.length === 0) return 0;
    const totalMinutes = completed.reduce((sum, a) => {
      return sum + (this.timeToMinutes(a.checkOutTime) - this.timeToMinutes(a.checkInTime));
    }, 0);
    return Math.round((totalMinutes / completed.length / 60) * 10) / 10;
  }

  private timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }

  private getWorkingDays(month: number, year: number, upToDay: number): number {
    let count = 0;
    for (let d = 1; d <= upToDay; d++) {
      const dayOfWeek = new Date(year, month, d).getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) count++;
    }
    return count;
  }
}