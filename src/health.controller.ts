import { Controller, Get } from '@nestjs/common';
import { Public } from './common/auth/roles.decorator';

/**
 * Healthcheck público para Railway. Fuera del prefijo `api/v1`, así NO pasa por
 * TenantMiddleware (que exige empresa) ni por los guards de rol. Responde 200 en
 * cuanto el puerto está abierto → Railway detecta la app como sana y promueve el
 * deploy de forma determinista (antes marcaba "Deploy failed" porque las
 * migraciones corren antes de listen y el probe hacía timeout).
 */
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return { status: 'ok', ts: new Date().toISOString() };
  }
}
