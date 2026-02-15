
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { LeavesService } from './leaves.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('leaves')
@UseGuards(JwtAuthGuard)
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

 
  @Post()
  async create(@Body() data: {
    userId: number;
    type: 'paid' | 'sick' | 'maternity' | 'unpaid';
    startDate: string;
    endDate: string;
    workDays: number;
    reason?: string;
  }) {
  
    return await this.leavesService.create(data);
  }

 
  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async findAll(@Query('status') status?: string, @Query('type') type?: string) {
    return await this.leavesService.findAll(status, type);
  }

 
  @Get('employee/:userId')
  async findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return await this.leavesService.findByUser(userId);
  }

  
  @Get('employee/:userId/stats')
  async getUserStats(@Param('userId', ParseIntPipe) userId: number) {
   
    return await this.leavesService.getUserStats(userId);
  }

  @Patch(':id/approve')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { response?: string },
    @Request() req,
  ) {
   
    return await this.leavesService.approve(id, req.user.id, body.response);
  }

  @Patch(':id/reject')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { response?: string },
    @Request() req,
  ) {
    return await this.leavesService.reject(id, req.user.id, body.response);
  }


  @Get('statistics')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async getStatistics() {
    return await this.leavesService.getStatistics();
  }
}