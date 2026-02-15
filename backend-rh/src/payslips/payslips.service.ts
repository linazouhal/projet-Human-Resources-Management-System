
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payslip } from '../payslips/entities/payslip.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class PayslipsService {
  constructor(
    @InjectRepository(Payslip)
    private payslipRepository: Repository<Payslip>,

    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findByEmployee(userId: number): Promise<Payslip[]> {
    return this.payslipRepository.find({
      where: { user: { id: userId } },
      order: { period: 'DESC' },
    });
  }

  async create(data: Partial<Payslip>, userId: number): Promise<Payslip> {
    const payslip = this.payslipRepository.create({
      ...data,
      user: { id: userId } as any,
    });
    return this.payslipRepository.save(payslip);
  }

  async findAll(): Promise<Payslip[]> {
    return this.payslipRepository.find({
      relations: ['user'],
      order: { period: 'DESC' },
    });
  }

  async remove(id: number): Promise<void> {
    const payslip = await this.payslipRepository.findOne({ where: { id } });
    
    if (!payslip) {
      throw new NotFoundException(`Le bulletin avec l'ID ${id} n'existe pas.`);
    }

    await this.payslipRepository.remove(payslip);
  }

  async generateAllForPeriod(month: number, year: number): Promise<Payslip[]> {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    const employees = await this.userRepository.find({
      where: { role: 'employee' }
    });

    const generated: Payslip[] = [];

    for (const emp of employees) {
      const existing = await this.payslipRepository.findOne({
        where: { 
          user: { id: emp.id },
          period: period 
        }
      });

      if (!existing) {
        const gross = emp.salary || 0;
        const net = gross * 0.78;

        const payslip = this.payslipRepository.create({
          period: period,
          grossSalary: gross,
          netSalary: net,
          user: emp,
        });

        const saved = await this.payslipRepository.save(payslip);
        generated.push(saved);
      }
    }
    return generated;
  }
}