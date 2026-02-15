
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PayslipsService } from './payslips.service';
import { PayslipsController } from './payslips.controller';
import { Payslip } from './entities/payslip.entity';
import { User } from '../users/entities/user.entity'; 

@Module({
  imports: [
   
    TypeOrmModule.forFeature([Payslip, User]) 
  ],
  controllers: [PayslipsController],
  providers: [PayslipsService],
  exports: [PayslipsService],
})
export class PayslipsModule {}