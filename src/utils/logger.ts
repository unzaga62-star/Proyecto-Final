type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};

function sanitize(text: string): string {
    // Enmascara tokens clásicos (ghp_, gho_, github_pat_) o headers Bearer si aparecieran por error
    return text
        .replace(/(ghp_|gho_|github_pat_)[a-zA-Z0-9_]+/g, '[REDACTED_GITHUB_TOKEN]')
        .replace(/Bearer\s+[a-zA-Z0-9._-]+/gi, 'Bearer [REDACTED]');
}

function getCurrentLogLevel(): LogLevel {
    const raw = process.env.LOG_LEVEL?.toLowerCase();
    if (raw === 'debug' || raw === 'info' || raw === 'warn' || raw === 'error') {
        return raw;
    }
    return 'info';
}

function writeLog(level: LogLevel, message: string, meta?: unknown): void {
    const configuredLevel = getCurrentLogLevel();
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[configuredLevel]) {
        return;
    }

    const timestamp = new Date().toISOString();
    let formattedMeta = '';

    if (meta !== undefined) {
        try {
            formattedMeta = ` | ${JSON.stringify(meta)}`;
        } catch {
            formattedMeta = ' | [Unserializable Meta]';
        }
    }

    const rawOutput = `[${timestamp}] [${level.toUpperCase()}] ${message}${formattedMeta}\n`;
    // CRÍTICO: Escribir siempre en stderr para no corromper el canal JSON-RPC en stdout
    process.stderr.write(sanitize(rawOutput));
}

export const logger = {
    debug: (message: string, meta?: unknown) => writeLog('debug', message, meta),
    info: (message: string, meta?: unknown) => writeLog('info', message, meta),
    warn: (message: string, meta?: unknown) => writeLog('warn', message, meta),
    error: (message: string, meta?: unknown) => writeLog('error', message, meta),
};