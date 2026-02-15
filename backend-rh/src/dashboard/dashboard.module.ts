import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { User } from '../users/entities/user.entity';
import { Leave } from '../leaves/Entities/leave.entity';
import { Attendance } from '../attendances/entities/attendance.entity';
import { DepartmentsModule } from '../departement/departement.module'; 

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Leave, Attendance]), 
    DepartmentsModule, 
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}