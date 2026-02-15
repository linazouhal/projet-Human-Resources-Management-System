
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Attendance } from '../../attendances/entities/attendance.entity';
import { Leave } from '../../leaves/Entities/leave.entity';
import { Department } from '../../departement/entities/departement.entity';
import { Payslip } from '../../payslips/entities/payslip.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  @Column({ type: 'enum', enum: ['admin', 'rh', 'employee'], default: 'employee' })
  role: string;

  @Column({ default: true })
  isActive: boolean;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ type: 'date', nullable: true })
  birthDate: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  postalCode: string;

  @Column({ nullable: true })
  photo: string;

  @Column({ unique: true, nullable: true })
  employeeNumber: string;

  @Column({ nullable: true })
  departmentId: number;

  @ManyToOne(() => Department, department => department.employees, { nullable: true })
  department: Department;

  @Column({ nullable: true })
  position: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  salary: number;

  @Column({ type: 'date', nullable: true })
  hireDate: string;

  @Column({ type: 'date', nullable: true })
  terminationDate: string;

  @Column({ type: 'enum', enum: ['active', 'on_leave', 'terminated'], default: 'active' })
  employmentStatus: string;


  @Column({ type: 'decimal', precision: 5, scale: 2, default: 25 })
  leaveBalance: number;


  @Column({ nullable: true })
  bankName: string;

  @Column({ nullable: true })
  iban: string;

  @Column({ nullable: true })
  bic: string;

  
  @OneToMany(() => Attendance, attendance => attendance.user)
  attendances: Attendance[];

  @OneToMany(() => Leave, leave => leave.user)
  leaves: Leave[];

  @OneToMany(() => Payslip, (payslip) => payslip.user)
  payslips: Payslip[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt: Date;

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}