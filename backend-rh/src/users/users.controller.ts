
import { 
  Controller, 
  Get, 
  Post, 
  Patch, 
  Delete, 
  Body, 
  Param, 
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  Res,
  ForbiddenException,
} from '@nestjs/common';
import type { Response } from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { UpdateProfileDto } from '../DTO/update-profile.dto';
import { CreateUserDto } from './dto/create-user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

 
  @Get('statistics')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  getStatistics() {
    return this.usersService.getStatistics();
  }

  
  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(+page, +limit, search);
  }

 
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    if (req.user.role !== 'admin' && req.user.role !== 'rh' && req.user.id !== id) {
      throw new ForbiddenException('Accès refusé aux informations de ce profil');
    }
    return this.usersService.findOne(id);
  }

 
  @Get(':id/download/:type')
  async downloadDocument(
    @Param('id', ParseIntPipe) id: number,
    @Param('type') type: string,
    @Request() req,
    @Res() res: Response
  ) {
    if (req.user.id !== id && req.user.role !== 'admin' && req.user.role !== 'rh') {
      throw new ForbiddenException('Accès refusé à ce document');
    }

    const user = await this.usersService.findOne(id);
    const fileName = `${type}_${user.lastName.toUpperCase()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);

    return this.usersService.generatePDF(user, type, res);
  }


  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

 
  @Patch(':id/profile')
  async updateProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateProfileDto,
    @Request() req,
  ) {
    if (req.user.id !== id && req.user.role !== 'admin') {
      throw new ForbiddenException('Vous ne pouvez modifier que votre propre profil');
    }
    return this.usersService.updateProfile(id, data);
  }

 
  @Patch(':id/password')
  async updatePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: any,
    @Request() req,
  ) {
    if (req.user.id !== id && req.user.role !== 'admin') {
      throw new ForbiddenException('Action non autorisée');
    }
    return this.usersService.updatePassword(id, data);
  }

 
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'rh')
  update(@Param('id', ParseIntPipe) id: number, @Body() data: any) {
    return this.usersService.update(id, data);
  }

  
  @Delete('me')
  async deleteMe(@Request() req) {
    if (!req.user?.id) {
      throw new ForbiddenException('Utilisateur non authentifié');
    }
    return this.usersService.remove(req.user.id);
  }

 
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('rh')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}