
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { AnnouncementsService } from './announcement.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('announcements')
@UseGuards(JwtAuthGuard)
export class AnnouncementsController {
  constructor(private announcementsService: AnnouncementsService) {}

 
  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  findAll() {
    console.log('📡 GET /announcements');
    return this.announcementsService.findAll();
  }

  @Get('my')
  findMy(@Request() req) {
    console.log('📡 GET /announcements/my');
    const userId = req.user.id;
    const departmentId = req.user.departmentId;
    return this.announcementsService.findForUser(userId, departmentId);
  }

 
  @Get('statistics')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  getStatistics() {
    console.log('📡 GET /announcements/statistics');
    return this.announcementsService.getStatistics();
  }

 
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    console.log('📡 GET /announcements/:id');
    return this.announcementsService.findOne(id);
  }

  
  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  create(@Body() data: any, @Request() req) {
    console.log('📡 POST /announcements');
    data.authorId = req.user.id;
    return this.announcementsService.create(data);
  }

 
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  update(@Param('id', ParseIntPipe) id: number, @Body() data: any) {
    console.log('📡 PATCH /announcements/:id');
    return this.announcementsService.update(id, data);
  }

 
  @Patch(':id/pin')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  togglePin(@Param('id', ParseIntPipe) id: number) {
    console.log('📡 PATCH /announcements/:id/pin');
    return this.announcementsService.togglePin(id);
  }

  
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  remove(@Param('id', ParseIntPipe) id: number) {
    console.log('📡 DELETE /announcements/:id');
    return this.announcementsService.remove(id);
  }
}