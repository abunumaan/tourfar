"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
let JwtAuthGuard = class JwtAuthGuard {
    jwt;
    constructor(jwt) {
        this.jwt = jwt;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authorization = request.headers?.authorization;
        let token;
        // Existing Bearer-token clients remain supported.
        if (typeof authorization === 'string') {
            const parts = authorization.split(' ');
            if (parts.length === 2 &&
                parts[0] === 'Bearer' &&
                parts[1]) {
                token = parts[1];
            }
        }
        // Otherwise, use the HttpOnly session cookie.
        if (!token) {
            const cookieHeader = request.headers?.cookie;
            if (typeof cookieHeader === 'string') {
                const sessionCookie = cookieHeader
                    .split(';')
                    .map((item) => item.trim())
                    .find((item) => item.startsWith('iqa_session='));
                if (sessionCookie) {
                    token = decodeURIComponent(sessionCookie.substring('iqa_session='.length));
                }
            }
        }
        if (!token) {
            throw new common_1.UnauthorizedException('Authentication required');
        }
        try {
            request.user = await this.jwt.verifyAsync(token);
            return true;
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired token');
        }
    }
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [jwt_1.JwtService])
], JwtAuthGuard);
//# sourceMappingURL=jwt-auth.guard.js.map