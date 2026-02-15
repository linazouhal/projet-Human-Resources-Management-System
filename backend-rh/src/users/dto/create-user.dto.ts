
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsEnum, IsInt, IsBoolean } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty({ message: "Le prénom est obligatoire" })
  firstName: string;

  @IsString()
  @IsNotEmpty({ message: "Le nom est obligatoire" })
  lastName: string;

  @IsEmail({}, { message: "Format d'email invalide" })
  email: string;

  @IsString()
  @IsOptional()
  position?: string;

  @IsOptional()
  @IsInt({ message: "Le département doit être un nombre valide" })
  departmentId?: number;

  @IsEnum(['CDI', 'CDD', 'Stage'], { message: "Type de contrat invalide" })
  @IsOptional()
  contractType?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsEnum(['admin', 'rh', 'employee'], { message: "Le rôle doit être admin, rh ou employee" })
  @IsOptional()
  role?: string;

 
  @IsOptional()
  @IsBoolean({ message: "isActive doit être un booléen" })
  isActive?: boolean;

  
  @IsOptional()
  @IsString()
  employeeNumber?: string;
}