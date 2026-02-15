
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('announcements')
export class Announcement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column('text')
  content: string;

  @Column({
    type: 'enum',
    enum: ['info', 'warning', 'urgent', 'success'],
    default: 'info',
  })
  type: string; 

  @Column({
    type: 'enum',
    enum: ['all', 'department', 'specific'],
    default: 'all',
  })
  targetAudience: string; 

  @Column({ nullable: true })
  departmentId: number; 

  @Column('integer', { array: true, nullable: true })
  specificUserIds: number[];

  @Column({ default: true })
  isActive: boolean; 

  @Column({ default: false })
  isPinned: boolean; 

  @Column({ nullable: true })
  expiresAt: Date; 

  @Column({ nullable: true })
  attachmentUrl: string; 

  @Column()
  authorId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'authorId' })
  author: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}