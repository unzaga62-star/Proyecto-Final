export class AppError extends Error {
    public readonly code: string;

    constructor(message: string, code: string) {
        super(message);
        this.name = this.constructor.name;
        this.code = code;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class ValidationError extends AppError {
    public readonly details: string[];

    constructor(message: string, details: string[] = []) {
        super(message, 'VALIDATION_ERROR');
        this.details = details;
    }
}

export class AuthenticationError extends AppError {
    public readonly statusCode: number;

    constructor(
        message = 'Error de autenticación con GitHub. Verifica que tu GITHUB_TOKEN sea válido y tenga los permisos (scopes) necesarios.',
        statusCode = 401
    ) {
        super(message, 'AUTHENTICATION_ERROR');
        this.statusCode = statusCode;
    }
}

export class GitHubAPIError extends AppError {
    public readonly statusCode: number;
    public readonly isRateLimit: boolean;
    public readonly retryAfterSeconds?: number;

    constructor(
        message: string,
        statusCode: number,
        options?: { isRateLimit?: boolean; retryAfterSeconds?: number }
    ) {
        super(message, 'GITHUB_API_ERROR');
        this.statusCode = statusCode;
        this.isRateLimit = options?.isRateLimit ?? false;
        this.retryAfterSeconds = options?.retryAfterSeconds;
    }
}

export class NetworkError extends AppError {
    constructor(
        message = 'No se pudo conectar con los servidores de GitHub. Verifica tu conexión a internet e intenta nuevamente.'
    ) {
        super(message, 'NETWORK_ERROR');
    }
}