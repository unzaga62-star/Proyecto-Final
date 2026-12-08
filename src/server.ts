import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools } from './tools/index.js';
import { logger } from './utils/logger.js';

async function bootstrap(): Promise<void> {
    const server = new Server(
        {
            name: 'github-mcp-server',
            version: '1.0.0',
        },
        {
            capabilities: {
                tools: {},
            },
        }
    );

    registerTools(server);

    const transport = new StdioServerTransport();
    await server.connect(transport);

    logger.info('GitHub MCP Server iniciado y escuchando por transporte stdio.');

    const shutdown = async (signal: string) => {
        logger.info(`Señal ${signal} recibida. Cerrando servidor MCP...`);
        await server.close();
        process.exit(0);
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Error fatal al iniciar el servidor MCP', { error: message });
    process.exit(1);
});