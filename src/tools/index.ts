import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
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
    getToolMetricsSchema,
    validateInput,
    healthCheckSchema,
} from '../schemas/github.schema.js';
import {
    createCommit,
    createBranch,
    addCommentToIssue,
    closeIssue,
    createIssue,
    createRepository,
    listIssues,
    listRepositories,
    listCommits,
    healthCheck,
} from '../github/operations.js';
import { ValidationError } from '../errors/customErrors.js';
import { formatErrorMessage } from '../errors/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Definición declarativa de tools expuesta al LLM.
 * Las descripciones están redactadas para desambiguar la intención del usuario.
 */
export const GITHUB_TOOLS = [
    {
        name: 'create_repository',
        description:
            'Crea un nuevo repositorio en la cuenta de GitHub del usuario autenticado. Úsalo cuando el usuario pida crear, iniciar o generar un repositorio nuevo (público o privado).',
        inputSchema: {
            type: 'object' as const,
            properties: {
                name: {
                    type: 'string',
                    description:
                        'Nombre del repositorio (3-100 caracteres, solo letras, números y guiones, sin empezar ni terminar con guion).',
                },
                description: {
                    type: 'string',
                    description: 'Descripción breve del propósito del repositorio.',
                },
                private: {
                    type: 'boolean',
                    description:
                        'true para repositorio privado, false para público (por defecto false).',
                },
                autoInit: {
                    type: 'boolean',
                    description:
                        'true para inicializar con un README base y permitir commits inmediatos (por defecto true).',
                },
            },
            required: ['name'],
        },
    },
    {
        name: 'list_repositories',
        description:
            'Lista los repositorios del usuario autenticado en GitHub. Úsalo cuando el usuario quiera consultar sus proyectos existentes o verificar el nombre exacto de un repositorio.',
        inputSchema: {
            type: 'object' as const,
            properties: {
                visibility: {
                    type: 'string',
                    enum: ['all', 'public', 'private'],
                    description:
                        'Filtro de visibilidad: "all" (por defecto), "public" o "private".',
                },
                perPage: {
                    type: 'number',
                    description:
                        'Cantidad máxima de repositorios a listar (1 a 100, por defecto 30).',
                },
            },
        },
    },
    {
        name: 'create_issue',
        description:
            'Abre un nuevo issue en un repositorio de GitHub con título y descripción (body). Si el usuario no especifica el propietario (owner), se utiliza automáticamente su usuario autenticado.',
        inputSchema: {
            type: 'object' as const,
            properties: {
                repo: {
                    type: 'string',
                    description: 'Nombre del repositorio donde se abrirá el issue.',
                },
                owner: {
                    type: 'string',
                    description:
                        'Usuario u organización dueña del repositorio (opcional; por defecto el usuario autenticado).',
                },
                title: {
                    type: 'string',
                    description: 'Título claro y conciso del issue.',
                },
                body: {
                    type: 'string',
                    description: 'Cuerpo o detalle del issue en formato Markdown.',
                },
            },
            required: ['repo', 'title'],
        },
    },
    {
        name: 'list_issues',
        description:
            'Lista los issues abiertos de un repositorio específico en GitHub (excluyendo Pull Requests). Úsalo cuando el usuario pregunte por bugs abiertos, tareas pendientes o issues de un proyecto.',
        inputSchema: {
            type: 'object' as const,
            properties: {
                repo: {
                    type: 'string',
                    description:
                        'Nombre del repositorio del cual listar los issues abiertos.',
                },
                owner: {
                    type: 'string',
                    description:
                        'Usuario u organización dueña del repositorio (opcional; por defecto el usuario autenticado).',
                },
                perPage: {
                    type: 'number',
                    description:
                        'Cantidad máxima de issues a devolver (1 a 100, por defecto 30).',
                },
            },
            required: ['repo'],
        },
    },
    {
        name: 'create_commit',
        description:
            'Crea un commit agregando un archivo nuevo o modificando uno existente en un repositorio de GitHub. Resuelve automáticamente la codificación Base64 y el SHA previo si el archivo ya existe.',
        inputSchema: {
            type: 'object' as const,
            properties: {
                repo: {
                    type: 'string',
                    description: 'Nombre del repositorio destino.',
                },
                owner: {
                    type: 'string',
                    description:
                        'Usuario u organización dueña del repositorio (opcional; por defecto el usuario autenticado).',
                },
                path: {
                    type: 'string',
                    description:
                        'Ruta relativa del archivo dentro del repositorio (ejemplo: "README.md" o "src/app.ts", sin "/" inicial).',
                },
                content: {
                    type: 'string',
                    description: 'Contenido completo de texto que tendrá el archivo.',
                },
                message: {
                    type: 'string',
                    description: 'Mensaje descriptivo del commit.',
                },
                branch: {
                    type: 'string',
                    description:
                        'Rama destino del commit (opcional; si se omite usa la rama principal del repositorio).',
                },
            },
            required: ['repo', 'path', 'content', 'message'],
        },
    },
    {
        name: 'create_branch',
        description: 'Crea una rama nueva desde la rama indicada o la rama principal del repositorio.',
        inputSchema: { type: 'object' as const, properties: { repo: { type: 'string' }, owner: { type: 'string' }, branch: { type: 'string' }, fromBranch: { type: 'string' } }, required: ['repo', 'branch'] },
    },
    {
        name: 'list_commits',
        description: 'Lista commits recientes de un repositorio de GitHub.',
        inputSchema: { type: 'object' as const, properties: { repo: { type: 'string' }, owner: { type: 'string' }, perPage: { type: 'number', description: 'Cantidad entre 1 y 100; por defecto 20.' } }, required: ['repo'] },
    },
    {
        name: 'add_comment_to_issue',
        description: 'Agrega un comentario a un issue existente. No lo uses para comentar en pull requests.',
        inputSchema: { type: 'object' as const, properties: { repo: { type: 'string' }, owner: { type: 'string' }, issueNumber: { type: 'number' }, body: { type: 'string' } }, required: ['repo', 'issueNumber', 'body'] },
    },
    {
        name: 'close_issue',
        description: 'Cierra un issue existente en un repositorio de GitHub.',
        inputSchema: { type: 'object' as const, properties: { repo: { type: 'string' }, owner: { type: 'string' }, issueNumber: { type: 'number' } }, required: ['repo', 'issueNumber'] },
    },
    {
        name: 'health_check',
        description:
            'Comprueba la conexión con GitHub y muestra qué cuenta está autenticada con el token configurado.',
        inputSchema: {
            type: 'object' as const,
            properties: {},
        },
    },
    {
        name: 'get_tool_metrics',
        description: 'Devuelve la cantidad de invocaciones procesadas por cada herramienta desde que arrancó el servidor.',
        inputSchema: { type: 'object' as const, properties: {} },
    },
];

const toolUsageCounts: Record<string, number> = {};

export function getToolMetrics(): Record<string, number> {
    return { ...toolUsageCounts };
}

/**
 * Ejecuta un tool por nombre validando primero con Zod y capturando cualquier error
 * para transformarlo en lenguaje natural sin derribar el servidor.
 */
export async function executeToolCall(name: string, rawArgs: unknown) {
    toolUsageCounts[name] = (toolUsageCounts[name] ?? 0) + 1;
    logger.info(`Invocación recibida para tool: ${name}`);
    logger.debug(`Argumentos recibidos en ${name}`, rawArgs);

    try {
        switch (name) {
            case 'create_repository': {
                const input = validateInput(createRepositorySchema, rawArgs);
                const repo = await createRepository(input);
                return {
                    content: [
                        {
                            type: 'text' as const,
                            text:
                                `Repositorio "${repo.fullName}" creado exitosamente (${repo.private ? 'privado' : 'público'}).\n` +
                                `URL: ${repo.htmlUrl}\n` +
                                `Rama principal: ${repo.defaultBranch}`,
                        },
                    ],
                };
            }

            case 'list_repositories': {
                const input = validateInput(listRepositoriesSchema, rawArgs);
                const repos = await listRepositories(input);

                if (repos.length === 0) {
                    return {
                        content: [
                            {
                                type: 'text' as const,
                                text: 'No se encontraron repositorios con el filtro solicitado en tu cuenta de GitHub.',
                            },
                        ],
                    };
                }

                const formattedList = repos
                    .map(
                        (r) =>
                            `- ${r.fullName} (${r.private ? 'Privado' : 'Público'}): ${r.description || 'Sin descripción'} -> ${r.htmlUrl}`
                    )
                    .join('\n');

                return {
                    content: [
                        {
                            type: 'text' as const,
                            text: `Se encontraron ${repos.length} repositorio(s):\n${formattedList}`,
                        },
                    ],
                };
            }

            case 'create_issue': {
                const input = validateInput(createIssueSchema, rawArgs);
                const issue = await createIssue(input);
                return {
                    content: [
                        {
                            type: 'text' as const,
                            text:
                                `Issue #${issue.number} creado exitosamente: "${issue.title}".\n` +
                                `URL: ${issue.htmlUrl}`,
                        },
                    ],
                };
            }

            case 'list_issues': {
                const input = validateInput(listIssuesSchema, rawArgs);
                const issues = await listIssues(input);

                if (issues.length === 0) {
                    return {
                        content: [
                            {
                                type: 'text' as const,
                                text: `No hay issues abiertos actualmente en el repositorio "${input.repo}".`,
                            },
                        ],
                    };
                }

                const formattedIssues = issues
                    .map(
                        (i) =>
                            `- #${i.number}: ${i.title} (por @${i.author}, creado: ${i.createdAt}) -> ${i.htmlUrl}`
                    )
                    .join('\n');

                return {
                    content: [
                        {
                            type: 'text' as const,
                            text: `Issues abiertos en "${input.repo}" (${issues.length}):\n${formattedIssues}`,
                        },
                    ],
                };
            }

            case 'create_commit': {
                const input = validateInput(createCommitSchema, rawArgs);
                const commit = await createCommit(input);
                const actionVerb = commit.action === 'created' ? 'creado' : 'actualizado';
                return {
                    content: [
                        {
                            type: 'text' as const,
                            text:
                                `Archivo "${commit.path}" ${actionVerb} exitosamente mediante commit.\n` +
                                `Mensaje: ${commit.commitMessage}\n` +
                                `SHA del commit: ${commit.commitSha}\n` +
                                `URL: ${commit.htmlUrl}`,
                        },
                    ],
                };
            }

            case 'create_branch': {
                const input = validateInput(createBranchSchema, rawArgs);
                const branch = await createBranch(input);
                return { content: [{ type: 'text' as const, text: `Rama "${branch.name}" creada. SHA: ${branch.sha}\n${branch.htmlUrl}` }] };
            }

            case 'list_commits': {
                const input = validateInput(listCommitsSchema, rawArgs);
                const commits = await listCommits(input);
                const text = commits.length
                    ? commits.map((c) => `- ${c.sha.slice(0, 7)} ${c.message.split('\n')[0]} (${c.author}, ${c.date}) ${c.htmlUrl}`).join('\n')
                    : `No se encontraron commits en ${input.repo}.`;
                return { content: [{ type: 'text' as const, text }] };
            }

            case 'add_comment_to_issue': {
                const input = validateInput(addCommentToIssueSchema, rawArgs);
                const result = await addCommentToIssue(input);
                return { content: [{ type: 'text' as const, text: `Comentario agregado al issue #${result.issueNumber}.\n${result.htmlUrl}` }] };
            }

            case 'close_issue': {
                const input = validateInput(closeIssueSchema, rawArgs);
                const result = await closeIssue(input);
                return { content: [{ type: 'text' as const, text: `Issue #${result.issueNumber} cerrado.\n${result.htmlUrl}` }] };
            }

            case 'health_check': {
                const input = validateInput(healthCheckSchema, rawArgs);
                const result = await healthCheck(input);
                return {
                    content: [
                        {
                            type: 'text' as const,
                            text:
                                `Conexión con GitHub: ${result.status}\n` +
                                `Cuenta autenticada: ${result.authenticatedAs}\n` +
                                `Verificado: ${result.checkedAt}`,
                        },
                    ],
                };
            }

            case 'get_tool_metrics': {
                validateInput(getToolMetricsSchema, rawArgs);
                return { content: [{ type: 'text' as const, text: JSON.stringify(getToolMetrics(), null, 2) }] };
            }

            default:
                throw new ValidationError(
                    `La herramienta "${name}" no existe en este servidor MCP.`
                );
        }
    } catch (error) {
        const userFriendlyMessage = formatErrorMessage(error);
        return {
            isError: true,
            content: [
                {
                    type: 'text' as const,
                    text: userFriendlyMessage,
                },
            ],
        };
    }
}

export function registerTools(server: Server): void {
    server.setRequestHandler(ListToolsRequestSchema, async () => {
        logger.debug('Listando herramientas disponibles para el cliente MCP');
        return { tools: GITHUB_TOOLS };
    });

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: rawArgs } = request.params;
        return executeToolCall(name, rawArgs);
    });
}
