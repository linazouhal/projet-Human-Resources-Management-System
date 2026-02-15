
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('attendances')
export class Attendance {
  @PrimaryGeneratedColumn()
  id: number;

 
  @Column()
  userId: number;

 
  @ManyToOne(() => User, (user) => user.attendances, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  
  @Column({ type: 'date' })
  date: string;

 
  @Column({ type: 'time', nullable: true })
  checkInTime: string;

  @Column({ type: 'time', nullable: true })
  checkOutTime: string;

 
  @Column({
    type: 'enum',
    enum: ['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY'],
    default: 'PRESENT',
  })
  status: string;

  
  @Column({ type: 'text', nullable: true })
  notes: string;

 
  @CreateDateColumn()
  createdAt: Date;
}