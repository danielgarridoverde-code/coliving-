import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { InvestmentService } from './investment.service';
import {
  CreateAcquisitionDto,
  CreateCapexDto,
  CreateFinancingDto,
  CreateValuationDto,
  CreateSaleScenarioDto,
} from './dto/investment.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('OWNER')
@Controller('api/v1')
export class InvestmentController {
  constructor(private readonly investment: InvestmentService) {}

  @Post('property-acquisitions')
  createAcquisition(@Body() dto: CreateAcquisitionDto) {
    return this.investment.createAcquisition(dto);
  }

  @Get('property-acquisitions')
  listAcquisitions() {
    return this.investment.listAcquisitions();
  }

  @Post('capex')
  createCapex(@Body() dto: CreateCapexDto) {
    return this.investment.createCapex(dto);
  }

  @Get('capex')
  listCapex(@Query('property_id') propertyId?: string) {
    return this.investment.listCapex(propertyId);
  }

  @Post('financing')
  createFinancing(@Body() dto: CreateFinancingDto) {
    return this.investment.createFinancing(dto);
  }

  @Get('financing')
  listFinancing(@Query('property_id') propertyId?: string) {
    return this.investment.listFinancing(propertyId);
  }

  @Get('financing/:id/debt-service')
  listDebtService(@Param('id') id: string) {
    return this.investment.listDebtService(id);
  }

  @Post('valuations')
  createValuation(@Body() dto: CreateValuationDto) {
    return this.investment.createValuation(dto);
  }

  @Get('properties/:id/valuations')
  listValuations(@Param('id') id: string) {
    return this.investment.listValuations(id);
  }

  @Post('sale-scenarios')
  createSaleScenario(@Body() dto: CreateSaleScenarioDto) {
    return this.investment.createSaleScenario(dto);
  }

  @Get('properties/:id/sale-scenarios')
  listSaleScenarios(@Param('id') id: string) {
    return this.investment.listSaleScenarios(id);
  }
}
