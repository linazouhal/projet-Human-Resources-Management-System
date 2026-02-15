
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';


import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AttendancesModule } from './attendances/attendances.module';
import { LeavesModule } from './leaves/leaves.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DepartmentsModule } from './departement/departement.module';
import { PayslipsModule } from './payslips/payslips.module'; 
import { AnnouncementsModule } from './announcement/announcement.module';

@Module({
  imports: [
   
    ConfigModule.forRoot({
      isGlobal: true,
    }),

   
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'hr',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, 
      logging: true,
    }),

  
    AuthModule,
    UsersModule,
    DepartmentsModule,
    AttendancesModule,
    LeavesModule,
    DashboardModule,
    PayslipsModule,
    AnnouncementsModule, 
  ],
})
export class AppModule {}