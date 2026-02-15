
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeavesService } from './leaves.service';
import { LeavesController } from './leaves.controller';
import { Leave } from './Entities/leave.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsModule } from '../notification/notifications.module';

@Module({
  imports: [
   
    TypeOrmModule.forFeature([Leave, User]),
   
    NotificationsModule, 
  ],
  controllers: [LeavesController],
  providers: [LeavesService],
  exports: [LeavesService], 
})
export class LeavesModule {}