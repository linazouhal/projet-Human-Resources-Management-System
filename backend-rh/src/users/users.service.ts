
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';


const PDFDocument = require('pdfkit');

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

 
  async getStatistics() {
    const total = await this.usersRepository.count();
    const active = await this.usersRepository.count({ where: { isActive: true } });
    
    const byRole = await this.usersRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .groupBy('user.role')
      .getRawMany();

    return {
      total,
      active,
      inactive: total - active,
      byRole: byRole.reduce((acc, r) => ({ ...acc, [r.role]: parseInt(r.count) }), {}),
    };
  }


  async findAll(page = 1, limit = 10, search?: string) {
    const skip = (page - 1) * limit;
    let where: any = {};

    if (search) {
      where = [
        { firstName: Like(`%${search}%`) },
        { lastName: Like(`%${search}%`) },
        { email: Like(`%${search}%`) },
        { employeeNumber: Like(`%${search}%`) },
      ];
    }

    const [items, total] = await this.usersRepository.findAndCount({
      where,
      relations: ['department'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      items,
      total,
      page,
      limit,
      lastPage: Math.ceil(total / limit),
    };
  }

  
  async findOne(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['department', 'attendances', 'leaves'],
    });

    if (!user) throw new NotFoundException(`Utilisateur #${id} non trouvé`);
    return user;
  }

  
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

 
  async create(data: any) { 
   
    const existing = await this.usersRepository.findOne({ where: { email: data.email } });
    if (existing) throw new BadRequestException('Cet email est déjà utilisé');

    try {
      const hashedPassword = await bcrypt.hash(data.password || 'Initial123!', 10);
      
      if (!data.employeeNumber) {
        data.employeeNumber = await this.generateEmployeeNumber();
      }

      
      const user = this.usersRepository.create({ 
        ...data, 
        password: hashedPassword 
      } as Partial<User>);

      return await this.usersRepository.save(user);
    } catch (error) {
      
      throw new BadRequestException(`Erreur de création: ${error.message}`);
    }
  }


  async update(id: number, data: Partial<User>) {
    const user = await this.findOne(id);
    
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    delete data.id;

    Object.assign(user, data);
    const updated = await this.usersRepository.save(user);
    
    const { password, ...result } = updated;
    return result;
  }

 
  async updateProfile(id: number, data: any) {
    const user = await this.findOne(id);


    if (data.email && data.email !== user.email) {
      const existing = await this.usersRepository.findOne({ where: { email: data.email } });
      if (existing && existing.id !== id) {
        throw new BadRequestException('Cet email est déjà utilisé par un autre compte');
      }
    }

    
    const fieldsToUpdate = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phoneNumber: data.phoneNumber || data.phone,
      address: data.address,
      city: data.city,
      postalCode: data.postalCode,
      bankName: data.bankName,
      iban: data.iban,
      bic: data.bic
    };

    Object.keys(fieldsToUpdate).forEach(key => 
      fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
    );

    await this.usersRepository.update(id, fieldsToUpdate);
    return this.findOne(id);
  }


  async updatePassword(id: number, data: any) {
    const user = await this.usersRepository.createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();

    if (!user) throw new NotFoundException('Utilisateur introuvable');
    if (!data.oldPassword || !data.newPassword) {
      throw new BadRequestException('Ancien et nouveau mots de passe requis');
    }

    const isMatch = await bcrypt.compare(data.oldPassword, user.password);
    if (!isMatch) throw new BadRequestException('Ancien mot de passe incorrect');

    const hashedNew = await bcrypt.hash(data.newPassword, 10);
    await this.usersRepository.update(id, { password: hashedNew });

    return { message: 'Mot de passe mis à jour avec succès' };
  }


  async generatePDF(user: User, type: string, response: any): Promise<void> {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
  
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader('Content-Disposition', `attachment; filename=${type}_${user.lastName}.pdf`);
    
    doc.pipe(response);

    doc.fontSize(20).fillColor('#1e3a8a').text('HR SYSTEM - PORTAIL EMPLOYÉ', { align: 'center' });
    doc.moveDown();
    doc.strokeColor('#cccccc').moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    doc.fontSize(12).fillColor('#444444').text(`Type de document : ${type.toUpperCase()}`, { align: 'right' });
    doc.text(`Date de génération : ${new Date().toLocaleDateString('fr-FR')}`, { align: 'right' });
    doc.moveDown(2);

    doc.fontSize(14).fillColor('#000000').text('INFORMATIONS EMPLOYÉ', { underline: true });
    doc.fontSize(12).text(`Nom complet : ${user.firstName} ${user.lastName}`);
    doc.text(`Matricule : ${user.employeeNumber}`);
    doc.text(`Département : ${user.department?.name || 'N/A'}`);
    doc.moveDown(2);

    if (type === 'rib') {
      doc.fontSize(14).text('COORDONNÉES BANCAIRES', { underline: true });
      doc.moveDown();
      doc.rect(50, doc.y, 500, 80).fillAndStroke('#f3f4f6', '#e5e7eb');
      doc.fillColor('#000').text(`Banque : ${user.bankName || 'N/A'}`, 70, doc.y - 65);
      doc.text(`IBAN : ${user.iban || 'Non renseigné'}`, 70, doc.y - 45);
      doc.text(`BIC : ${user.bic || 'Non renseigné'}`, 70, doc.y - 25);
    } else {
      doc.fontSize(12).text("Cette attestation certifie que l'employé susnommé fait partie des effectifs de l'entreprise à la date de génération de ce document.");
      doc.moveDown(4);
      doc.text("Fait pour servir et valoir ce que de droit.", { align: 'center', italic: true });
    }

    doc.end();
  }


  private async generateEmployeeNumber(): Promise<string> {
    const count = await this.usersRepository.count();
    return `EMP-${(count + 1).toString().padStart(4, '0')}`;
  }
 async remove(id: number) {
  try {
    const result = await this.usersRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    return { message: 'Compte supprimé avec succès' };
  } catch (error) {
    throw new BadRequestException(
      'Impossible de supprimer le compte (données liées existantes)'
    );
  }
}
}