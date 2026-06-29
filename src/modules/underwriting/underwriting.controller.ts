import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Roles } from '../../common/auth/roles.decorator';
import { UnderwritingService } from './underwriting.service';
import { UpdateUnderwritingAssumptionsDto } from './underwriting.dto';

@Roles('OWNER')
@Controller('api/v1/underwriting')
export class UnderwritingController {
  constructor(private readonly underwriting: UnderwritingService) {}

  @Get('assumptions')
  getAssumptions() {
    return this.underwriting.getAssumptions();
  }

  @Patch('assumptions')
  updateAssumptions(@Body() dto: UpdateUnderwritingAssumptionsDto) {
    return this.underwriting.updateAssumptions(dto);
  }

  @Get('capacity')
  getCapacity() {
    return this.underwriting.getCapacity();
  }
}
