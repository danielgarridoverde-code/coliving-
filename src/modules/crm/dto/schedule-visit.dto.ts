import { IsDateString, IsOptional, IsString } from 'class-validator';

export class ScheduleVisitDto {
  @IsDateString()
  scheduled_at!: string;
}

export class CompleteVisitDto {
  @IsOptional() @IsString()
  interest?: string;

  @IsOptional() @IsString()
  compatibility?: string;

  @IsOptional() @IsString()
  observations?: string;

  @IsOptional() @IsString()
  result?: string;
}
