import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
export declare class SlowQueryInterceptor implements NestInterceptor {
    private readonly logger;
    intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown>;
}
