import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { VacancyService } from './vacancy.service';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN')
@Controller('api/v1/vacancies')
export class VacancyController {
  constructor(private readonly vacancy: VacancyService) {}

  @Get()
  list(@Query('status') status?: string, @Query('type') type?: string) {
    return this.vacancy.list(status, type);
  }

  @Post(':id/invite-candidates')
  inviteCandidates(@Param('id') id: string, @Body('top_n') topN?: number) {
    return this.vacancy.inviteCandidates(id, topN);
  }

  @Post(':id/reserve')
  reserveRoom(@Param('id') id: string, @Body('prospect_id') prospectId: string) {
    return this.vacancy.reserveRoom(id, prospectId);
  }
}
