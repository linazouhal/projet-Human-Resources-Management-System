
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('payslips')
export class Payslip {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  period: string; 

  @Column('decimal', { precision: 10, scale: 2 })
  grossSalary: number;

  @Column('decimal', {
  precision: 10,
  scale: 2,
  transformer: {
    to: (value: number) => value,
    from: (value: string) => parseFloat(value),
  },
})
netSalary: number;

  @Column({ nullable: true })
  fileUrl: string; 

  @CreateDateColumn()
  createdAt: Date;

 @ManyToOne(() => User, user => user.payslips, {
  onDelete: 'CASCADE'
})
user: User;}