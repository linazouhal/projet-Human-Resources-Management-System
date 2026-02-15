
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'rh')
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(@Query('period') period = 'month') {
    console.log('📡 GET /dashboard/stats - Period:', period);
    const stats = await this.dashboardService.getStats(period);
    console.log('✅ Stats calculées:', stats);
    return stats;
  }

 
  @Get('advanced-stats')
  async getAdvancedStats() {
    console.log('📡 GET /dashboard/advanced-stats');
    return this.dashboardService.getAdvancedStats();
  }
}