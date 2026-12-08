import {
    AuthenticationError,
    GitHubAPIError,
    NetworkError,
    ValidationError,
} from './customErrors.js';
import { logger } from '../utils/logger.js';

interface OctokitLikeError {
    status?: number;
    message?: string;
    response?: {
        headers?: Record<string, string | number | undefined>;
        data?: {
            message?: string;
            errors?: Array<{ message?: string }>;
        };
    };
}

/**
 * Convierte errores crudos (ej. de Octokit o fetch) en nuestras clases tipadas
 * con mensajes en lenguaje natural listos para el usuario.
 */
export function classifyGitHubError(
    error: unknown,
    context?: { repo?: string; resource?: string }
): Error {
    if (
        error instanceof ValidationError ||
        error instanceof AuthenticationError ||
        error instanceof GitHubAPIError ||
        error instanceof NetworkError
    ) {
        return error;
    }

    const err = error as OctokitLikeError;
    const status = err?.status;
    const headers = err?.response?.headers ?? {};
    const apiMessage = err?.response?.data?.message ?? err?.message ?? '';

    // Errores de red (sin respuesta HTTP)
    if (!status) {
        const isNetworkIssue =
            /fetch failed|network|econnrefused|enotfound|etimedout/i.test(apiMessage);
        if (isNetworkIssue) {
            return new NetworkError();
        }
        return new GitHubAPIError(
            'Ocurrió un error inesperado al procesar la operación con GitHub.',
            500
        );
    }

    // 401: Token inválido o expirado
    if (status === 401) {
        return new AuthenticationError(
            'Credenciales inválidas: el token de GitHub es incorrecto o ha expirado. Revisa la variable GITHUB_TOKEN.'
        );
    }

    // 403 o 429: Rate limit o falta de scopes en el token
    if (status === 403 || status === 429) {
        const remaining = headers['x-ratelimit-remaining'];
        const isRateLimit =
            status === 429 ||
            remaining === '0' ||
            remaining === 0 ||
            /rate limit/i.test(apiMessage);

        if (isRateLimit) {
            const retryAfterHeader = headers['retry-after'];
            const resetHeader = headers['x-ratelimit-reset'];
            let retryAfterSeconds: number | undefined;

            if (retryAfterHeader !== undefined) {
                retryAfterSeconds = Number(retryAfterHeader);
            } else if (resetHeader !== undefined) {
                const diff = Number(resetHeader) - Math.floor(Date.now() / 1000);
                retryAfterSeconds = diff > 0 ? diff : 60;
            }

            const waitHint = retryAfterSeconds
                ? ` Intenta nuevamente en aproximadamente ${retryAfterSeconds} segundos.`
                : ' Espera unos minutos antes de volver a intentar.';

            return new GitHubAPIError(
                `Se alcanzó el límite de peticiones de la API de GitHub (rate limit).${waitHint}`,
                status,
                { isRateLimit: true, retryAfterSeconds }
            );
        }

        return new AuthenticationError(
            'No tienes permisos suficientes para realizar esta acción en GitHub. Verifica que tu token tenga los scopes "repo" y "user" habilitados.',
            403
        );
    }

    // 404: Recurso o repositorio no encontrado
    if (status === 404) {
        if (context?.repo) {
            return new GitHubAPIError(
                `El repositorio ${context.repo} no fue encontrado. Verifica el nombre e intenta de nuevo.`,
                404
            );
        }
        const target = context?.resource ?? 'El recurso solicitado';
        return new GitHubAPIError(
            `${target} no fue encontrado en GitHub. Verifica los datos e intenta de nuevo.`,
            404
        );
    }

    // 422: Error de validación del lado de GitHub (ej. el repositorio ya existe)
    if (status === 422) {
        const detail = err?.response?.data?.errors?.[0]?.message ?? apiMessage;
        if (/name already exists/i.test(detail)) {
            const repoLabel = context?.repo ? `"${context.repo}" ` : '';
            return new GitHubAPIError(
                `Ya existe un repositorio con el nombre ${repoLabel}en tu cuenta de GitHub. Elige otro nombre.`,
                422
            );
        }
        return new GitHubAPIError(
            `GitHub rechazó la operación porque los datos no son válidos: ${detail}`,
            422
        );
    }

    return new GitHubAPIError(
        `Error de la API de GitHub (código ${status}): no se pudo completar la operación.`,
        status
    );
}

/**
 * Formatea cualquier error para devolverlo de forma segura al cliente MCP.
 */
export function formatErrorMessage(error: unknown): string {
    if (error instanceof ValidationError) {
        logger.warn('Validación fallida en parámetros del tool', {
            details: error.details,
        });
        return error.details.length > 0
            ? `Datos de entrada inválidos: ${error.details.join(' | ')}`
            : error.message;
    }

    if (
        error instanceof AuthenticationError ||
        error instanceof GitHubAPIError ||
        error instanceof NetworkError
    ) {
        logger.error(`Error controlado [${error.code}]`, { message: error.message });
        return error.message;
    }

    const fallbackMessage =
        error instanceof Error ? error.message : 'Error desconocido';
    logger.error('Error no clasificado en el servidor', { error: fallbackMessage });

    return 'Ocurrió un error interno inesperado al ejecutar la herramienta. Revisa los logs del servidor para más detalles.';
}