import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    createCommit,
    createIssue,
    createRepository,
    listIssues,
    listRepositories,
    clearOwnerCache,
    clearRepositoryCache,
    createBranch,
    listCommits,
    addCommentToIssue,
    closeIssue,
} from '../src/github/operations.js';
import { getOctokitClient } from '../src/github/client.js';
import {
    AuthenticationError,
    GitHubAPIError,
} from '../src/errors/customErrors.js';

vi.mock('../src/github/client.js', () => ({
    getOctokitClient: vi.fn(),
}));

function makeHttpError(
    status: number,
    message: string,
    extra: Record<string, unknown> = {}
): Error {
    return Object.assign(new Error(message), { status, ...extra });
}

type MockOctokit = {
    rest: {
        users: {
            getAuthenticated: ReturnType<typeof vi.fn>;
        };
        repos: {
            createForAuthenticatedUser: ReturnType<typeof vi.fn>;
            listForAuthenticatedUser: ReturnType<typeof vi.fn>;
            get: ReturnType<typeof vi.fn>;
            getContent: ReturnType<typeof vi.fn>;
            createOrUpdateFileContents: ReturnType<typeof vi.fn>;
            listCommits: ReturnType<typeof vi.fn>;
        };
        git: { getRef: ReturnType<typeof vi.fn>; createRef: ReturnType<typeof vi.fn> };
        issues: {
            create: ReturnType<typeof vi.fn>;
            listForRepo: ReturnType<typeof vi.fn>;
            createComment: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
        };
    };
};

function createMockOctokit(): MockOctokit {
    return {
        rest: {
            users: {
                getAuthenticated: vi.fn().mockResolvedValue({
                    data: { login: 'octocat-test' },
                }),
            },
            repos: {
                createForAuthenticatedUser: vi.fn(),
                listForAuthenticatedUser: vi.fn(),
                get: vi.fn(),
                getContent: vi.fn(),
                createOrUpdateFileContents: vi.fn(),
                listCommits: vi.fn(),
            },
            git: { getRef: vi.fn(), createRef: vi.fn() },
            issues: {
                create: vi.fn(),
                listForRepo: vi.fn(),
                createComment: vi.fn(),
                update: vi.fn(),
            },
        },
    };
}

describe('Operaciones de GitHub con Octokit mockeado', () => {
    let octokit: MockOctokit;

    beforeEach(() => {
        vi.clearAllMocks();
        clearOwnerCache();
        clearRepositoryCache();

        octokit = createMockOctokit();
        vi.mocked(getOctokitClient).mockReturnValue(octokit as never);
    });

    it('crea un repositorio y devuelve el resumen esperado', async () => {
        octokit.rest.repos.createForAuthenticatedUser.mockResolvedValue({
            data: {
                name: 'nuevo-repo',
                full_name: 'octocat-test/nuevo-repo',
                description: 'Repo de prueba',
                private: false,
                html_url: 'https://github.com/octocat-test/nuevo-repo',
                default_branch: 'main',
            },
        });

        const result = await createRepository({
            name: 'nuevo-repo',
            description: 'Repo de prueba',
            private: false,
            autoInit: true,
        });

        expect(result.fullName).toBe('octocat-test/nuevo-repo');
        expect(result.defaultBranch).toBe('main');
        expect(
            octokit.rest.repos.createForAuthenticatedUser
        ).toHaveBeenCalledTimes(1);
    });

    it('lista repositorios y mapea correctamente los campos de dominio', async () => {
        octokit.rest.repos.listForAuthenticatedUser.mockResolvedValue({
            data: [
                {
                    name: 'api-demo',
                    full_name: 'octocat-test/api-demo',
                    description: null,
                    private: true,
                    html_url: 'https://github.com/octocat-test/api-demo',
                    default_branch: 'main',
                },
            ],
        });

        const repos = await listRepositories({
            visibility: 'all',
            perPage: 30,
        });

        expect(repos).toHaveLength(1);
        expect(repos[0]).toEqual({
            name: 'api-demo',
            fullName: 'octocat-test/api-demo',
            description: '',
            private: true,
            htmlUrl: 'https://github.com/octocat-test/api-demo',
            defaultBranch: 'main',
        });
    });

    it('crea un issue resolviendo automáticamente el owner autenticado', async () => {
        octokit.rest.issues.create.mockResolvedValue({
            data: {
                number: 42,
                title: 'Corregir validación',
                state: 'open',
                html_url:
                    'https://github.com/octocat-test/api-demo/issues/42',
                created_at: '2026-12-01T10:00:00Z',
                user: { login: 'octocat-test' },
            },
        });

        const issue = await createIssue({
            repo: 'api-demo',
            title: 'Corregir validación',
            body: 'Detalle del issue',
        });

        expect(issue.number).toBe(42);
        expect(issue.author).toBe('octocat-test');
        expect(octokit.rest.issues.create).toHaveBeenCalledWith(
            expect.objectContaining({
                owner: 'octocat-test',
                repo: 'api-demo',
                title: 'Corregir validación',
            })
        );
    });

    it('lista issues abiertos excluyendo Pull Requests', async () => {
        octokit.rest.issues.listForRepo.mockResolvedValue({
            data: [
                {
                    number: 1,
                    title: 'Bug real',
                    state: 'open',
                    html_url:
                        'https://github.com/octocat-test/api-demo/issues/1',
                    created_at: '2026-12-01T11:00:00Z',
                    user: { login: 'octocat-test' },
                },
                {
                    number: 2,
                    title: 'PR camuflado como issue',
                    state: 'open',
                    html_url:
                        'https://github.com/octocat-test/api-demo/pull/2',
                    created_at: '2026-12-01T12:00:00Z',
                    user: { login: 'colaborador' },
                    pull_request: {
                        url: 'https://api.github.com/repos/...',
                    },
                },
            ],
        });

        const issues = await listIssues({
            owner: 'octocat-test',
            repo: 'api-demo',
            perPage: 30,
        });

        expect(issues).toHaveLength(1);
        expect(issues[0].number).toBe(1);
        expect(issues[0].title).toBe('Bug real');
    });

    it('crea un commit en archivo nuevo y actualiza uno existente', async () => {
        octokit.rest.repos.getContent.mockRejectedValueOnce(
            makeHttpError(404, 'Not Found')
        );
        octokit.rest.repos.createOrUpdateFileContents.mockResolvedValueOnce({
            data: {
                content: { path: 'README.md' },
                commit: {
                    sha: 'sha-creado-1',
                    message: 'feat: crear README',
                    html_url:
                        'https://github.com/octocat-test/api-demo/commit/sha-creado-1',
                },
            },
        });

        const created = await createCommit({
            owner: 'octocat-test',
            repo: 'api-demo',
            path: 'README.md',
            content: '# Hola',
            message: 'feat: crear README',
        });

        expect(created.action).toBe('created');

        const createNewFileCall =
            octokit.rest.repos.createOrUpdateFileContents.mock.calls[0][0];
        expect(createNewFileCall).not.toHaveProperty('sha');

        octokit.rest.repos.getContent.mockResolvedValueOnce({
            data: {
                type: 'file',
                sha: 'sha-archivo-previo',
            },
        });
        octokit.rest.repos.createOrUpdateFileContents.mockResolvedValueOnce({
            data: {
                content: { path: 'README.md' },
                commit: {
                    sha: 'sha-actualizado-2',
                    message: 'docs: actualizar README',
                    html_url:
                        'https://github.com/octocat-test/api-demo/commit/sha-actualizado-2',
                },
            },
        });

        const updated = await createCommit({
            owner: 'octocat-test',
            repo: 'api-demo',
            path: 'README.md',
            content: '# Hola actualizado',
            message: 'docs: actualizar README',
        });

        expect(updated.action).toBe('updated');
        expect(
            octokit.rest.repos.createOrUpdateFileContents
        ).toHaveBeenLastCalledWith(
            expect.objectContaining({
                path: 'README.md',
                sha: 'sha-archivo-previo',
            })
        );
    });

    it('clasifica errores 401/403 de permisos como AuthenticationError sin reintentar', async () => {
        octokit.rest.repos.listForAuthenticatedUser.mockRejectedValue(
            makeHttpError(401, 'Bad credentials')
        );

        await expect(
            listRepositories({ visibility: 'all', perPage: 10 })
        ).rejects.toThrow(AuthenticationError);

        expect(
            octokit.rest.repos.listForAuthenticatedUser
        ).toHaveBeenCalledTimes(1);
    });

    it('clasifica errores 404 y 422 como GitHubAPIError', async () => {
        octokit.rest.issues.listForRepo.mockRejectedValueOnce(
            makeHttpError(404, 'Not Found')
        );

        await expect(
            listIssues({
                owner: 'octocat-test',
                repo: 'repo-inexistente',
                perPage: 10,
            })
        ).rejects.toThrow(GitHubAPIError);

        octokit.rest.issues.create.mockRejectedValueOnce(
            makeHttpError(422, 'Validation Failed')
        );

        await expect(
            createIssue({
                owner: 'octocat-test',
                repo: 'api-demo',
                title: 'Test',
            })
        ).rejects.toThrow(GitHubAPIError);
    });

    it('aplica reintentos ante rate limit (429)', async () => {
        vi.useFakeTimers();

        try {
            octokit.rest.repos.listForAuthenticatedUser.mockRejectedValue(
                makeHttpError(429, 'API rate limit exceeded', {
                    response: {
                        headers: {
                            'x-ratelimit-remaining': '0',
                        },
                    },
                })
            );

            const promise = listRepositories({
                visibility: 'all',
                perPage: 10,
            });
            promise.catch(() => { });

            await vi.runAllTimersAsync();

            await expect(promise).rejects.toMatchObject({
                name: 'GitHubAPIError',
                statusCode: 429,
                isRateLimit: true,
            });
        } finally {
            vi.useRealTimers();
        }
    });

    it('crea una rama desde la rama principal y devuelve el SHA', async () => {
        octokit.rest.repos.get.mockResolvedValue({ data: { default_branch: 'main' } });
        octokit.rest.git.getRef.mockResolvedValue({ data: { object: { sha: 'base-sha' } } });
        octokit.rest.git.createRef.mockResolvedValue({ data: { object: { sha: 'new-sha' } } });

        const result = await createBranch({ owner: 'octocat-test', repo: 'api-demo', branch: 'feature/login' });

        expect(result.sha).toBe('new-sha');
        expect(octokit.rest.git.createRef).toHaveBeenCalledWith(expect.objectContaining({ ref: 'refs/heads/feature/login', sha: 'base-sha' }));
    });

    it('lista commits y transforma sus campos a resumen de dominio', async () => {
        octokit.rest.repos.listCommits.mockResolvedValue({ data: [{ sha: 'abcdef123', commit: { message: 'feat: demo\n', author: { name: 'Ivo', date: '2026-12-01' } }, author: { login: 'ivo' }, html_url: 'https://github.com/x/y/commit/abcdef123' }] });
        const commits = await listCommits({ owner: 'octocat-test', repo: 'api-demo' });
        expect(commits[0]).toMatchObject({ sha: 'abcdef123', message: 'feat: demo\n', author: 'ivo' });
    });

    it('agrega comentario y cierra un issue', async () => {
        octokit.rest.issues.createComment.mockResolvedValue({ data: { html_url: 'https://github.com/x/y/issues/7#issuecomment-1' } });
        octokit.rest.issues.update.mockResolvedValue({ data: { number: 7, state: 'closed', html_url: 'https://github.com/x/y/issues/7' } });
        const comment = await addCommentToIssue({ owner: 'octocat-test', repo: 'api-demo', issueNumber: 7, body: 'Listo' });
        const closed = await closeIssue({ owner: 'octocat-test', repo: 'api-demo', issueNumber: 7 });
        expect(comment.issueNumber).toBe(7);
        expect(closed.state).toBe('closed');
    });

    it('usa la caché temporal para llamadas idénticas al listar repositorios', async () => {
        octokit.rest.repos.listForAuthenticatedUser.mockResolvedValue({ data: [{ name: 'api-demo', full_name: 'octocat-test/api-demo', description: null, private: true, html_url: 'https://github.com/octocat-test/api-demo', default_branch: 'main' }] });
        await listRepositories({ visibility: 'all', perPage: 30 });
        await listRepositories({ visibility: 'all', perPage: 30 });
        expect(octokit.rest.repos.listForAuthenticatedUser).toHaveBeenCalledTimes(1);
    });
});
