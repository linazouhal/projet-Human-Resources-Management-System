
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentsService } from '../departement/departement.service';
import { DepartmentsController } from '../departement/departement.controller';
import { Department } from '../departement/entities/departement.entity'

@Module({
  imports: [TypeOrmModule.forFeature([Department])],
  controllers: [DepartmentsController],
  providers: [DepartmentsService],
  exports: [DepartmentsService,TypeOrmModule],
})
export class DepartmentsModule {}