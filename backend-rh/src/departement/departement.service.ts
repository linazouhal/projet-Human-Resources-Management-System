
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../departement/entities/departement.entity';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private departmentsRepository: Repository<Department>,
  ) {}

  
  async getStatistics() {
    const departments = await this.findAll();

    const total = departments.length;
    const active = departments.filter(d => d.employees && d.employees.length > 0).length;
    

    let topDept = 'Aucun';
    if (total > 0) {
      const sortedByEmp = [...departments].sort((a, b) => 
        (b.employees?.length || 0) - (a.employees?.length || 0)
      );
      topDept = sortedByEmp[0].name;
    }

    return { total, active, topDept };
  }


  async findAll() {
    return await this.departmentsRepository.find({
      relations: ['employees'], 
      order: { name: 'ASC' },
    });
  }

 
  async findOne(id: number) {
    const department = await this.departmentsRepository.findOne({
      where: { id },
      relations: ['employees'],
    });

    if (!department) {
      throw new NotFoundException(`Le département avec l'ID #${id} n'existe pas.`);
    }

    return department;
  }

  
  async create(data: { name: string; description?: string; managerName?: string }) {
    const existing = await this.departmentsRepository.findOne({
      where: { name: data.name },
    });

    if (existing) {
      throw new BadRequestException('Un département portant ce nom existe déjà.');
    }

    const department = this.departmentsRepository.create(data);
    return await this.departmentsRepository.save(department);
  }

 
  async update(id: number, data: { name?: string; description?: string; managerName?: string }) {
    const department = await this.findOne(id);

    if (data.name && data.name !== department.name) {
      const nameConflict = await this.departmentsRepository.findOne({
        where: { name: data.name },
      });

      if (nameConflict) {
        throw new BadRequestException('Ce nouveau nom de département est déjà utilisé.');
      }
    }

    Object.assign(department, data);
    return await this.departmentsRepository.save(department);
  }

 
  async remove(id: number) {
    const department = await this.departmentsRepository.findOne({
      where: { id },
      relations: ['employees'],
    });

    if (!department) {
      throw new NotFoundException(`Impossible de supprimer : le département #${id} n'existe pas.`);
    }

    if (department.employees && department.employees.length > 0) {
      throw new BadRequestException(
        `Suppression impossible : ${department.employees.length} employé(s) sont encore affectés à "${department.name}".`
      );
    }

    const departmentName = department.name;
    await this.departmentsRepository.remove(department);
    
    return { 
      message: `Le département "${departmentName}" a été supprimé avec succès.`,
      statusCode: 200 
    };
  }
}