
import { IsString, IsEnum, IsOptional, IsBoolean, IsArray, IsInt } from 'class-validator';

export class CreateAnnouncementDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsEnum(['info', 'warning', 'urgent', 'success'])
  @IsOptional()
  type?: string;

  @IsEnum(['all', 'department', 'specific'])
  @IsOptional()
  targetAudience?: string;

  @IsBoolean()
  @IsOptional()
  isPinned?: boolean;

  @IsOptional()
  @IsInt()
  departmentId?: number;

  @IsOptional()
  @IsArray()
  specificUserIds?: number[];
}
