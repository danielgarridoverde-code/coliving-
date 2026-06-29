import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { DatabaseError } from 'pg';
import type { Response } from 'express';

const PG_CODE_TO_HTTP: Record<string, { status: number; message: string }> = {
  '23505': { status: HttpStatus.CONFLICT, message: 'Duplicate entry — resource already exists' },
  '23503': { status: HttpStatus.CONFLICT, message: 'Referenced resource does not exist' },
  '23502': { status: HttpStatus.BAD_REQUEST, message: 'Required field is missing' },
  '23514': { status: HttpStatus.BAD_REQUEST, message: 'Value violates check constraint' },
  '22P02': { status: HttpStatus.BAD_REQUEST, message: 'Invalid parameter format' },
  '40P01': { status: HttpStatus.SERVICE_UNAVAILABLE, message: 'Deadlock detected — retry the request' },
  '40001': { status: HttpStatus.SERVICE_UNAVAILABLE, message: 'Serialization failure — retry the request' },
  '57014': { status: HttpStatus.REQUEST_TIMEOUT, message: 'Query cancelled — request took too long' },
  '42501': { status: HttpStatus.FORBIDDEN, message: 'Insufficient database privileges' },
};

@Catch(DatabaseError)
export class PostgresExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PostgresExceptionFilter.name);

  catch(error: DatabaseError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const mapped = error.code ? PG_CODE_TO_HTTP[error.code] : undefined;

    if (!mapped) {
      this.logger.error(`Unmapped DB error code=${error.code}: ${error.message}`);
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
      });
      return;
    }

    if (mapped.status >= 500) {
      this.logger.warn(`DB error code=${error.code}: ${error.message}`);
    }

    res.status(mapped.status).json({
      statusCode: mapped.status,
      message: mapped.message,
      ...(error.code === '23505' && error.detail ? { detail: error.detail } : {}),
    });
  }
}
