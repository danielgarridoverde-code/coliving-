import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
@Roles('OWNER')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Roles('ADMIN', 'OWNER')
  @Get('reports/properties/:id')
  propertyReport(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.getPropertyReport(id, from, to);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('reports/rooms/:id')
  roomReport(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.getRoomReport(id, from, to);
  }

  @Get('portfolio/snapshots')
  portfolioSnapshots(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.getPortfolioSnapshots(from, to);
  }

  @Get('portfolio/latest')
  latestPortfolioSnapshot() {
    return this.analytics.getLatestPortfolioSnapshot();
  }

  @Roles('ADMIN', 'OWNER')
  @Get('reports/overview')
  financialOverview(@Query('year', ParseIntPipe) year: number) {
    return this.analytics.getFinancialOverview(year);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('reports/rooms-breakdown')
  roomsBreakdown(
    @Query('property_id') propertyId: string,
    @Query('year', ParseIntPipe) year: number,
  ) {
    return this.analytics.getPropertyRoomsBreakdown(propertyId, year);
  }
}
