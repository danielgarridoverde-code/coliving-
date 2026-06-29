import { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { DatabaseError } from 'pg';
export declare class PostgresExceptionFilter implements ExceptionFilter {
    private readonly logger;
    catch(error: DatabaseError, host: ArgumentsHost): void;
}
