import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { UserRole } from '../../generated/prisma/client.js';

export class CreateUserDto {
  @ApiProperty({ example: 'new-survey@example.test' })
  @IsEmail()
  email!: string;

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @MaxLength(160)
  displayName!: string;

  @ApiProperty({ minLength: 12 })
  @IsString()
  @MinLength(12)
  password!: string;

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.SURVEY })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
