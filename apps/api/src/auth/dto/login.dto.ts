import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'survey@example.test' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'MockSurvey123!' })
  @IsString()
  @MinLength(8)
  password!: string;
}
