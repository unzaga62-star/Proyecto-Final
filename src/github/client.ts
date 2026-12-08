import { Octokit } from 'octokit';
import { getEnv } from '../config/env.js';
import { logger } from '../utils/logger.js';

let octokitInstance: Octokit | null = null;

/**
 * Devuelve una instancia única (Singleton) de Octokit autenticada con GITHUB_TOKEN.
 * Separar este cliente de las operaciones permite reemplazarlo con mocks en Vitest
 * sin modificar la lógica de negocio ni hacer llamadas reales a la red.
 */
export function getOctokitClient(): Octokit {
    if (!octokitInstance) {
        const { GITHUB_TOKEN } = getEnv();
        octokitInstance = new Octokit({
            auth: GITHUB_TOKEN,
            userAgent: 'github-mcp-server-pi5/1.0.0',
        });
        logger.debug('Cliente de Octokit inicializado correctamente.');
    }

    return octokitInstance;
}

/**
 * Permite reiniciar la instancia en memoria (útil para aislamiento entre tests unitarios).
 */
export function resetOctokitClient(): void {
    octokitInstance = null;
}