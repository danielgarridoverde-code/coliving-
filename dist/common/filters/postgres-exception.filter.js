"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var PostgresExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostgresExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const PG_CODE_TO_HTTP = {
    '23505': { status: common_1.HttpStatus.CONFLICT, message: 'Duplicate entry — resource already exists' },
    '23503': { status: common_1.HttpStatus.CONFLICT, message: 'Referenced resource does not exist' },
    '23502': { status: common_1.HttpStatus.BAD_REQUEST, message: 'Required field is missing' },
    '23514': { status: common_1.HttpStatus.BAD_REQUEST, message: 'Value violates check constraint' },
    '22P02': { status: common_1.HttpStatus.BAD_REQUEST, message: 'Invalid parameter format' },
    '40P01': { status: common_1.HttpStatus.SERVICE_UNAVAILABLE, message: 'Deadlock detected — retry the request' },
    '40001': { status: common_1.HttpStatus.SERVICE_UNAVAILABLE, message: 'Serialization failure — retry the request' },
    '57014': { status: common_1.HttpStatus.REQUEST_TIMEOUT, message: 'Query cancelled — request took too long' },
    '42501': { status: common_1.HttpStatus.FORBIDDEN, message: 'Insufficient database privileges' },
};
let PostgresExceptionFilter = PostgresExceptionFilter_1 = class PostgresExceptionFilter {
    constructor() {
        this.logger = new common_1.Logger(PostgresExceptionFilter_1.name);
    }
    catch(error, host) {
        const res = host.switchToHttp().getResponse();
        const mapped = error.code ? PG_CODE_TO_HTTP[error.code] : undefined;
        if (!mapped) {
            this.logger.error(`Unmapped DB error code=${error.code}: ${error.message}`);
            res.status(common_1.HttpStatus.INTERNAL_SERVER_ERROR).json({
                statusCode: common_1.HttpStatus.INTERNAL_SERVER_ERROR,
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
};
exports.PostgresExceptionFilter = PostgresExceptionFilter;
exports.PostgresExceptionFilter = PostgresExceptionFilter = PostgresExceptionFilter_1 = __decorate([
    (0, common_1.Catch)(pg_1.DatabaseError)
], PostgresExceptionFilter);
//# sourceMappingURL=postgres-exception.filter.js.map