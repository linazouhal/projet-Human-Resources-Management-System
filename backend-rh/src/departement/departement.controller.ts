
import { 
  Controller, 
  Get, 
  Post, 
  Patch, 
  Delete, 
  Body, 
  Param, 
  UseGuards, 
  ParseIntPipe 
} from '@nestjs/common';
import { DepartmentsService } from './departement.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('departments')
@UseGuards(JwtAuthGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

 
  @Get('statistics')
  async getStats() {
    console.log('📡 [GET] /departments/statistics - Calcul en cours');
    const departments = await this.departmentsService.findAll();
    
    return {
      total: departments.length,
      active: departments.filter(d => d.employees && d.employees.length > 0).length,
      topDept: departments.length > 0 ? departments[0].name : 'N/A' 
    };
  }

  
  @Get()
  async findAll() {
    console.log('📡 [GET] /departments - Chargement de la liste');
    return await this.departmentsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    console.log(`📡 [GET] /departments/${id} - Recherche détails`);
    return await this.departmentsService.findOne(id);
  }


  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async create(@Body() data: { name: string; description?: string; managerName?: string }) {
    console.log('📡 [POST] /departments - Création demandée');
    return await this.departmentsService.create(data);
  }

 
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: { name?: string; description?: string; managerName?: string },
  ) {
    console.log(`📡 [PATCH] /departments/${id} - Mise à jour`);
    return await this.departmentsService.update(id, data);
  }

 
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('rh')
  async remove(@Param('id', ParseIntPipe) id: number) {
    console.log(`📡 [DELETE] /departments/${id} - Suppression`);
    return await this.departmentsService.remove(id);
  }
}