import { describe, expect, it } from 'vitest';
import {
    createCommitSchema,
    createIssueSchema,
    createRepositorySchema,
    listIssuesSchema,
    listRepositoriesSchema,
    createBranchSchema,
    addCommentToIssueSchema,
    validateInput,
} from '../src/schemas/github.schema.js';
import { ValidationError } from '../src/errors/customErrors.js';

describe('Validación de schemas con Zod', () => {
    it('acepta datos válidos para crear repositorio y aplica valores por defecto', () => {
        const parsed = validateInput(createRepositorySchema, {
            name: 'mi-repo-mcp',
        });

        expect(parsed.name).toBe('mi-repo-mcp');
        expect(parsed.private).toBe(false);
        expect(parsed.autoInit).toBe(true);
        expect(parsed.description).toBe('');
    });

    it('rechaza nombres de repositorio inválidos como guiones bajos o guiones en los extremos', () => {
        expect(() =>
            validateInput(createRepositorySchema, { name: 'ProyectoM1_IvoUnzaga' })
        ).toThrow(ValidationError);

        expect(() =>
            validateInput(createRepositorySchema, { name: '-repo-invalido-' })
        ).toThrow(ValidationError);
    });

    it('rechaza rutas de commit con barra inicial o path traversal', () => {
        const baseInput = {
            repo: 'mi-repo-mcp',
            content: 'contenido',
            message: 'feat: actualizar archivo',
        };

        expect(() =>
            validateInput(createCommitSchema, { ...baseInput, path: '/README.md' })
        ).toThrow(ValidationError);

        expect(() =>
            validateInput(createCommitSchema, { ...baseInput, path: '../secreto.txt' })
        ).toThrow(ValidationError);
    });

    it('valida parámetros opcionales y límites de paginación en list_repositories y list_issues', () => {
        const reposInput = validateInput(listRepositoriesSchema, {
            visibility: 'private',
            perPage: 15,
        });
        expect(reposInput.visibility).toBe('private');
        expect(reposInput.perPage).toBe(15);

        const issuesInput = validateInput(listIssuesSchema, {
            repo: 'mi-repo-mcp',
        });
        expect(issuesInput.perPage).toBe(30);

        expect(() =>
            validateInput(createIssueSchema, {
                repo: 'mi-repo-mcp',
                title: '',
            })
        ).toThrow(ValidationError);
    });

    it('valida nombres de ramas y comentarios de issue', () => {
        expect(validateInput(createBranchSchema, { repo: 'mi-repo', branch: 'feature/login' }).branch).toBe('feature/login');
        expect(() => validateInput(createBranchSchema, { repo: 'mi-repo', branch: '../main' })).toThrow(ValidationError);
        expect(() => validateInput(addCommentToIssueSchema, { repo: 'mi-repo', issueNumber: 0, body: 'hola' })).toThrow(ValidationError);
    });
});
