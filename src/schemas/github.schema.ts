import { z } from 'zod';
import { ValidationError } from '../errors/customErrors.js';

/**
 * Regla reusable para nombres de repositorios según consigna y restricciones de GitHub:
 * - Entre 3 y 100 caracteres
 * - Solo caracteres alfanuméricos y guiones (-)
 * - Sin guiones al inicio o al final
 */
export const repoNameSchema = z
    .string()
    .trim()
    .min(3, 'El nombre del repositorio debe tener al menos 3 caracteres.')
    .max(100, 'El nombre del repositorio no puede superar los 100 caracteres.')
    .regex(
        /^[a-zA-Z0-9-]+$/,
        'El nombre del repositorio solo puede contener letras, números y guiones (-).'
    )
    .refine(
        (val) => !val.startsWith('-') && !val.endsWith('-'),
        'El nombre del repositorio no puede comenzar ni terminar con un guion (-).'
    )
    .describe(
        'Nombre del repositorio en GitHub (3-100 caracteres, solo letras, números y guiones, por ejemplo: "mi-api-backend").'
    );

const optionalOwnerSchema = z
    .string()
    .trim()
    .min(1, 'El propietario (owner) no puede estar vacío.')
    .max(39, 'El nombre de usuario u organización de GitHub no puede superar los 39 caracteres.')
    .regex(
        /^[a-zA-Z0-9-]+$/,
        'El nombre del propietario solo puede contener letras, números y guiones.'
    )
    .optional()
    .describe(
        'Usuario u organización dueña del repositorio en GitHub. Si se omite, se usará automáticamente el usuario autenticado.'
    );

// 1. Tool: create_repository
export const createRepositorySchema = z.object({
    name: repoNameSchema,
    description: z
        .string()
        .trim()
        .max(350, 'La descripción no puede superar los 350 caracteres.')
        .optional()
        .default('')
        .describe('Descripción breve del propósito del repositorio.'),
    private: z
        .boolean()
        .optional()
        .default(false)
        .describe(
            'Define si el repositorio será privado (true) o público (false). Por defecto es público (false).'
        ),
    autoInit: z
        .boolean()
        .optional()
        .default(true)
        .describe(
            'Si es true (por defecto), inicializa el repositorio con un README vacío para poder crear commits de inmediato.'
        ),
});

// 2. Tool: list_repositories
export const listRepositoriesSchema = z.object({
    visibility: z
        .enum(['all', 'public', 'private'])
        .optional()
        .default('all')
        .describe('Filtra repositorios por visibilidad: "all" (todos), "public" o "private".'),
    perPage: z
        .number()
        .int('La cantidad de resultados debe ser un número entero.')
        .min(1, 'Debes solicitar al menos 1 repositorio.')
        .max(100, 'GitHub permite listar hasta 100 repositorios por consulta.')
        .optional()
        .default(30)
        .describe('Cantidad máxima de repositorios a devolver (entre 1 y 100, por defecto 30).'),
});

// 3. Tool: create_issue
export const createIssueSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    title: z
        .string()
        .trim()
        .min(1, 'El título del issue es obligatorio y no puede estar vacío.')
        .max(256, 'El título del issue no puede superar los 256 caracteres.')
        .describe('Título claro y conciso del issue a abrir.'),
    body: z
        .string()
        .trim()
        .optional()
        .default('')
        .describe('Descripción detallada o cuerpo del issue en formato Markdown.'),
});

// 4. Tool: list_issues
export const listIssuesSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    perPage: z
        .number()
        .int('La cantidad de issues debe ser un número entero.')
        .min(1, 'Debes solicitar al menos 1 issue.')
        .max(100, 'GitHub permite listar hasta 100 issues por consulta.')
        .optional()
        .default(30)
        .describe('Cantidad máxima de issues abiertos a listar (entre 1 y 100, por defecto 30).'),
});

// 5. Tool: create_commit
export const createCommitSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    path: z
        .string()
        .trim()
        .min(1, 'La ruta del archivo (path) es obligatoria.')
        .refine(
            (val) => !val.startsWith('/') && !val.includes('..'),
            'La ruta del archivo debe ser relativa a la raíz del repositorio (sin "/" inicial ni "..").'
        )
        .describe(
            'Ruta relativa del archivo dentro del repositorio (ejemplo: "README.md" o "src/index.ts").'
        ),
    content: z
        .string()
        .describe('Contenido completo de texto que tendrá el archivo.'),
    message: z
        .string()
        .trim()
        .min(3, 'El mensaje de commit debe tener al menos 3 caracteres.')
        .max(200, 'El mensaje de commit no debe superar los 200 caracteres.')
        .describe('Mensaje descriptivo del commit (ejemplo: "feat: agregar configuración inicial").'),
    branch: z
        .string()
        .trim()
        .min(1, 'El nombre de la rama no puede estar vacío.')
        .optional()
        .describe(
            'Rama destino del commit (ejemplo: "main"). Si se omite, se usará la rama principal del repositorio.'
        ),
});

const branchNameSchema = z
    .string()
    .trim()
    .min(1, 'El nombre de la rama es obligatorio.')
    .max(240, 'El nombre de la rama no puede superar los 240 caracteres.')
    .regex(/^[A-Za-z0-9._/-]+$/, 'La rama solo puede contener letras, números, puntos, guiones, guiones bajos y /.')
    .refine((value) => !value.startsWith('/') && !value.endsWith('/') && !value.includes('..') && !value.includes('//') && !value.endsWith('.lock') && !value.includes('@{') && value.split('/').every((part) => part.length > 0 && !part.startsWith('.') && !part.endsWith('.')), 'El nombre de rama no es válido según las reglas de Git.');

export const createBranchSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    branch: branchNameSchema.describe('Nombre de la nueva rama, por ejemplo "feature/login".'),
    fromBranch: branchNameSchema.optional().describe('Rama existente desde la cual crearla. Si se omite, se usa la rama principal del repositorio.'),
});

export const listCommitsSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    perPage: z.number().int().min(1).max(100).optional().default(20).describe('Cantidad de commits recientes a devolver (1-100, por defecto 20).'),
});

export const addCommentToIssueSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    issueNumber: z.number().int().positive('El número de issue debe ser un entero positivo.'),
    body: z.string().trim().min(1, 'El comentario no puede estar vacío.').max(65536, 'El comentario supera el máximo permitido por GitHub.'),
});

export const closeIssueSchema = z.object({
    repo: repoNameSchema,
    owner: optionalOwnerSchema,
    issueNumber: z.number().int().positive('El número de issue debe ser un entero positivo.'),
});

export const getToolMetricsSchema = z.object({});

export const healthCheckSchema = z.object({});

export type CreateRepositoryInput = z.infer<typeof createRepositorySchema>;
export type ListRepositoriesInput = z.infer<typeof listRepositoriesSchema>;
export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type ListIssuesInput = z.infer<typeof listIssuesSchema>;
export type CreateCommitInput = z.infer<typeof createCommitSchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type ListCommitsInput = z.infer<typeof listCommitsSchema>;
export type AddCommentToIssueInput = z.infer<typeof addCommentToIssueSchema>;
export type CloseIssueInput = z.infer<typeof closeIssueSchema>;

/**
 * Función helper que ejecuta la validación de Zod y lanza nuestro ValidationError
 * con mensajes legibles en español cuando algún parámetro falla.
 */
export function validateInput<T>(schema: z.ZodType<T>, rawInput: unknown): T {
    const safeData = rawInput ?? {};
    const result = schema.safeParse(safeData);

    if (!result.success) {
        const details = result.error.issues.map((issue) => {
            const field = issue.path.join('.') || 'parámetros';
            const rawObj = safeData as Record<string, unknown>;

            if (issue.code === 'invalid_type' && rawObj[field] === undefined) {
                return `El campo "${field}" es obligatorio.`;
            }
            return `${field}: ${issue.message}`;
        });

        throw new ValidationError(
            `Datos de entrada inválidos: ${details.join(' | ')}`,
            details
        );
    }

    return result.data;
}
