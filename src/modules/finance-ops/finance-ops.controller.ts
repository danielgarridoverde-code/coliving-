import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { FinanceOpsService } from './finance-ops.service';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class FinanceOpsController {
  constructor(private readonly finance: FinanceOpsService) {}

  @Roles('ADMIN')
  @Post('payment-obligations')
  createObligation(
    @Body() dto: { contract_id: string; due_date: string; amount_due: number; description?: string },
  ) {
    return this.finance.createObligation(dto);
  }

  @Roles('ADMIN')
  @Post('payment-obligations/generate-monthly')
  generateMonthly(@Body() dto: { due_date: string; description?: string }) {
    return this.finance.generateMonthlyObligations(dto.due_date, dto.description);
  }

  @Roles('ADMIN')
  @Get('payment-obligations')
  listObligations(
    @Query('contract_id') contractId?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.finance.listObligations(contractId, status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  @Roles('ADMIN')
  @Get('payments')
  listPayments(
    @Query('contract_id') contractId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.finance.listPayments(contractId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  @Roles('ADMIN')
  @Post('payments')
  recordPayment(@Body() dto: RecordPaymentDto) {
    return this.finance.recordPayment(dto);
  }

  @Roles('RESIDENT')
  @Post('payments/self-report')
  selfReportPayment(@Body() dto: { obligation_id: string; method: string; reference?: string }) {
    return this.finance.selfReportPayment(dto);
  }

  @Roles('ADMIN', 'OWNER', 'RESIDENT')
  @Get('payments/:id/receipt')
  async getReceipt(@Param('id') id: string, @Res() res: Response) {
    const html = await this.finance.getPaymentReceipt(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="recibo-${id.slice(0,8)}.html"`);
    res.send(html);
  }

  @Roles('ADMIN', 'OWNER')
  @Patch('payments/:id/confirm')
  confirmPayment(@Param('id') id: string) {
    return this.finance.confirmPayment(id);
  }

  @Roles('ADMIN')
  @Post('expenses')
  createExpense(@Body() dto: CreateExpenseDto) {
    return this.finance.createExpense(dto);
  }

  @Roles('ADMIN')
  @Get('expenses')
  listExpenses(
    @Query('property_id') propertyId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.finance.listExpenses(propertyId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  @Roles('ADMIN')
  @Patch('payments/:id')
  updatePayment(@Param('id') id: string, @Body() dto: { amount?: number; payment_date?: string; method?: string }) {
    return this.finance.updatePayment(id, dto);
  }

  @Roles('ADMIN')
  @Delete('payments/:id')
  deletePayment(@Param('id') id: string) {
    return this.finance.deletePayment(id);
  }

  @Roles('ADMIN')
  @Patch('expenses/:id')
  updateExpense(@Param('id') id: string, @Body() dto: { vendor?: string; amount?: number; category?: string; expense_date?: string }) {
    return this.finance.updateExpense(id, dto);
  }

  @Roles('ADMIN')
  @Delete('expenses/:id')
  deleteExpense(@Param('id') id: string) {
    return this.finance.deleteExpense(id);
  }

  @Roles('ADMIN')
  @Get('deposits')
  listDeposits(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.finance.listDeposits(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  @Roles('ADMIN')
  @Get('contracts/:contractId/deposit')
  getDeposit(@Param('contractId') contractId: string) {
    return this.finance.getDeposit(contractId);
  }

  @Roles('ADMIN')
  @Patch('contracts/:contractId/deposit/settle')
  settleDeposit(@Param('contractId') contractId: string, @Body('returned_amount') returnedAmount: number) {
    return this.finance.settleDeposit(contractId, returnedAmount);
  }

  // ─── Deposit deductions & settlement ──────────────────────────────────────

  @Roles('ADMIN', 'OWNER')
  @Get('deposits/:id/statement')
  getDepositStatement(@Param('id') id: string) {
    return this.finance.getDepositStatement(id);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('deposits/:id/deductions')
  listDeductions(@Param('id') id: string) {
    return this.finance.listDepositDeductions(id);
  }

  @Roles('ADMIN', 'OWNER')
  @Post('deposits/:id/deductions')
  addDeduction(
    @Param('id') id: string,
    @Body() dto: { description: string; category: string; amount: number },
  ) {
    return this.finance.addDepositDeduction(id, dto);
  }

  @Roles('ADMIN', 'OWNER')
  @Patch('deposits/:depositId/deductions/:deductionId/remove')
  removeDeduction(@Param('depositId') depositId: string, @Param('deductionId') deductionId: string) {
    return this.finance.removeDepositDeduction(depositId, deductionId);
  }

  @Roles('ADMIN', 'OWNER')
  @Post('deposits/:id/send-statement')
  sendStatement(@Param('id') id: string) {
    return this.finance.sendDepositStatement(id);
  }

  @Roles('RESIDENT')
  @Get('deposits/me')
  getMyDeposit() {
    return this.finance.getMyDeposit();
  }

  @Post('deposits/:id/acknowledge')
  acknowledgeDeposit(@Param('id') id: string, @Body() dto: { full_name: string }) {
    return this.finance.acknowledgeDeposit(id, dto);
  }

  @Roles('ADMIN')
  @Get('penalties')
  listPenalties(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.finance.listPenalties(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }
}
