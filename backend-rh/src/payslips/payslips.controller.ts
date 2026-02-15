
import { Controller, Get, Post, Body, Param, UseGuards, ParseIntPipe, Delete } from '@nestjs/common';
import { PayslipsService } from './payslips.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('payslips')
@UseGuards(JwtAuthGuard)
export class PayslipsController {
  constructor(private readonly payslipsService: PayslipsService) {}

  @Get()
  async findAll() {
    return this.payslipsService.findAll();
  }

  @Get('employee/:userId')
  async getEmployeePayslips(@Param('userId', ParseIntPipe) userId: number) {
    return this.payslipsService.findByEmployee(userId);
  }

  @Post()
  async createStandalone(@Body() data: any) {
    const { userId, ...payslipData } = data;
    return this.payslipsService.create(payslipData, userId);
  }

  @Post(':userId')
  async createPayslip(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() data: any
  ) {
    return this.payslipsService.create(data, userId);
  }

  @Post('generate/:month/:year')
  async generateBulk(
    @Param('month', ParseIntPipe) month: number,
    @Param('year', ParseIntPipe) year: number
  ) {
    const result = await this.payslipsService.generateAllForPeriod(month, year);
    return { 
        count: result.length, 
        message: `${result.length} bulletins générés avec succès.` 
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.payslipsService.remove(id);
  }
}