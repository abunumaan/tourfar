"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const production = process.env.NODE_ENV === 'production';
    const origins = (process.env.WEB_ORIGIN ?? (production ? '' : 'http://localhost:3000'))
        .split(',').map((value) => value.trim()).filter(Boolean);
    if (production && origins.length === 0) {
        throw new Error('WEB_ORIGIN must contain the exact trusted web origin(s) in production');
    }
    if (production && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
        throw new Error('JWT_SECRET must be at least 32 characters in production');
    }
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { cors: false });
    app.setGlobalPrefix('api/v1');
    app.enableCors({
        origin: (origin, callback) => {
            // Permit non-browser service calls without an Origin header; browser origins are allow-listed.
            if (!origin || origins.includes(origin))
                return callback(null, true);
            return callback(new Error('Origin is not allowed by CORS'), false);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    });
    app.use((_req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        res.setHeader('Cache-Control', 'no-store');
        next();
    });
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.enableShutdownHooks();
    await app.listen(Number(process.env.API_PORT ?? 4000), '0.0.0.0');
}
bootstrap().catch((error) => {
    // Fail closed: do not start a partially configured production API.
    process.stderr.write(`IQA API startup failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
});
//# sourceMappingURL=main.js.map