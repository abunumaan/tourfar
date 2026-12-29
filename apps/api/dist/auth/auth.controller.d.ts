import { AuthService } from './auth.service';
import { LoginDto } from './auth.dto';
export declare class AuthController {
    private readonly auth;
    constructor(auth: AuthService);
    login(dto: LoginDto, response: any): Promise<{
        accessToken: string;
        tokenType: string;
        expiresIn: string;
        user: {
            id: string;
            username: string;
            email: string | null;
            role: import("@prisma/client").$Enums.UserRole;
        };
    }>;
    getCurrentUser(request: any): {
        user: {
            id: any;
            username: any;
            role: any;
        };
    };
    logout(response: any): {
        message: string;
    };
}
