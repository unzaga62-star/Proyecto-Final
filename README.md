# Proyecto Final: GitHub MCP Server

Servidor MCP local en Node.js y TypeScript que permite a un agente compatible, como Antigravity, operar sobre GitHub usando lenguaje natural. La implementación usa Zod para validar entradas, Octokit para acceder a la API, errores tipados con mensajes claros, retry con backoff, Vitest y mocks.

## Arquitectura

```text
Persona → Antigravity (Host + cliente MCP) → GitHub MCP Server → Octokit → GitHub REST API
                         stdio                 validación Zod
```

Antigravity es el host de la sesión y administra el cliente MCP. El modelo interpreta la intención y selecciona una tool del catálogo; el servidor vuelve a validar los argumentos antes de ejecutar una operación. El resultado o error vuelve como contenido MCP para que el modelo lo explique.

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| Servidor y transporte | `src/server.ts` | Inicializa MCP, conecta por stdio y cierra ordenadamente. |
| Catálogo y dispatch | `src/tools/index.ts` | Publica tools y procesa `list_tools` / `call_tool`. |
| Validación | `src/schemas/github.schema.ts` | Schemas Zod, defaults y mensajes de validación. |
| Operaciones | `src/github/operations.ts` | Casos de uso de GitHub, mapeo, caché y retry. |
| Cliente externo | `src/github/client.ts` | Instancia autenticada de Octokit. |
| Errores | `src/errors/` | Clasificación y traducción segura de errores. |
| Entorno y logs | `src/config/`, `src/utils/` | Variables validadas y logs estructurados en stderr. |

## Requisitos

- Node.js 20 o superior.
- npm.
- Una cuenta GitHub y un Personal Access Token con permisos para las operaciones deseadas.
- Antigravity IDE/App o cualquier host compatible con MCP stdio.

## Instalación

```bash
npm install
cp .env.example .env
```

Editá `.env` localmente:

```dotenv
GITHUB_TOKEN=github_pat_tu_token
LOG_LEVEL=info
```

No subas `.env` ni compartas el token. `.env.example` es solo una plantilla. El archivo `.gitignore` excluye `.env` y otros `.env.*`.

### Crear un token

1. En GitHub, abrí **Settings → Developer settings → Personal access tokens**.
2. Creá un Fine-grained token para la cuenta u organización y seleccioná los repositorios necesarios.
3. Concedé solo los permisos mínimos: **Contents: Read and write** para commits; **Issues: Read and write** para crear/comentar/cerrar issues; **Pull requests: Read and write** no es necesario porque este servidor no crea PRs. Para listar repositorios, habilitá acceso de lectura a Metadata/Repositories según la pantalla de GitHub.
4. Copiá el token al `.env` local. Si se expone, revocalo y generá otro.

Un token classic puede requerir el scope `repo` para operar en repos privados. El permiso efectivo también depende de los permisos del usuario en el repositorio u organización.

## Ejecutar y verificar

```bash
npm run build
npm test
npm start
```

El proceso `start` es un servidor stdio y queda esperando a un host MCP; no es un servidor web ni imprime un endpoint HTTP. Para desarrollo se puede usar `npm run dev`. MCP Inspector puede iniciarse con:

```bash
npm run inspector
```

## Configurar Antigravity

En Antigravity IDE, abrí el panel del agente → menú `…` → **MCP Servers** → **Manage MCP Servers** → **View raw config**. En la app de Antigravity, la gestión está en **Customizations → Installed → MCP Servers**. Si la interfaz no muestra esta opción, se puede editar el archivo global `~/.gemini/config/mcp_config.json`.

Agregá una entrada con la ruta absoluta a `build/server.js`:

```json
{
  "mcpServers": {
    "github-pi5": {
      "command": "node",
      "args": ["/ruta/absoluta/proyecto-final/build/server.js"],
      "env": {
        "GITHUB_TOKEN": "TU_TOKEN_LOCAL",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

Usá la ruta real de tu Mac. Después de cambiar código, ejecutá `npm run build` y reiniciá el servidor MCP en Antigravity. La configuración global suele estar en `~/.gemini/config/mcp_config.json`; algunas instalaciones ofrecen también configuración por workspace bajo `.agents/mcp_config.json`.

## Herramientas disponibles

| Tool | Parámetros principales | Ejemplo de prompt |
| --- | --- | --- |
| `create_repository` | `name`, opcional `description`, `private`, `autoInit` | “Creá un repositorio privado llamado inventario-api con un README inicial.” |
| `list_repositories` | opcional `visibility`, `perPage` | “Listá mis repositorios privados más recientes.” |
| `create_issue` | `repo`, `title`, opcional `body`, `owner` | “Abrí un issue en inventario-api para revisar el login y describí los pasos.” |
| `list_issues` | `repo`, opcional `owner`, `perPage` | “Mostrame los issues abiertos de inventario-api.” |
| `create_commit` | `repo`, `path`, `content`, `message`, opcional `owner`, `branch` | “Actualizá README.md de inventario-api con este contenido y mensaje ‘docs: actualizar guía’.” |
| `create_branch` | `repo`, `branch`, opcional `fromBranch`, `owner` | “Creá feature/login en inventario-api desde main.” |
| `list_commits` | `repo`, opcional `owner`, `perPage` | “Mostrame los últimos 10 commits de inventario-api.” |
| `add_comment_to_issue` | `repo`, `issueNumber`, `body`, opcional `owner` | “Comentá en el issue 12 de inventario-api que el cambio ya está listo para probar.” |
| `close_issue` | `repo`, `issueNumber`, opcional `owner` | “Cerrá el issue 12 de inventario-api.” |
| `health_check` | sin parámetros | “Verifica si el servidor está conectado a GitHub y qué cuenta está autenticada.” |
| `get_tool_metrics` | sin parámetros | “Mostrame cuántas veces se llamó cada herramienta desde que arrancó el servidor.” |

Las operaciones que cambian GitHub tienen efectos reales. Antes de invocarlas, verificá cuenta, organización, repositorio y contenido. Si no se indica `owner`, se resuelve el usuario autenticado; especificá `owner` para repositorios de organizaciones.

## Validación, errores y resiliencia

- Zod valida nombre de repositorio, ruta relativa, nombres de rama, títulos, números de issue y límites de paginación antes de llamar a GitHub.
- Errores diferenciados: `ValidationError`, `AuthenticationError`, `GitHubAPIError` y `NetworkError`.
- Errores 401/403 de permisos no se reintentan; 404 y 422 se explican con contexto; fallos de red, 5xx y rate limit pueden usar backoff exponencial.
- El retry permite hasta dos reintentos adicionales y evita esperar en el proceso MCP si GitHub indica una ventana mayor a 15 segundos.
- Los logs son estructurados por nivel y se escriben en stderr para no interferir con JSON-RPC por stdout. `LOG_LEVEL` acepta `debug`, `info`, `warn` o `error`.

## Extras implementados

- Cuatro tools avanzadas: crear rama, listar commits, comentar en issue y cerrar issue.
- Tool MCP `health_check`, que consulta el perfil autenticado de GitHub para comprobar conectividad y credenciales.
- Limitador interno compartido que espacía las solicitudes salientes de GitHub al menos 200 ms (aproximadamente cinco inicios de solicitud por segundo); también afecta los reintentos.
- Caché en memoria de listados de repositorios durante cinco minutos; la caché se invalida al crear un repositorio. Solo aplica mientras vive el proceso y usa filtros de visibilidad/paginación como clave.
- Tool `get_tool_metrics`, que cuenta invocaciones por nombre durante la vida del proceso (incluye llamadas que terminan en error; se reinicia al reiniciar el servidor).
- Soporte de `owner` permite trabajar con repositorios personales o de organizaciones, si el token tiene los permisos correspondientes.
- Logging por niveles y modo verbose mediante `LOG_LEVEL=debug`.

## Tests

```bash
npm test
```

Las pruebas unitarias usan Vitest y reemplazan Octokit por mocks, por lo que no hacen llamadas reales ni requieren un token. Cubren schemas, operaciones, errores y rate limit. Un mock no valida permisos reales ni configuración del host: esos puntos se revisan aparte con build, MCP Inspector y una prueba controlada en Antigravity.

## Troubleshooting

| Síntoma | Causa probable / solución |
| --- | --- |
| Antigravity no muestra las tools | Revisá que `build/server.js` exista; volvé a ejecutar `npm run build`, confirmá ruta absoluta y reiniciá el servidor MCP. |
| `GITHUB_TOKEN` vacío | Asegurate de que el token esté en `.env` para ejecución manual o en `env` de la configuración de Antigravity. |
| 401 | Token incorrecto, revocado o expirado. Creá/reemplazá el token. |
| 403 | Faltan permisos del token o del usuario sobre ese repo/organización; revisá permisos fine-grained y acceso al repositorio. |
| 404 | Verificá owner y repo; los repos privados también pueden responder 404 si el token no tiene acceso. |
| Rate limit | El servidor respeta el encabezado cuando puede; si informa espera larga, esperá antes de reintentar manualmente. |
| Mensajes extraños en el canal | No uses `console.log` en el proceso stdio. Los logs de aplicación deben pasar por el logger (stderr). |
| Cambios no reflejados | Antigravity podría mantener corriendo el proceso compilado anterior; compila y reinicia el MCP. |

## Limitaciones y extensiones futuras

La caché, las métricas y el limitador son locales al proceso; no se comparten entre varias instancias. El servidor usa una configuración de token por proceso, no ofrece selector multi-cuenta interactivo. `health_check` es una tool MCP, no un endpoint HTTP. No implementa preflight de permisos, sugerencias contextuales automáticas ni generación interactiva de documentación. El retry para escrituras tiene que usarse con cuidado ante resultados de red ambiguos; una siguiente iteración podría añadir idempotencia/reconciliación.

## Presentación

Para la defensa, una demo breve puede: (1) mostrar las tools cargadas en Antigravity, (2) listar repositorios, (3) crear un issue en un repositorio de prueba, (4) listar commits o crear una rama, y (5) mostrar `npm test`. Explicá `create_commit` como walkthrough técnico: lectura del SHA, codificación Base64 y escritura condicionada. Nunca muestres el token.
