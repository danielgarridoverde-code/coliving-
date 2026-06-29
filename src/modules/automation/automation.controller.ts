import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AutomationService } from './automation.service';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN')
@Controller('api/v1')
export class AutomationController {
  constructor(private readonly automation: AutomationService) {}

  @Post('automation-rules')
  createRule(@Body() dto: any) {
    return this.automation.createRule(dto);
  }

  @Get('automation-rules')
  listRules(@Query('active') active?: string) {
    return this.automation.listRules(active === undefined ? undefined : active === 'true');
  }

  @Patch('automation-rules/:id/active')
  setActive(@Param('id') id: string, @Body('active') active: boolean) {
    return this.automation.setRuleActive(id, active);
  }

  @Get('workflow-instances')
  listInstances(@Query('status') status?: string, @Query('related_entity_id') relatedEntityId?: string) {
    return this.automation.listWorkflowInstances(status, relatedEntityId);
  }
}
