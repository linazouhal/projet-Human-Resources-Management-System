
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm'; 
import { Announcement } from './entities/announcement.entity';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private announcementsRepository: Repository<Announcement>,
  ) {}

 
  async findAll() {
    return await this.announcementsRepository.find({
      relations: ['author'],
      order: {
        isPinned: 'DESC',
        createdAt: 'DESC',
      },
    });
  }

 
  async findForUser(userId: number, departmentId?: number) {
    const now = new Date();

    const query = this.announcementsRepository
      .createQueryBuilder('announcement')
      .leftJoinAndSelect('announcement.author', 'author')
      .where('announcement.isActive = :isActive', { isActive: true })
      .andWhere(
        '(announcement.expiresAt IS NULL OR announcement.expiresAt > :now)',
        { now },
      );

   
    query.andWhere(
      new Brackets((qb) => {
      
        qb.where('announcement.targetAudience = :all', { all: 'all' });

        if (departmentId) {
          qb.orWhere(
            '(announcement.targetAudience = :dept AND announcement.departmentId = :deptId)',
            { dept: 'department', deptId: departmentId },
          );
        }

       
        qb.orWhere(
          '(announcement.targetAudience = :specific AND :uId = ANY(COALESCE(announcement.specificUserIds, ARRAY[]::integer[])))',
          { specific: 'specific', uId: userId },
        );
      }),
    );

    query.orderBy('announcement.isPinned', 'DESC');
    query.addOrderBy('announcement.createdAt', 'DESC');

    return await query.getMany();
  }

 
  async findOne(id: number) {
    const announcement = await this.announcementsRepository.findOne({
      where: { id },
      relations: ['author'],
    });

    if (!announcement) {
      throw new NotFoundException(`Annonce #${id} non trouvée`);
    }

    return announcement;
  }

 
  async create(data: Partial<Announcement>) {
    const announcement = this.announcementsRepository.create(data);
    return await this.announcementsRepository.save(announcement);
  }

 
  async update(id: number, data: Partial<Announcement>) {
    const announcement = await this.findOne(id);
    Object.assign(announcement, data);
    return await this.announcementsRepository.save(announcement);
  }

 
  async remove(id: number) {
    const announcement = await this.findOne(id);
    await this.announcementsRepository.remove(announcement);
    return { message: `Annonce #${id} supprimée` };
  }

 
  async togglePin(id: number) {
    const announcement = await this.findOne(id);
    announcement.isPinned = !announcement.isPinned;
    return await this.announcementsRepository.save(announcement);
  }

 
  async getStatistics() {
    const total = await this.announcementsRepository.count();
    const active = await this.announcementsRepository.count({
      where: { isActive: true },
    });
    const pinned = await this.announcementsRepository.count({
      where: { isPinned: true },
    });

    const byType = await this.announcementsRepository
      .createQueryBuilder('announcement')
      .select('announcement.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .groupBy('announcement.type')
      .getRawMany();

    return {
      total,
      active,
      archived: total - active,
      pinned,
      byType: byType.reduce((acc: any, item: any) => {
        acc[item.type] = parseInt(item.count);
        return acc;
      }, {}),
    };
  }
}