import { Module } from '@nestjs/common';
import { VacancyService } from './vacancy.service';
import { VacancyController } from './vacancy.controller';
import { VacancyListeners } from './listeners/vacancy.listeners';

@Module({
  controllers: [VacancyController],
  providers: [VacancyService, VacancyListeners],
  exports: [VacancyService],
})
export class VacancyModule {}
