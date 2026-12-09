import { Octokit } from 'octokit';
import { getEnv } from '../config/env.js';
import { logger } from '../utils/logger.js';

let octokitInstance: Octokit | null = null;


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


export function resetOctokitClient(): void {
    octokitInstance = null;
}