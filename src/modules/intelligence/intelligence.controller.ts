import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN')
@Controller('api/v1')
export class IntelligenceController {
  constructor(private readonly intelligence: IntelligenceService) {}

  @Get('insights')
  listInsights(@Query('status') status?: string) {
    return this.intelligence.listInsights(status);
  }

  @Patch('insights/:id/status')
  setInsightStatus(@Param('id') id: string, @Body('status') status: 'ACKNOWLEDGED' | 'ACTED' | 'DISMISSED') {
    return this.intelligence.setInsightStatus(id, status);
  }

  @Get('recommendations')
  listRecommendations(@Query('status') status?: string) {
    return this.intelligence.listRecommendations(status);
  }

  @Post('recommendations/:id/apply')
  applyRecommendation(@Param('id') id: string) {
    return this.intelligence.applyRecommendation(id);
  }

  @Get('forecasts')
  listForecasts(@Query('scope_id') scopeId?: string, @Query('metric') metric?: string) {
    return this.intelligence.listForecasts(scopeId, metric);
  }
}
