
import { Controller, Get, Post, Body, Param, UseGuards, ParseIntPipe, Query } from '@nestjs/common';
import { AttendancesService } from './attendances.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('attendances')
@UseGuards(JwtAuthGuard)
export class AttendancesController {
  constructor(private attendancesService: AttendancesService) {}


  @Post('check-in')
  checkIn(@Body() body: { userId: number }) {
    return this.attendancesService.checkIn(body.userId);
  }

  @Post('check-out')
  checkOut(@Body() body: { userId: number }) {
    return this.attendancesService.checkOut(body.userId);
  }

  
  @Get('employee/:userId')
  findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.attendancesService.findByUser(userId);
  }

  @Get('employee/:userId/date/:date')
  findByDate(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('date') date: string,
  ) {
    return this.attendancesService.findTodayByUser(userId);
  }

 
  @Get('employee/:userId/statistics')
  getStatistics(@Param('userId', ParseIntPipe) userId: number) {
    return this.attendancesService.getStatistics(userId);
  }

  @Get('employee/:userId/calendar/:month/:year')
  getCalendar(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('month', ParseIntPipe) month: number,
    @Param('year', ParseIntPipe) year: number,
  ) {
    return this.attendancesService.getCalendar(userId, month, year);
  }


  @Get('admin/all')
  findAllForAdmin(@Query('date') date: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.attendancesService.findAllByDate(targetDate);
  }

  
  @Get('admin/stats-summary')
  getGlobalStats(@Query('date') date: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.attendancesService.getGlobalStatsSummary(targetDate);
  }
}