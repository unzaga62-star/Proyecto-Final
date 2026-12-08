import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
    GITHUB_TOKEN: z
        .string()
        .optional()
        .transform((val) => val?.trim() ?? '')
        .refine(
            (val) => val.length > 0,
            'La variable de entorno GITHUB_TOKEN es obligatoria y no puede estar vacía.'
        ),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function getEnv(): EnvConfig {
    const parsed = envSchema.safeParse(process.env);

    if (!parsed.success) {
        const messages = parsed.error.issues.map((i) => i.message).join(', ');
        throw new Error(`Error de configuración del entorno: ${messages}`);
    }

    return parsed.data;
}