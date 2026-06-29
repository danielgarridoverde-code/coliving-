import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

const SLOW_THRESHOLD_MS = 500;

@Injectable()
export class SlowQueryInterceptor implements NestInterceptor {
  private readonly logger = new Logger('SlowQuery');

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<{ method: string; url: string }>();
    const start = Date.now();
    return next.handle().pipe(
      tap(() => {
        const elapsed = Date.now() - start;
        if (elapsed >= SLOW_THRESHOLD_MS) {
          this.logger.warn(`SLOW ${req.method} ${req.url} — ${elapsed}ms`);
        }
      }),
    );
  }
}
