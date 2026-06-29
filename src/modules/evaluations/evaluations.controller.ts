import { Controller, Get, Post, Put, Patch, Delete, Body, Param } from '@nestjs/common';
import { Roles } from '../../common/auth/roles.decorator';
import { EvaluationsService } from './evaluations.service';
import {
  CreateEvaluationDto,
  UpdateEvaluationDto,
  SaveLineItemsDto,
  UpdateCatalogItemDto,
} from './dto/evaluations.dto';

@Controller('api/v1/evaluations')
export class EvaluationsController {
  constructor(private readonly svc: EvaluationsService) {}

  @Roles('OWNER', 'ADMIN')
  @Get('catalog')
  getCatalog() { return this.svc.getCatalog(); }

  @Roles('OWNER')
  @Patch('catalog/:id')
  updateCatalogItem(@Param('id') id: string, @Body() dto: UpdateCatalogItemDto) {
    return this.svc.updateCatalogItem(id, dto);
  }

  @Roles('OWNER', 'ADMIN')
  @Get()
  list() { return this.svc.listEvaluations(); }

  @Roles('OWNER', 'ADMIN')
  @Get(':id')
  get(@Param('id') id: string) { return this.svc.getEvaluation(id); }

  @Roles('OWNER', 'ADMIN')
  @Post()
  create(@Body() dto: CreateEvaluationDto) { return this.svc.createEvaluation(dto); }

  @Roles('OWNER', 'ADMIN')
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEvaluationDto) {
    return this.svc.updateEvaluation(id, dto);
  }

  @Roles('OWNER', 'ADMIN')
  @Post(':id/line-items')
  saveLineItems(@Param('id') id: string, @Body() dto: SaveLineItemsDto) {
    return this.svc.saveLineItems(id, dto);
  }

  @Roles('OWNER')
  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.deleteEvaluation(id); }
}
