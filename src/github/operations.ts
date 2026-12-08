import { getOctokitClient } from './client.js';
import {
    createCommitSchema,
    createBranchSchema,
    addCommentToIssueSchema,
    closeIssueSchema,
    createIssueSchema,
    createRepositorySchema,
    listIssuesSchema,
    listRepositoriesSchema,
    listCommitsSchema,
    healthCheckSchema,
    validateInput,
} from '../schemas/github.schema.js';
import {
    GitHubAPIError,
    NetworkError,
    ValidationError,
} from '../errors/customErrors.js';
import { classifyGitHubError } from '../errors/errorHandler.js';
import {
    CommitResult,
    CommitSummary,
    IssueSummary,
    RepositorySummary,
} from '../types/github.types.js';
import { logger } from '../utils/logger.js';
import { waitForGitHubRateLimit } from '../utils/rateLimiter.js';

export interface RetryOptions {
    maxRetries?: number;
    baseDelayMs?: number;
}

const MAX_WAIT_FOR_RATE_LIMIT_SECONDS = 15;

let cachedAuthenticatedOwner: string | null = null;
const REPOSITORY_CACHE_TTL_MS = 5 * 60 * 1000;
const repositoryCache = new Map<string, { expiresAt: number; data: RepositorySummary[] }>();

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Limpia la caché en memoria del usuario autenticado (útil en tests unitarios).
 */
export function clearOwnerCache(): void {
    cachedAuthenticatedOwner = null;
}

export function clearRepositoryCache(): void {
    repositoryCache.clear();
}

/**
 * Comprueba que el servidor puede conectarse a GitHub con las credenciales actuales.
 */
export async function healthCheck(rawInput: unknown = {}): Promise<{
    status: 'ok';
    authenticatedAs: string;
    checkedAt: string;
}> {
    validateInput(healthCheckSchema, rawInput);

    const octokit = getOctokitClient();
    const response = await withRetry(
        () => octokit.rest.users.getAuthenticated(),
        { resource: 'La verificación de conexión con GitHub' },
        { maxRetries: 1, baseDelayMs: 500 }
    );

    return {
        status: 'ok',
        authenticatedAs: response.data.login,
        checkedAt: new Date().toISOString(),
    };
}

/**
 * Ejecuta una operación contra GitHub aplicando clasificación de errores y
 * Exponential Backoff únicamente ante fallos transitorios o rate limits breves.
 */
export async function withRetry<T>(
    operation: () => Promise<T>,
    context?: { repo?: string; resource?: string },
    options?: RetryOptions
): Promise<T> {
    const maxRetries = options?.maxRetries ?? 2;
    const baseDelayMs = options?.baseDelayMs ?? 1000;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            await waitForGitHubRateLimit();
            return await operation();
        } catch (rawError) {
            const classified = classifyGitHubError(rawError, context);
            const isLastAttempt = attempt === maxRetries;

            const isTransientNetwork = classified instanceof NetworkError;
            const isServerFailure =
                classified instanceof GitHubAPIError &&
                classified.statusCode >= 500;
            const isRateLimit =
                classified instanceof GitHubAPIError &&
                classified.isRateLimit;

            // Si el rate limit exige esperar demasiado tiempo (ej. cuota horaria agotada),
            // cortamos rápido para no bloquear la sesión del cliente MCP y avisamos al usuario.
            if (
                isRateLimit &&
                classified instanceof GitHubAPIError &&
                classified.retryAfterSeconds !== undefined &&
                classified.retryAfterSeconds >
                MAX_WAIT_FOR_RATE_LIMIT_SECONDS
            ) {
                logger.warn(
                    'Rate limit prolongado detectado; se cancela el reintento para informar al usuario.',
                    {
                        retryAfterSeconds:
                            classified.retryAfterSeconds,
                    }
                );
                throw classified;
            }

            const shouldRetry =
                !isLastAttempt &&
                (isTransientNetwork || isServerFailure || isRateLimit);

            if (!shouldRetry) {
                throw classified;
            }

            const exponentialDelayMs =
                baseDelayMs * Math.pow(2, attempt);
            const headerDelayMs =
                isRateLimit &&
                    classified instanceof GitHubAPIError &&
                    classified.retryAfterSeconds !== undefined
                    ? classified.retryAfterSeconds * 1000
                    : 0;

            const waitMs = Math.max(
                exponentialDelayMs,
                headerDelayMs
            );

            logger.warn(
                `Intento ${attempt + 1}/${maxRetries + 1} falló. Reintentando con backoff en ${waitMs}ms...`,
                { reason: classified.message }
            );

            await sleep(waitMs);
        }
    }

    throw new GitHubAPIError(
        'No se pudo completar la operación tras varios intentos.',
        500
    );
}

/**
 * Obtiene el nombre del usuario autenticado (y lo guarda en memoria para ahorrar cuota de API)
 * cuando el usuario no especifica explícitamente el parámetro `owner`.
 */
async function resolveOwner(
    explicitOwner?: string
): Promise<string> {
    if (explicitOwner) {
        return explicitOwner;
    }

    if (cachedAuthenticatedOwner) {
        return cachedAuthenticatedOwner;
    }

    const octokit = getOctokitClient();
    const response = await withRetry(
        () => octokit.rest.users.getAuthenticated(),
        { resource: 'El perfil del usuario autenticado' }
    );

    cachedAuthenticatedOwner = response.data.login;
    logger.debug(
        'Usuario autenticado resuelto y almacenado en caché',
        { owner: cachedAuthenticatedOwner }
    );

    return cachedAuthenticatedOwner;
}

// 1. Crear repositorio
export async function createRepository(
    rawInput: unknown
): Promise<RepositorySummary> {
    const input = validateInput(createRepositorySchema, rawInput);
    const octokit = getOctokitClient();

    logger.info('Ejecutando create_repository', {
        name: input.name,
        private: input.private,
    });

    const response = await withRetry(
        () =>
            octokit.rest.repos.createForAuthenticatedUser({
                name: input.name,
                description: input.description,
                private: input.private,
                auto_init: input.autoInit,
            }),
        { repo: input.name }
    );

    const repo = response.data;
    clearRepositoryCache();
    return {
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description ?? '',
        private: repo.private,
        htmlUrl: repo.html_url,
        defaultBranch: repo.default_branch,
    };
}

// 2. Listar repositorios del usuario autenticado
export async function listRepositories(
    rawInput: unknown = {}
): Promise<RepositorySummary[]> {
    const input = validateInput(listRepositoriesSchema, rawInput);
    const octokit = getOctokitClient();
    const cacheKey = `${input.visibility}:${input.perPage}`;
    const cached = repositoryCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        logger.debug('Cache hit al listar repositorios', { cacheKey });
        return cached.data.map((repo) => ({ ...repo }));
    }

    logger.info('Ejecutando list_repositories', {
        visibility: input.visibility,
        perPage: input.perPage,
    });

    const response = await withRetry(
        () =>
            octokit.rest.repos.listForAuthenticatedUser({
                visibility: input.visibility,
                per_page: input.perPage,
                sort: 'updated',
                direction: 'desc',
            }),
        { resource: 'El listado de repositorios' }
    );

    const repositories = response.data.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description ?? '',
        private: repo.private,
        htmlUrl: repo.html_url,
        defaultBranch: repo.default_branch,
    }));
    repositoryCache.set(cacheKey, {
        expiresAt: Date.now() + REPOSITORY_CACHE_TTL_MS,
        data: repositories,
    });
    return repositories.map((repo) => ({ ...repo }));
}

export async function createBranch(rawInput: unknown): Promise<{ name: string; sha: string; htmlUrl: string }> {
    const input = validateInput(createBranchSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);
    const repoResponse = await withRetry(
        () => octokit.rest.repos.get({ owner, repo: input.repo }),
        { repo: `${owner}/${input.repo}` }
    );
    const sourceBranch = input.fromBranch ?? repoResponse.data.default_branch;
    const sourceRef = await withRetry(
        () => octokit.rest.git.getRef({ owner, repo: input.repo, ref: `heads/${sourceBranch}` }),
        { repo: `${owner}/${input.repo}` }
    );
    const created = await withRetry(
        () => octokit.rest.git.createRef({ owner, repo: input.repo, ref: `refs/heads/${input.branch}`, sha: sourceRef.data.object.sha }),
        { repo: `${owner}/${input.repo}` }
    );
    return { name: input.branch, sha: created.data.object.sha, htmlUrl: `https://github.com/${owner}/${input.repo}/tree/${input.branch}` };
}

export async function listCommits(rawInput: unknown): Promise<CommitSummary[]> {
    const input = validateInput(listCommitsSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);
    const response = await withRetry(
        () => octokit.rest.repos.listCommits({ owner, repo: input.repo, per_page: input.perPage }),
        { repo: `${owner}/${input.repo}` }
    );
    return response.data.map((commit) => ({
        sha: commit.sha,
        message: commit.commit.message,
        author: commit.author?.login ?? commit.commit.author?.name ?? 'desconocido',
        date: commit.commit.author?.date ?? '',
        htmlUrl: commit.html_url,
    }));
}

export async function addCommentToIssue(rawInput: unknown): Promise<{ issueNumber: number; htmlUrl: string }> {
    const input = validateInput(addCommentToIssueSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);
    const response = await withRetry(
        () => octokit.rest.issues.createComment({ owner, repo: input.repo, issue_number: input.issueNumber, body: input.body }),
        { repo: `${owner}/${input.repo}` }
    );
    return { issueNumber: input.issueNumber, htmlUrl: response.data.html_url };
}

export async function closeIssue(rawInput: unknown): Promise<{ issueNumber: number; state: string; htmlUrl: string }> {
    const input = validateInput(closeIssueSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);
    const response = await withRetry(
        () => octokit.rest.issues.update({ owner, repo: input.repo, issue_number: input.issueNumber, state: 'closed' }),
        { repo: `${owner}/${input.repo}` }
    );
    return { issueNumber: response.data.number, state: response.data.state, htmlUrl: response.data.html_url };
}

// 3. Crear un issue en un repositorio
export async function createIssue(
    rawInput: unknown
): Promise<IssueSummary> {
    const input = validateInput(createIssueSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);

    logger.info('Ejecutando create_issue', {
        owner,
        repo: input.repo,
        title: input.title,
    });

    const response = await withRetry(
        () =>
            octokit.rest.issues.create({
                owner,
                repo: input.repo,
                title: input.title,
                body: input.body,
            }),
        { repo: `${owner}/${input.repo}` }
    );

    const issue = response.data;
    return {
        number: issue.number,
        title: issue.title,
        state: issue.state,
        htmlUrl: issue.html_url,
        createdAt: issue.created_at,
        author: issue.user?.login ?? owner,
    };
}

// 4. Listar issues abiertos de un repositorio
export async function listIssues(
    rawInput: unknown
): Promise<IssueSummary[]> {
    const input = validateInput(listIssuesSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);

    logger.info('Ejecutando list_issues', {
        owner,
        repo: input.repo,
        perPage: input.perPage,
    });

    const response = await withRetry(
        () =>
            octokit.rest.issues.listForRepo({
                owner,
                repo: input.repo,
                state: 'open',
                per_page: input.perPage,
            }),
        { repo: `${owner}/${input.repo}` }
    );

    // En la REST API de GitHub, el endpoint /issues devuelve también Pull Requests.
    // Filtramos aquellos objetos que tengan `pull_request` para entregar solo issues reales.
    return response.data
        .filter((item) => !item.pull_request)
        .map((issue) => ({
            number: issue.number,
            title: issue.title,
            state: issue.state,
            htmlUrl: issue.html_url,
            createdAt: issue.created_at,
            author: issue.user?.login ?? 'desconocido',
        }));
}

// 5. Crear o actualizar un archivo mediante un commit
export async function createCommit(
    rawInput: unknown
): Promise<CommitResult> {
    const input = validateInput(createCommitSchema, rawInput);
    const octokit = getOctokitClient();
    const owner = await resolveOwner(input.owner);
    const fullRepoName = `${owner}/${input.repo}`;

    logger.info('Ejecutando create_commit', {
        repo: fullRepoName,
        path: input.path,
        branch: input.branch ?? 'default',
    });

    // Paso 1: Consultar si el archivo ya existe para obtener su SHA actual.
    // GitHub exige enviar el SHA del blob previo para actualizar un archivo (control de concurrencia).
    let existingSha: string | undefined;

    try {
        const existingContent = await withRetry(
            () =>
                octokit.rest.repos.getContent({
                    owner,
                    repo: input.repo,
                    path: input.path,
                    ...(input.branch
                        ? { ref: input.branch }
                        : {}),
                }),
            { repo: fullRepoName }
        );

        if (
            Array.isArray(existingContent.data) ||
            existingContent.data.type !== 'file'
        ) {
            throw new ValidationError(
                `La ruta "${input.path}" apunta a un directorio en el repositorio y no a un archivo.`
            );
        }

        existingSha = existingContent.data.sha;
        logger.debug(
            'Archivo existente detectado; se actualizará usando su SHA actual',
            {
                path: input.path,
                sha: existingSha,
            }
        );
    } catch (error) {
        // Si el error es un 404, significa que el archivo aún no existe (o que el repo no existe,
        // lo cual se capturará limpiamente en el paso siguiente).
        if (
            error instanceof GitHubAPIError &&
            error.statusCode === 404
        ) {
            existingSha = undefined;
        } else {
            throw error;
        }
    }

    // Paso 2: Codificar el contenido en Base64 según exige la API de GitHub
    const base64Content = Buffer.from(
        input.content,
        'utf-8'
    ).toString('base64');

    // Paso 3: Crear o sobrescribir el archivo mediante un commit
    const commitResponse = await withRetry(
        () =>
            octokit.rest.repos.createOrUpdateFileContents({
                owner,
                repo: input.repo,
                path: input.path,
                message: input.message,
                content: base64Content,
                ...(existingSha ? { sha: existingSha } : {}),
                ...(input.branch
                    ? { branch: input.branch }
                    : {}),
            }),
        { repo: fullRepoName }
    );

    return {
        path: input.path,
        commitSha: commitResponse.data.commit.sha ?? '',
        commitMessage:
            commitResponse.data.commit.message ?? input.message,
        htmlUrl:
            commitResponse.data.commit.html_url ??
            commitResponse.data.content?.html_url ??
            '',
        action: existingSha ? 'updated' : 'created',
    };
}
