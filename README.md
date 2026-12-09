
# GitHub MCP Server | Proyecto Integrador Backend

Servidor basado en Model Context Protocol (MCP), desarrollado con Node.js y TypeScript, que permite gestionar repositorios de GitHub mediante instrucciones en lenguaje natural utilizando agentes de inteligencia artificial compatibles con MCP, como Antigravity.

El proyecto integra herramientas de automatización, validación de datos, autenticación, gestión de errores, control de peticiones, almacenamiento temporal en caché y pruebas unitarias.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6)
![MCP](https://img.shields.io/badge/Protocol-MCP-black)
![Octokit](https://img.shields.io/badge/GitHub-Octokit-181717)
![Zod](https://img.shields.io/badge/Validation-Zod-3068B7)
![Vitest](https://img.shields.io/badge/Testing-Vitest-6E9F18)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)

---

## Índice

- [Descripción del proyecto](#descripción-del-proyecto)
- [Objetivos](#objetivos)
- [Funcionalidades](#funcionalidades)
- [Tecnologías utilizadas](#tecnologías-utilizadas)
- [Arquitectura del sistema](#arquitectura-del-sistema)
- [Flujo de ejecución](#flujo-de-ejecución)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Responsabilidad de los archivos](#responsabilidad-de-los-archivos)
- [Requisitos previos](#requisitos-previos)
- [Instalación](#instalación)
- [Variables de entorno](#variables-de-entorno)
- [Autenticación con GitHub](#autenticación-con-github)
- [Comandos disponibles](#comandos-disponibles)
- [Configuración de Antigravity](#configuración-de-antigravity)
- [Herramientas disponibles](#herramientas-disponibles)
- [Validación de datos](#validación-de-datos)
- [Patrón Singleton](#patrón-singleton)
- [Sistema de manejo de errores](#sistema-de-manejo-de-errores)
- [Retry y Exponential Backoff](#retry-y-exponential-backoff)
- [Rate Limiter](#rate-limiter)
- [Sistema de caché](#sistema-de-caché)
- [Health Check](#health-check)
- [Métricas de utilización](#métricas-de-utilización)
- [Sistema de logging](#sistema-de-logging)
- [Funcionamiento de create_commit](#funcionamiento-de-create_commit)
- [Testing](#testing)
- [Seguridad](#seguridad)
- [Extensibilidad](#extensibilidad)
- [Resolución de problemas](#resolución-de-problemas)
- [Limitaciones actuales](#limitaciones-actuales)
- [Mejoras futuras](#mejoras-futuras)
- [Demostración](#demostración)
- [Documentación de referencia](#documentación-de-referencia)

---

## Descripción del proyecto

GitHub MCP Server es una aplicación backend que permite conectar un agente de inteligencia artificial con la API REST de GitHub mediante un servidor MCP local.


Por ejemplo, un usuario puede solicitar:

> Creá un repositorio privado llamado inventario-api, agregá un README inicial y abrí un issue para implementar la autenticación.

El agente interpreta la intención del usuario, identifica las herramientas disponibles y solicita su ejecución al servidor MCP.

El servidor valida los argumentos recibidos, obtiene el cliente de GitHub configurado con las credenciales correspondientes, ejecuta las operaciones solicitadas y devuelve los resultados al agente.

De esta manera, el modelo de lenguaje puede realizar acciones concretas sobre servicios externos mediante herramientas previamente definidas y controladas por el backend.

---

## Objetivos

### Objetivo general

Desarrollar un servidor MCP que permita automatizar operaciones sobre GitHub mediante agentes de inteligencia artificial, aplicando buenas prácticas de arquitectura, seguridad, validación y testing.

### Objetivos específicos

- Implementar un servidor compatible con Model Context Protocol.
- Integrar la API REST de GitHub mediante Octokit.
- Permitir la ejecución de operaciones mediante lenguaje natural.
- Validar los argumentos recibidos durante el tiempo de ejecución.
- Separar las responsabilidades del sistema en módulos.
- Centralizar la configuración y autenticación.
- Implementar un sistema de errores personalizados.
- Gestionar fallos transitorios mediante reintentos.
- Controlar la frecuencia de las peticiones externas.
- Reducir llamadas innecesarias mediante caché.
- Implementar herramientas de diagnóstico y métricas.
- Verificar el comportamiento mediante pruebas unitarias.
- Facilitar el mantenimiento y la incorporación de nuevas funcionalidades.

---

## Funcionalidades

Actualmente, el servidor dispone de 11 herramientas MCP.

### Funcionalidades principales

- Crear repositorios públicos y privados.
- Listar repositorios de la cuenta autenticada.
- Crear issues.
- Listar issues abiertos.
- Crear o actualizar archivos mediante commits.

### Funcionalidades adicionales

- Crear ramas a partir de ramas existentes.
- Consultar commits recientes.
- Agregar comentarios a issues.
- Cerrar issues.
- Verificar la conectividad y autenticación con GitHub.
- Consultar métricas de utilización de herramientas.

### Funcionalidades transversales

- Validación de argumentos con Zod.
- Reutilización del cliente Octokit mediante Singleton.
- Manejo centralizado de errores.
- Retry con Exponential Backoff.
- Rate limiter interno.
- Caché temporal de repositorios.
- Resolución automática del propietario del repositorio.
- Logging estructurado por niveles.
- Pruebas unitarias mediante Vitest y mocks.

---

## Tecnologías utilizadas

| Tecnología | Función dentro del proyecto |
| --- | --- |
| Node.js | Entorno de ejecución de JavaScript fuera del navegador. |
| TypeScript | Lenguaje utilizado para desarrollar el servidor con tipado estático. |
| Model Context Protocol | Protocolo de comunicación entre el host y el servidor MCP. |
| MCP SDK | Biblioteca utilizada para implementar el servidor y sus handlers. |
| Octokit | Cliente oficial de GitHub para interactuar con su API. |
| GitHub REST API | Servicio externo responsable de ejecutar las operaciones sobre GitHub. |
| Zod | Validación y normalización de datos durante el runtime. |
| dotenv | Carga de variables de entorno desde archivos locales. |
| Vitest | Framework utilizado para ejecutar pruebas unitarias. |
| tsx | Ejecución de TypeScript durante el desarrollo. |
| npm | Gestión de dependencias y ejecución de scripts. |
| Antigravity | Host compatible con MCP utilizado para interactuar con el servidor. |
| MCP Inspector | Herramienta de inspección y prueba del servidor MCP. |

### Dependencias de producción

| Dependencia | Versión declarada |
| --- | --- |
| @modelcontextprotocol/sdk | ^1.0.0 |
| octokit | ^4.1.0 |
| zod | ^3.24.1 |
| dotenv | ^16.4.7 |

### Dependencias de desarrollo

| Dependencia | Versión declarada |
| --- | --- |
| typescript | ^5.7.2 |
| @types/node | ^22.10.0 |
| tsx | ^4.19.2 |
| vitest | ^2.1.8 |

---

## Arquitectura del sistema

El proyecto utiliza una arquitectura modular organizada por responsabilidades.

Cada componente cumple una función específica dentro del flujo de ejecución, lo que permite reducir el acoplamiento, facilitar el mantenimiento y simplificar las pruebas.

```mermaid
Flujo TD
    A[Usuario] --> B[Antigravity - Host]
    B --> C[LLM]
    C -->|Selección de tool y argumentos| D[Cliente MCP]
    D -->|MCP - JSON-RPC por stdio| E[Servidor MCP]
    E --> F[Catálogo y dispatch]
    F --> G[Validación con Zod]
    G --> H[Operaciones de GitHub]
    I[Variables de entorno] --> J[Cliente Octokit]
    J -->|Instancia reutilizable| H
    H --> K[Retry y Rate Limiter]
    K --> L[Octokit]
    L -->|HTTPS| M[GitHub REST API]
    M -->|Respuesta HTTP| H
    H -->|Resultado| F
    F -->|Respuesta MCP| D
    D --> B
    B --> A
    G -->|Error| N[Manejo de errores]
    K -->|Error| N
    N --> F
```

### Componentes principales

#### Usuario

Es quien realiza una solicitud utilizando lenguaje natural.

#### Host MCP

Antigravity actúa como host MCP.

Administra la interacción con el usuario, el modelo de lenguaje y las conexiones con servidores MCP.

#### LLM

El Large Language Model interpreta la intención del usuario y selecciona una herramienta de acuerdo con su nombre, descripción y parámetros disponibles.

El LLM no ejecuta directamente las operaciones de GitHub.

#### Cliente MCP

Es el componente dentro del host responsable de establecer la comunicación con el servidor MCP.

Permite descubrir las herramientas disponibles y solicitar su ejecución.

#### Servidor MCP

Es el backend desarrollado en este proyecto.

Se encarga de registrar herramientas, recibir solicitudes, validar argumentos, coordinar operaciones y devolver resultados o errores.

#### Octokit

Es la biblioteca que permite realizar peticiones autenticadas a la API REST de GitHub.

Abstrae parte de la complejidad relacionada con la construcción de peticiones HTTP, autenticación y manejo de respuestas.

#### GitHub REST API

Es el servicio externo que verifica las credenciales y permisos y ejecuta las operaciones solicitadas.

---

## Flujo de ejecución

Cuando el usuario solicita una acción, el sistema realiza el siguiente recorrido:

1. El usuario ingresa una instrucción en lenguaje natural.
2. El LLM interpreta la intención.
3. El cliente MCP descubre las herramientas disponibles mediante `tools/list`.
4. El modelo selecciona la herramienta correspondiente y genera sus argumentos.
5. El cliente MCP envía una solicitud `tools/call` al servidor.
6. El servidor recibe el nombre y los argumentos de la herramienta.
7. La función `executeToolCall` identifica la operación correspondiente.
8. Zod valida los argumentos recibidos.
9. Se ejecuta la función correspondiente de `operations.ts`.
10. La operación obtiene la instancia de Octokit mediante `getOctokitClient`.
11. Se aplica el control de frecuencia mediante el rate limiter.
12. Octokit realiza la petición HTTPS a GitHub.
13. GitHub procesa la operación y devuelve una respuesta.
14. El servidor transforma la respuesta al formato correspondiente.
15. El resultado vuelve al cliente MCP.
16. El host presenta el resultado al usuario mediante el modelo de lenguaje.

Si ocurre un error, el servidor lo captura, lo clasifica y devuelve un mensaje comprensible.

### Protocolo de comunicación

Existen dos canales de comunicación diferentes dentro del sistema.

| Comunicación | Protocolo o transporte |
| --- | --- |
| Cliente MCP y servidor MCP | JSON-RPC mediante stdio |
| Servidor MCP y GitHub | HTTPS mediante la API REST |

El transporte `stdio` utiliza los canales estándar del proceso:

- `stdin`: entrada de mensajes MCP.
- `stdout`: salida de mensajes MCP.
- `stderr`: mensajes de diagnóstico y logs.

El servidor no necesita exponer un puerto HTTP para funcionar localmente.

---

## Estructura del proyecto

```text
github-mcp-server/
│
├── src/
│   ├── config/
│   │   └── env.ts
│   │
│   ├── errors/
│   │   ├── customErrors.ts
│   │   └── errorHandler.ts
│   │
│   ├── github/
│   │   ├── client.ts
│   │   └── operations.ts
│   │
│   ├── schemas/
│   │   └── github.schema.ts
│   │
│   ├── tools/
│   │   └── index.ts
│   │
│   ├── types/
│   │   └── github.types.ts
│   │
│   ├── utils/
│   │   ├── logger.ts
│   │   └── rateLimiter.ts
│   │
│   └── server.ts
│
├── tests/
│   ├── operations.test.ts
│   └── schemas.test.ts
│
├── build/
├── node_modules/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Las carpetas `build` y `node_modules` son generadas durante la compilación e instalación de dependencias, respectivamente.

No deben incluirse en el control de versiones.

---

## Responsabilidad de los archivos

### src/server.ts

Es el punto de entrada de la aplicación.

Responsabilidades:

- Crear una instancia del servidor MCP.
- Definir el nombre y versión del servidor.
- Declarar la capacidad de utilizar herramientas.
- Registrar los handlers mediante `registerTools`.
- Configurar el transporte `StdioServerTransport`.
- Establecer la comunicación con el cliente MCP.
- Gestionar el cierre ordenado del proceso.
- Capturar errores de inicialización.

Este archivo no contiene la lógica individual de las operaciones de GitHub.

### src/tools/index.ts

Es responsable de exponer y coordinar las herramientas MCP.

Sus componentes principales son:

- `GITHUB_TOOLS`: catálogo de herramientas disponibles.
- `registerTools`: registro de handlers MCP.
- `executeToolCall`: selección y ejecución de herramientas.
- `getToolMetrics`: consulta de métricas.
- `toolUsageCounts`: almacenamiento de invocaciones.

Cada herramienta del catálogo contiene un nombre, una descripción y un schema de entrada.

### src/schemas/github.schema.ts

Centraliza las reglas de validación de los argumentos.

Responsabilidades:

- Validar tipos de datos.
- Validar campos obligatorios y opcionales.
- Establecer restricciones de longitud.
- Validar formatos.
- Aplicar valores por defecto.
- Normalizar entradas.
- Generar mensajes de validación.
- Inferir tipos de TypeScript desde los schemas.

También contiene la función genérica `validateInput`, que ejecuta `safeParse` de Zod y genera un `ValidationError` cuando corresponde.

### src/github/client.ts

Gestiona la creación y reutilización del cliente Octokit.

Responsabilidades:

- Obtener el token mediante `getEnv`.
- Crear una instancia de Octokit.
- Configurar las credenciales.
- Reutilizar la misma instancia durante la ejecución del proceso.
- Permitir reiniciar la instancia para escenarios de testing.

Implementa el patrón de diseño Singleton mediante `getOctokitClient`.

### src/github/operations.ts

Contiene la lógica de las operaciones que interactúan con GitHub.

Responsabilidades:

- Ejecutar las operaciones de repositorios, issues, ramas y commits.
- Validar los argumentos antes de utilizar la API.
- Obtener la instancia de Octokit.
- Resolver el propietario del repositorio.
- Aplicar reintentos y control de frecuencia.
- Gestionar el almacenamiento temporal en caché.
- Transformar respuestas de GitHub en estructuras de dominio.
- Ejecutar el health check.

### src/config/env.ts

Administra la configuración del entorno.

Responsabilidades:

- Cargar las variables mediante dotenv.
- Validar `GITHUB_TOKEN`.
- Validar `LOG_LEVEL`.
- Aplicar valores por defecto.
- Proporcionar una configuración tipada mediante `getEnv`.

### src/errors/customErrors.ts

Define las clases de errores personalizadas utilizadas por la aplicación.

- `AppError`
- `ValidationError`
- `AuthenticationError`
- `GitHubAPIError`
- `NetworkError`

Permite distinguir diferentes categorías de errores y aplicar estrategias específicas.

### src/errors/errorHandler.ts

Centraliza la clasificación y el formato de errores.

Responsabilidades:

- Interpretar errores provenientes de Octokit.
- Identificar códigos HTTP.
- Diferenciar problemas de autenticación y rate limit.
- Clasificar fallos de red.
- Generar mensajes comprensibles.
- Evitar devolver directamente stack traces al cliente MCP.

Sus funciones principales son `classifyGitHubError` y `formatErrorMessage`.

### src/types/github.types.ts

Define los tipos e interfaces utilizados para representar las respuestas de dominio.

Incluye estructuras como:

- `RepositorySummary`
- `IssueSummary`
- `CommitResult`
- `CommitSummary`

Estas interfaces permiten trabajar con respuestas consistentes sin depender directamente de toda la estructura devuelta por GitHub.

### src/utils/logger.ts

Gestiona los registros de ejecución.

Responsabilidades:

- Clasificar mensajes según su nivel.
- Incorporar fecha y hora.
- Registrar metadatos.
- Enmascarar formatos conocidos de credenciales.
- Escribir los logs en `stderr`.
- Respetar la configuración de `LOG_LEVEL`.

### src/utils/rateLimiter.ts

Controla la frecuencia de las peticiones externas.

Implementa una cola mediante promesas que establece un intervalo mínimo de 200 milisegundos entre turnos de ejecución.

### tests/schemas.test.ts

Contiene las pruebas unitarias de los schemas de validación.

### tests/operations.test.ts

Contiene las pruebas de las operaciones, utilizando un cliente Octokit simulado.

### Archivos de configuración

| Archivo | Responsabilidad |
| --- | --- |
| package.json | Dependencias, scripts y metadatos del proyecto. |
| package-lock.json | Registro de las versiones resueltas de las dependencias. |
| tsconfig.json | Configuración del compilador de TypeScript. |
| .env | Variables privadas del entorno local. |
| .env.example | Plantilla de variables de entorno. |
| .gitignore | Archivos y directorios excluidos del control de versiones. |
| README.md | Documentación general del proyecto. |

---

## Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js 20 o superior.
- npm.
- Git.
- Una cuenta de GitHub.
- Un Personal Access Token de GitHub.
- Antigravity u otro host compatible con MCP mediante stdio.
- Conexión a Internet para ejecutar operaciones reales sobre GitHub.

Comprobar las versiones instaladas:

```bash
node --version
npm --version
git --version
```

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone URL_DEL_REPOSITORIO
cd NOMBRE_DEL_REPOSITORIO
```

### 2. Instalar las dependencias

```bash
npm install
```

Para una instalación reproducible basada en el lockfile también puede utilizarse:

```bash
npm ci
```

### 3. Crear el archivo de entorno

En macOS o Linux:

```bash
cp .env.example .env
```

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

### 4. Configurar las credenciales

Editar el archivo `.env`:

```dotenv
GITHUB_TOKEN=TU_TOKEN_DE_GITHUB
LOG_LEVEL=info
```

### 5. Compilar el proyecto

```bash
npm run build
```

Este comando ejecuta el compilador de TypeScript y genera los archivos JavaScript dentro de `build/`.

### 6. Ejecutar las pruebas

```bash
npm test
```

### 7. Iniciar el servidor

```bash
npm start
```

El servidor queda disponible como proceso stdio.

No es una aplicación web y no debe esperarse una URL como `localhost:3000`.

Para interactuar con sus herramientas debe utilizarse un cliente MCP.

---

## Variables de entorno

| Variable | Obligatoria | Valor por defecto | Descripción |
| --- | --- | --- | --- |
| GITHUB_TOKEN | Sí | Ninguno | Token utilizado para autenticar peticiones a GitHub. |
| LOG_LEVEL | No | info | Nivel mínimo de logging. |

Las variables son cargadas mediante dotenv y validadas con Zod.

El token debe existir y no puede estar vacío.

Los niveles de logging permitidos son:

```text
debug
info
warn
error
```

El archivo `env.ts` comprueba la configuración local. La validez real del token y sus permisos se comprueban al interactuar con GitHub.

Las variables también pueden ser proporcionadas directamente al proceso por el host MCP.

---

## Autenticación con GitHub

El proyecto utiliza un Personal Access Token (PAT) para autenticar las solicitudes.

### Generar un token

1. Iniciar sesión en GitHub.
2. Ingresar a Settings.
3. Seleccionar Developer settings.
4. Ingresar a Personal access tokens.
5. Generar un token.
6. Configurar los permisos correspondientes.
7. Copiar el token al archivo `.env` o a la configuración local del host MCP.

### Permisos

Se recomienda utilizar el principio de mínimo privilegio, concediendo únicamente los permisos necesarios.

| Funcionalidad | Permisos orientativos |
| --- | --- |
| Consultar repositorios | Acceso de lectura a los repositorios correspondientes. |
| Consultar commits | Contents: Read. |
| Crear commits | Contents: Read and write. |
| Crear ramas | Contents: Read and write. |
| Consultar issues | Issues: Read. |
| Crear, comentar o cerrar issues | Issues: Read and write. |
| Crear repositorios | Permisos de creación o administración correspondientes. |

Los permisos exactos dependen del tipo de token, la cuenta, la organización y los repositorios seleccionados.

En tokens clásicos, las operaciones sobre repositorios privados pueden requerir el scope `repo`.

El servidor no necesita permisos de creación de Pull Requests porque no implementa esa operación.

La autenticación identifica al usuario, mientras que la autorización determina qué acciones puede realizar.

---

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| npm install | Instala las dependencias. |
| npm ci | Instala las versiones fijadas en package-lock.json. |
| npm run build | Compila TypeScript a JavaScript. |
| npm start | Ejecuta el servidor compilado. |
| npm run dev | Ejecuta el servidor TypeScript mediante tsx. |
| npm test | Ejecuta las pruebas unitarias una vez. |
| npm run test:watch | Ejecuta Vitest en modo observación. |
| npm run inspector | Inicia MCP Inspector contra el servidor compilado. |

### Configuración de TypeScript

El archivo `tsconfig.json` utiliza las siguientes opciones principales:

| Opción | Valor |
| --- | --- |
| target | ES2022 |
| module | Node16 |
| moduleResolution | Node16 |
| rootDir | ./src |
| outDir | ./build |
| strict | true |
| esModuleInterop | true |
| skipLibCheck | true |
| declaration | true |
| forceConsistentCasingInFileNames | true |

La compilación incluye los archivos de `src` y excluye los tests, las dependencias y los archivos compilados.

El proyecto utiliza ES Modules mediante `"type": "module"` en `package.json`.

---

## Configuración de Antigravity

Antigravity permite configurar servidores MCP externos para extender las capacidades del agente.

### 1. Compilar el proyecto

```bash
npm run build
```

### 2. Obtener la ruta absoluta del proyecto

En macOS o Linux:

```bash
pwd
```

### 3. Configurar el servidor MCP

Abrir la sección de administración de servidores MCP de Antigravity y acceder a su configuración JSON.

Según la versión instalada, puede estar disponible en:

- Panel del agente.
- MCP Servers.
- Manage MCP Servers.
- View raw config.

La ubicación y los nombres de los menús pueden variar según la versión del host.

Agregar la siguiente configuración:

```json
{
  "mcpServers": {
    "github-pi5": {
      "command": "node",
      "args": [
        "/ruta/absoluta/github-mcp-server/build/server.js"
      ],
      "env": {
        "GITHUB_TOKEN": "TU_TOKEN_LOCAL",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

Si existen otros servidores configurados, agregar la entrada `github-pi5` sin eliminar las configuraciones existentes.

### Campos de configuración

| Campo | Descripción |
| --- | --- |
| github-pi5 | Identificador del servidor MCP dentro del host. |
| command | Ejecutable utilizado para iniciar el proceso. |
| args | Argumentos enviados a Node.js, incluyendo la ruta del servidor compilado. |
| env | Variables de entorno disponibles para el proceso. |

### 4. Verificar el funcionamiento

Reiniciar o recargar el servidor MCP desde Antigravity.

Solicitar:

```text
Verificá la conexión con GitHub y mostrame qué cuenta está autenticada.
```

El agente debería seleccionar la herramienta `health_check`.

### Actualizar el servidor después de modificar código

```bash
npm run build
```

Después, reiniciar el servidor MCP dentro de Antigravity.

Esto es necesario porque el host ejecuta el archivo compilado `build/server.js`, no directamente el código fuente de `src`.

---

## Herramientas disponibles

El servidor expone 11 herramientas:

| Herramienta | Categoría | Descripción |
| --- | --- | --- |
| create_repository | Repositorios | Crea un repositorio. |
| list_repositories | Repositorios | Lista repositorios. |
| create_issue | Issues | Crea un issue. |
| list_issues | Issues | Lista issues abiertos. |
| create_commit | Commits | Crea o actualiza un archivo. |
| create_branch | Ramas | Crea una rama. |
| list_commits | Commits | Consulta commits recientes. |
| add_comment_to_issue | Issues | Agrega un comentario. |
| close_issue | Issues | Cierra un issue. |
| health_check | Diagnóstico | Verifica conectividad y autenticación. |
| get_tool_metrics | Métricas | Consulta invocaciones por herramienta. |

### 1. create_repository

Crea un repositorio en la cuenta autenticada.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| name | string | Sí | - |
| description | string | No | "" |
| private | boolean | No | false |
| autoInit | boolean | No | true |

Ejemplo de argumentos:

```json
{
  "name": "inventario-api",
  "description": "API para gestionar inventarios",
  "private": true,
  "autoInit": true
}
```

Ejemplo de prompt:

> Creá un repositorio privado llamado inventario-api con un README inicial.

Endpoint utilizado mediante Octokit:

```typescript
octokit.rest.repos.createForAuthenticatedUser()
```

Respuesta:

- Nombre completo del repositorio.
- Visibilidad.
- URL.
- Rama principal.

---

### 2. list_repositories

Lista los repositorios accesibles para la cuenta autenticada, ordenados por última actualización descendente.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| visibility | string | No | all |
| perPage | number | No | 30 |

Valores permitidos para `visibility`:

- all
- public
- private

Ejemplo:

```json
{
  "visibility": "private",
  "perPage": 10
}
```

Prompt:

> Mostrame mis últimos 10 repositorios privados.

Método utilizado:

```typescript
octokit.rest.repos.listForAuthenticatedUser()
```

Esta herramienta utiliza caché durante cinco minutos.

Actualmente devuelve una página de resultados de hasta 100 repositorios, sin recorrer automáticamente todas las páginas.

---

### 3. create_issue

Crea un issue dentro de un repositorio.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| repo | string | Sí | - |
| title | string | Sí | - |
| owner | string | No | Usuario autenticado |
| body | string | No | "" |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "title": "Implementar autenticación",
  "body": "Agregar autenticación mediante JWT."
}
```

Prompt:

> Creá un issue en inventario-api para implementar autenticación mediante JWT.

Método utilizado:

```typescript
octokit.rest.issues.create()
```

---

### 4. list_issues

Lista los issues abiertos de un repositorio.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| repo | string | Sí | - |
| owner | string | No | Usuario autenticado |
| perPage | number | No | 30 |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "perPage": 20
}
```

Prompt:

> Mostrame los issues abiertos del repositorio inventario-api.

Método utilizado:

```typescript
octokit.rest.issues.listForRepo()
```

La API de GitHub puede incluir Pull Requests en la respuesta del endpoint de issues.

Por este motivo, el servidor filtra los elementos que contienen la propiedad `pull_request`.

Actualmente el estado se establece internamente como `open`.

---

### 5. create_commit

Permite crear un archivo nuevo o actualizar uno existente mediante un commit.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| repo | string | Sí | - |
| path | string | Sí | - |
| content | string | Sí | - |
| message | string | Sí | - |
| owner | string | No | Usuario autenticado |
| branch | string | No | Rama principal |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "path": "README.md",
  "content": "# Inventario API\nDocumentación inicial.",
  "message": "docs: actualizar README",
  "branch": "main"
}
```

Prompt:

> Actualizá el README de inventario-api con una descripción del proyecto.

Métodos utilizados:

```typescript
octokit.rest.repos.getContent()
octokit.rest.repos.createOrUpdateFileContents()
```

La herramienta devuelve:

- Ruta del archivo.
- Acción realizada.
- Mensaje del commit.
- SHA del commit.
- URL.

---

### 6. create_branch

Crea una rama utilizando como referencia una rama existente.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| repo | string | Sí | - |
| branch | string | Sí | - |
| fromBranch | string | No | Rama principal |
| owner | string | No | Usuario autenticado |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "branch": "feature/authentication",
  "fromBranch": "main"
}
```

Prompt:

> Creá la rama feature/authentication a partir de main.

Métodos utilizados:

```typescript
octokit.rest.repos.get()
octokit.rest.git.getRef()
octokit.rest.git.createRef()
```

La nueva rama apunta al SHA del commit correspondiente a la rama de origen.

---

### 7. list_commits

Consulta los commits recientes de un repositorio.

| Parámetro | Tipo | Obligatorio | Default |
| --- | --- | --- | --- |
| repo | string | Sí | - |
| owner | string | No | Usuario autenticado |
| perPage | number | No | 20 |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "perPage": 10
}
```

Prompt:

> Mostrame los últimos 10 commits del repositorio inventario-api.

Método utilizado:

```typescript
octokit.rest.repos.listCommits()
```

La respuesta incluye el SHA abreviado, la primera línea del mensaje, el autor, la fecha y la URL de cada commit.

---

### 8. add_comment_to_issue

Agrega un comentario a un issue existente.

| Parámetro | Tipo | Obligatorio |
| --- | --- | --- |
| repo | string | Sí |
| issueNumber | number | Sí |
| body | string | Sí |
| owner | string | No |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "issueNumber": 5,
  "body": "La implementación está lista para revisión."
}
```

Prompt:

> Comentá en el issue número 5 que la implementación está lista para revisión.

Método utilizado:

```typescript
octokit.rest.issues.createComment()
```

---

### 9. close_issue

Cierra un issue existente.

| Parámetro | Tipo | Obligatorio |
| --- | --- | --- |
| repo | string | Sí |
| issueNumber | number | Sí |
| owner | string | No |

Ejemplo:

```json
{
  "repo": "inventario-api",
  "issueNumber": 5
}
```

Prompt:

> Cerrá el issue número 5 de inventario-api.

Método utilizado:

```typescript
octokit.rest.issues.update()
```

La operación establece el estado del issue como `closed`.

---

### 10. health_check

Comprueba si el servidor puede conectarse a GitHub utilizando las credenciales configuradas.

No requiere parámetros.

```json
{}
```

Prompt:

> Verificá la conexión con GitHub y mostrame la cuenta autenticada.

Método utilizado:

```typescript
octokit.rest.users.getAuthenticated()
```

Devuelve:

- Estado de la conexión.
- Usuario autenticado.
- Fecha y hora de la comprobación.

---

### 11. get_tool_metrics

Devuelve la cantidad de invocaciones de cada herramienta durante la ejecución del proceso.

No requiere parámetros.

```json
{}
```

Prompt:

> Mostrame las métricas de utilización de las herramientas MCP.

Ejemplo ilustrativo:

```json
{
  "health_check": 1,
  "create_repository": 2,
  "list_repositories": 5,
  "create_issue": 3,
  "get_tool_metrics": 1
}
```

Esta herramienta no requiere realizar una petición a GitHub.

---

## Validación de datos

La aplicación utiliza Zod para validar los argumentos recibidos durante el runtime.

TypeScript permite verificar tipos durante el desarrollo y la compilación, pero sus anotaciones de tipos desaparecen al generar JavaScript.

Por este motivo, TypeScript no garantiza por sí solo que los datos externos recibidos durante la ejecución sean válidos.

Zod permite aplicar validaciones sobre los datos reales antes de ejecutar operaciones externas.

### Reglas implementadas

| Campo | Restricción |
| --- | --- |
| Nombre del repositorio | Entre 3 y 100 caracteres. |
| Caracteres del repositorio | Letras, números y guiones. |
| Guiones del repositorio | No puede comenzar ni terminar con guion. |
| Owner | Entre 1 y 39 caracteres alfanuméricos o guiones. |
| Descripción del repositorio | Máximo 350 caracteres. |
| Título de issue | Entre 1 y 256 caracteres. |
| Número de issue | Entero positivo. |
| Paginación | Entero entre 1 y 100. |
| Mensaje de commit | Entre 3 y 200 caracteres. |
| Ruta del archivo | Relativa, no vacía, sin barra inicial ni secuencias `..`. |
| Nombre de nueva rama | Entre 1 y 240 caracteres, con restricciones de formato. |
| Comentario de issue | Entre 1 y 65.536 caracteres. |

Estas restricciones corresponden a las reglas implementadas por el proyecto y no representan necesariamente todas las restricciones generales de GitHub.

### Ejemplo de schema

```typescript
export const repoNameSchema = z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-zA-Z0-9-]+$/)
    .refine(
        (val) =>
            !val.startsWith('-') &&
            !val.endsWith('-')
    );
```

### Función validateInput

La función `validateInput` recibe un schema y un dato de tipo `unknown`.

Utiliza `safeParse` para comprobar si los argumentos cumplen las reglas.

Si la validación es exitosa, devuelve los datos validados y normalizados.

Si falla, genera un `ValidationError`.

### Validación en dos niveles

La validación se realiza tanto en `executeToolCall` como en las funciones correspondientes de `operations.ts`.

Esto permite proteger:

1. La entrada de solicitudes MCP.
2. La ejecución directa de las funciones de operación desde otros módulos.

### Diferencia entre inputSchema y Zod

El `inputSchema` del catálogo describe los argumentos que el cliente MCP puede enviar.

Zod verifica que los datos efectivamente recibidos cumplan las reglas establecidas.

El catálogo orienta al modelo. La validación protege la ejecución.

---

## Patrón Singleton

El archivo `src/github/client.ts` implementa el patrón Singleton para administrar la instancia de Octokit.

Este patrón permite crear una única instancia y reutilizarla durante la vida del proceso.

```typescript
let octokitInstance: Octokit | null = null;

export function getOctokitClient(): Octokit {
    if (!octokitInstance) {
        const { GITHUB_TOKEN } = getEnv();

        octokitInstance = new Octokit({
            auth: GITHUB_TOKEN,
            userAgent: 'github-mcp-server-pi5/1.0.0'
        });
    }

    return octokitInstance;
}
```

La primera vez que se solicita el cliente, se crea una instancia de Octokit configurada con el token.

Las siguientes operaciones reutilizan esa instancia.

```mermaid
flowchart LR
    A[Crear repositorio] --> D[Singleton Octokit]
    B[Crear issue] --> D
    C[Listar commits] --> D
    D --> E[GitHub API]
```

### Ventajas

- Evita crear múltiples instancias innecesarias.
- Centraliza la configuración de autenticación.
- Facilita la reutilización.
- Reduce duplicación de código.
- Facilita el reemplazo del cliente mediante mocks.

La instancia se almacena en memoria y se pierde cuando termina el proceso.

Reutilizar una instancia de Octokit no significa mantener una sesión HTTP permanente. Cada petición a GitHub debe incluir las credenciales correspondientes.

---

## Sistema de manejo de errores

El proyecto implementa una jerarquía de errores personalizados.

```text
Error
└── AppError
    ├── ValidationError
    ├── AuthenticationError
    ├── GitHubAPIError
    └── NetworkError
```

| Error | Descripción |
| --- | --- |
| AppError | Clase base de errores personalizados. |
| ValidationError | Los datos no cumplen las reglas de validación. |
| AuthenticationError | Problemas relacionados con credenciales o permisos. |
| GitHubAPIError | Errores provenientes de la API de GitHub. |
| NetworkError | Problemas de conectividad reconocidos por el clasificador. |

### Clasificación de errores HTTP

| Código | Significado | Comportamiento |
| --- | --- | --- |
| 401 | Unauthorized | Informa problemas de autenticación. |
| 403 | Forbidden | Diferencia permisos insuficientes de rate limit. |
| 404 | Not Found | Informa que el recurso no fue encontrado. |
| 422 | Unprocessable Entity | Informa datos u operaciones rechazadas. |
| 429 | Too Many Requests | Aplica la estrategia de rate limit. |
| 5xx | Server Error | Permite reintentos ante fallos del servidor externo. |

### Errores MCP

Cuando una herramienta falla, el servidor devuelve una respuesta con `isError: true`.

Ejemplo ilustrativo:

```json
{
  "isError": true,
  "content": [
    {
      "type": "text",
      "text": "Datos de entrada inválidos: name: El nombre del repositorio debe tener al menos 3 caracteres."
    }
  ]
}
```

El objetivo es ofrecer mensajes comprensibles y evitar que una excepción controlada termine el proceso completo.

---

## Retry y Exponential Backoff

El proyecto implementa la función `withRetry` para recuperarse de determinados errores transitorios.

El retry permite repetir una operación cuando existe la posibilidad de que el fallo desaparezca.

El Exponential Backoff aumenta progresivamente el tiempo de espera entre reintentos.

### Configuración general

| Parámetro | Valor |
| --- | --- |
| Intento inicial | 1 |
| Reintentos adicionales | Hasta 2 |
| Intentos totales | Hasta 3 |
| Espera base | 1.000 ms |
| Primer reintento | 1 segundo nominal |
| Segundo reintento | 2 segundos nominal |

La fórmula utilizada es:

```text
delay = baseDelayMs × 2^attempt
```

### Errores que pueden reintentarse

- Fallos de red reconocidos.
- Errores HTTP 5xx.
- Errores de rate limit.

### Errores que no se reintentan normalmente

- Credenciales inválidas.
- Permisos insuficientes.
- Errores de validación.
- Recursos inexistentes.
- Operaciones rechazadas mediante HTTP 422.

### Rate limit externo

Cuando GitHub devuelve información sobre el tiempo de espera, el sistema puede considerar:

- `Retry-After`
- `X-RateLimit-Reset`
- `X-RateLimit-Remaining`

El tiempo de espera se calcula tomando el mayor valor entre el backoff exponencial y el tiempo indicado por GitHub.

Si GitHub indica una espera superior a 15 segundos, se interrumpen los reintentos y se informa el error al usuario.

El health check utiliza una configuración específica de un reintento adicional y una espera base de 500 milisegundos.

---

## Rate Limiter

El archivo `src/utils/rateLimiter.ts` implementa un limitador interno compartido.

```typescript
const MIN_INTERVAL_MS = 200;
```

Su objetivo es evitar el envío de demasiadas peticiones consecutivas a GitHub.

### Funcionamiento

- Las solicitudes esperan su turno mediante una cola de promesas.
- Se calcula el tiempo disponible para ejecutar la próxima petición.
- Si corresponde, se aplica una espera.
- Se actualiza el momento permitido para el siguiente turno.

El intervalo mínimo es de 200 milisegundos, equivalente aproximadamente a cinco inicios de petición por segundo.

Este control se aplica desde `withRetry`, por lo que también afecta a los reintentos.

El rate limiter no obliga a que una solicitud finalice antes de iniciar otra y no reemplaza los límites propios de GitHub.

### Diferencia entre Rate Limiter y Retry

| Rate Limiter | Retry |
| --- | --- |
| Actúa antes de iniciar una petición. | Actúa después de detectar determinados fallos. |
| Controla la frecuencia de las solicitudes. | Permite recuperarse de errores transitorios. |
| Tiene una espera mínima entre turnos. | Utiliza esperas progresivas entre intentos. |
| Busca prevenir saturación. | Busca recuperar operaciones fallidas. |

El estado del limitador es local a cada proceso.

---

## Sistema de caché

El proyecto implementa dos mecanismos de caché en memoria.

### Caché del usuario autenticado

Cuando una operación no recibe el parámetro `owner`, el sistema consulta el usuario autenticado.

```typescript
octokit.rest.users.getAuthenticated()
```

El nombre del usuario obtenido se almacena en memoria.

Las operaciones posteriores pueden reutilizarlo sin volver a consultar el perfil.

Si se especifica un `owner`, se utiliza el propietario indicado.

Esto permite trabajar con repositorios personales o de organizaciones cuando el token dispone de los permisos necesarios.

### Caché de repositorios

La herramienta `list_repositories` almacena temporalmente los resultados.

```typescript
const REPOSITORY_CACHE_TTL_MS = 5 * 60 * 1000;
```

TTL significa Time To Live.

La duración de la caché es de cinco minutos.

La clave se construye a partir de los parámetros:

```typescript
const cacheKey = `${input.visibility}:${input.perPage}`;
```

Por ejemplo:

```text
all:30
private:10
public:20
```

### Cache hit

Si existe una entrada vigente para la misma combinación de parámetros, se devuelven los datos almacenados sin realizar una nueva petición.

### Cache miss

Si no existe una entrada válida, se consulta GitHub y se almacena el nuevo resultado.

### Invalidación

Cuando se crea exitosamente un repositorio, se limpia la caché de listados para evitar devolver resultados desactualizados.

### Ventajas

- Reduce llamadas externas.
- Mejora el tiempo de respuesta.
- Reduce consumo de cuota.
- Evita consultas repetidas.

La caché se pierde cuando se reinicia el servidor.

Los cambios realizados externamente pueden no reflejarse hasta que expire o se invalide la entrada correspondiente.

---

## Health Check

La herramienta `health_check` permite verificar si la aplicación puede interactuar con GitHub.

Realiza una consulta al perfil autenticado utilizando el token configurado.

Devuelve una estructura que contiene:

```typescript
{
    status: 'ok',
    authenticatedAs: string,
    checkedAt: string
}
```

Ejemplo ilustrativo de respuesta al usuario:

```text
Conexión con GitHub: ok
Cuenta autenticada: usuario-ejemplo
Verificado: 2026-12-09T12:00:00.000Z
```

Esta herramienta permite detectar problemas básicos de conectividad y autenticación.

Un health check exitoso no garantiza que el token tenga permisos para ejecutar todas las operaciones disponibles.

No se implementa como endpoint HTTP, sino como una herramienta MCP.

---

## Métricas de utilización

El servidor almacena métricas de invocaciones mediante una estructura:

```typescript
const toolUsageCounts: Record<string, number> = {};
```

Cada vez que se invoca una herramienta, se incrementa su contador.

La herramienta `get_tool_metrics` devuelve una copia de los valores acumulados.

### Características

- Conteo por nombre de herramienta.
- Incluye invocaciones exitosas y fallidas.
- Puede registrar nombres de herramientas desconocidas.
- Contabiliza las llamadas a la propia herramienta de métricas.
- No requiere consultas a GitHub.
- No utiliza almacenamiento persistente.

Las métricas se reinician cuando termina el proceso.

Actualmente no registran tiempos de ejecución ni tasas de éxito y error por separado.

---

## Sistema de logging

El servidor implementa cuatro niveles de registro.

| Nivel | Descripción |
| --- | --- |
| debug | Información detallada de diagnóstico. |
| info | Eventos normales de ejecución. |
| warn | Advertencias y situaciones recuperables. |
| error | Errores de ejecución. |

Ejemplo ilustrativo:

```text
[2026-12-09T12:00:00.000Z] [INFO] GitHub MCP Server iniciado
[2026-12-09T12:00:01.000Z] [DEBUG] Cliente de Octokit inicializado
[2026-12-09T12:00:02.000Z] [INFO] Ejecutando create_repository
```

Para activar el modo detallado:

```dotenv
LOG_LEVEL=debug
```

### Separación de canales

Todos los logs se escriben mediante:

```typescript
process.stderr.write()
```

Esto evita interferir con los mensajes JSON-RPC transportados por `stdout`.

Utilizar `console.log` dentro del proceso podría introducir contenido ajeno al protocolo y provocar errores de comunicación con el cliente MCP.

El logger también incorpora mecanismos de enmascaramiento de formatos conocidos de tokens de GitHub.

Estos mecanismos no sustituyen la responsabilidad de evitar registrar información sensible.

El modo debug registra argumentos recibidos por las herramientas, por lo que debe utilizarse con precaución.

---

## Funcionamiento de create_commit

La herramienta `create_commit` representa uno de los flujos más completos del proyecto.

```mermaid
flowchart TD
    A[Recibir argumentos] --> B[Validar con Zod]
    B --> C[Obtener cliente Octokit]
    C --> D[Resolver owner]
    D --> E[Consultar contenido existente]
    E --> F{Resultado de lectura}
    F -->|Archivo existente| G[Obtener SHA del archivo]
    F -->|HTTP 404| H[Preparar creación]
    F -->|Otro error| I[Devolver error]
    G --> J[Codificar contenido en Base64]
    H --> J
    J --> K[Crear o actualizar archivo]
    K --> L[Obtener resultado del commit]
    L --> M[Devolver respuesta MCP]
```

### 1. Validación

Se comprueba que los argumentos cumplan las reglas correspondientes.

### 2. Obtención del cliente

Se reutiliza la instancia de Octokit mediante `getOctokitClient`.

### 3. Resolución del owner

Se utiliza el propietario indicado o se obtiene el usuario autenticado.

### 4. Consulta del archivo

Se utiliza `getContent` para determinar si existe un archivo en la ruta indicada.

Si la ruta corresponde a un directorio u otro contenido que no sea un archivo, la operación genera un error.

Si la consulta devuelve HTTP 404, el flujo continúa intentando crear el archivo.

Un 404 también puede estar relacionado con un repositorio inexistente o sin acceso. En esos casos, la petición de escritura deberá resolver el error correspondiente.

### 5. Obtención del SHA

Cuando el archivo existe, se obtiene el SHA de su contenido actual.

GitHub requiere este identificador para actualizar un archivo existente.

Esto contribuye a evitar sobrescribir una versión que haya sido modificada después de la lectura inicial.

### 6. Codificación Base64

El contenido se convierte al formato requerido por la API de GitHub.

```typescript
const base64Content = Buffer.from(
    input.content,
    'utf-8'
).toString('base64');
```

Base64 es un mecanismo de codificación, no de cifrado.

### 7. Creación o actualización

Se utiliza:

```typescript
octokit.rest.repos.createOrUpdateFileContents()
```

Si el archivo existe, se incluye su SHA.

Si no existe, se solicita su creación sin ese parámetro.

### 8. Resultado

La función devuelve un objeto `CommitResult` con la información relevante del commit.

---

## Testing

El proyecto utiliza Vitest para verificar el comportamiento de los módulos principales.

Las pruebas se encuentran dentro de la carpeta `tests`.

```text
tests/
├── schemas.test.ts
└── operations.test.ts
```

### Ejecutar todas las pruebas

```bash
npm test
```

### Ejecutar pruebas en modo observación

```bash
npm run test:watch
```

### Distribución de pruebas

Actualmente existen 17 casos de prueba definidos.

| Archivo | Cantidad |
| --- | --- |
| schemas.test.ts | 5 |
| operations.test.ts | 12 |
| Total | 17 |

### Pruebas de schemas

Verifican:

- Argumentos válidos y valores por defecto.
- Nombres inválidos de repositorios.
- Rutas inválidas de archivos.
- Restricciones de paginación.
- Restricciones de ramas y comentarios.

### Pruebas de operaciones

Verifican:

- Creación de repositorios.
- Listado y transformación de repositorios.
- Resolución automática del owner.
- Creación de issues.
- Exclusión de Pull Requests.
- Creación y actualización de archivos.
- Manejo de errores de autenticación.
- Manejo de errores HTTP 404 y 422.
- Reintentos ante rate limit.
- Creación de ramas.
- Listado de commits.
- Comentarios y cierre de issues.
- Comportamiento de la caché.

Algunos casos comprueban más de un comportamiento.

### Uso de mocks

El cliente Octokit se reemplaza por una implementación simulada.

```typescript
vi.mock('../src/github/client.js', () => ({
    getOctokitClient: vi.fn(),
}));
```

Esto permite:

- Simular respuestas exitosas.
- Simular respuestas con errores.
- Verificar los argumentos enviados.
- Evitar peticiones reales a GitHub.
- Evitar modificaciones reales en repositorios.
- Ejecutar pruebas sin credenciales reales.

### Alcance de las pruebas

Las pruebas unitarias verifican el comportamiento del código de manera aislada.

No garantizan:

- Disponibilidad real de GitHub.
- Validez de un token real.
- Permisos efectivos sobre repositorios.
- Configuración correcta de Antigravity.
- Funcionamiento completo de una integración real.

El health check, las métricas y el rate limiter interno no disponen de suites unitarias específicas en la versión actual.

Por este motivo, se recomienda complementar las pruebas unitarias con MCP Inspector y pruebas de integración controladas.

---

## Seguridad

El proyecto contempla diferentes mecanismos para proteger la ejecución y las credenciales.

### Variables de entorno

El token de GitHub no debe escribirse directamente dentro del código fuente.

Se obtiene mediante variables de entorno.

### Archivos excluidos

El archivo `.gitignore` contempla:

```gitignore
node_modules/
build/
.env
.env.*
!.env.example
coverage/
*.log
.DS_Store
```

### Validación previa

Los argumentos externos son validados antes de ejecutar las operaciones correspondientes.

### Principio de mínimo privilegio

El token debe disponer únicamente de los permisos necesarios.

### Protección de credenciales

El logger incorpora mecanismos para enmascarar formatos conocidos de tokens.

No deben registrarse ni compartirse credenciales, encabezados de autenticación o información sensible.

### Autorización externa

La autorización definitiva de cada operación corresponde a GitHub.

El servidor no implementa un sistema propio de autorización por usuario ni verifica anticipadamente todos los permisos.

### Operaciones de escritura

La creación de repositorios, commits, ramas, issues y comentarios produce modificaciones reales.

Se recomienda utilizar repositorios de prueba durante el desarrollo y las demostraciones.

### Exposición accidental de credenciales

Si un token fue publicado, compartido o incluido accidentalmente en un repositorio:

1. Revocar el token.
2. Generar uno nuevo.
3. Actualizar la configuración local.
4. Revisar el historial del repositorio.

Eliminar un token de un archivo no garantiza que desaparezca del historial de Git.

---

## Extensibilidad

La arquitectura modular permite incorporar nuevas herramientas sin modificar la inicialización general del servidor.

### Agregar una nueva herramienta

Por ejemplo, incorporar una herramienta llamada `reopen_issue`.

El procedimiento recomendado es:

1. Definir su schema en `src/schemas/github.schema.ts`.
2. Implementar la operación en `src/github/operations.ts`.
3. Importar el schema y la operación en `src/tools/index.ts`.
4. Agregar el descriptor en `GITHUB_TOOLS`.
5. Incorporar el nuevo `case` en `executeToolCall`.
6. Definir el formato de respuesta.
7. Incorporar tipos adicionales si son necesarios.
8. Agregar pruebas unitarias.
9. Actualizar la documentación.
10. Compilar y reiniciar el servidor.

### Relación entre módulos

```mermaid
flowchart TD
    A[Nueva herramienta] --> B[Schema Zod]
    B --> C[Operación GitHub]
    C --> D[Descriptor MCP]
    D --> E[Dispatch]
    E --> F[Pruebas]
    F --> G[Documentación]
    G --> H[Build y reinicio]
```

No es necesario modificar `server.ts` al incorporar una herramienta convencional, ya que este archivo registra los handlers generales mediante `registerTools`.

### Modificar una herramienta existente

Si se quisiera agregar un filtro de estado a `list_issues`, sería necesario modificar:

- El schema de Zod.
- El inputSchema del catálogo MCP.
- La lógica de la operación.
- Las pruebas correspondientes.
- La documentación.

Este cambio permitiría extender la funcionalidad actual para consultar issues abiertos, cerrados o todos.

Se trata de un ejemplo de extensión futura, no de una funcionalidad actualmente implementada.

### Principios de diseño aplicados

- Separación de responsabilidades.
- Modularidad.
- Reutilización de código.
- Centralización de errores.
- Validación en runtime.
- Reducción del acoplamiento.
- Facilidad de testing.
- Extensibilidad.

---

## Resolución de problemas

| Problema | Posible solución |
| --- | --- |
| El servidor no inicia | Verificar Node.js, dependencias y archivos compilados. |
| Antigravity no encuentra las tools | Revisar la configuración MCP y la ruta absoluta de build/server.js. |
| Token vacío | Configurar GITHUB_TOKEN en el entorno correspondiente. |
| Error 401 | Verificar que el token no esté vencido o revocado. |
| Error 403 | Revisar permisos, acceso al repositorio y posibles límites de API. |
| Error 404 | Verificar owner, repositorio, recurso y permisos. |
| Error 422 | Revisar argumentos y restricciones de GitHub. |
| Error 429 | Esperar el tiempo indicado antes de repetir la operación. |
| ValidationError | Revisar los campos enviados y el schema correspondiente. |
| Herramienta desconocida | Revisar la coincidencia entre el nombre del descriptor y el case. |
| Cambios no reflejados | Recompilar y reiniciar el servidor MCP. |
| Problemas de comunicación MCP | Verificar que stdout no contenga logs ajenos al protocolo. |
| Listado desactualizado | Considerar el TTL de cinco minutos de la caché. |
| Error de compilación | Revisar tipos, imports y configuración de TypeScript. |

### MCP Inspector

Para inspeccionar el servidor de manera independiente del host:

```bash
npm run build
npm run inspector
```

MCP Inspector permite descubrir las herramientas, revisar sus argumentos, solicitar su ejecución y observar las respuestas.

Las herramientas de escritura ejecutadas mediante Inspector también pueden producir cambios reales en GitHub.

---

## Limitaciones actuales

- El servidor utiliza un único token por proceso.
- No dispone de un selector interactivo de múltiples cuentas.
- El transporte implementado es stdio.
- No expone un endpoint HTTP público.
- Las métricas no son persistentes.
- La caché se almacena en memoria.
- El rate limiter no se comparte entre diferentes procesos.
- No dispone de una base de datos.
- Los listados no recorren automáticamente todas las páginas disponibles.
- La herramienta list_issues solo consulta issues abiertos.
- La herramienta create_commit trabaja con un archivo de texto por operación.
- No dispone de herramientas para crear o fusionar Pull Requests.
- No implementa mecanismos propios de idempotencia.
- No implementa verificación anticipada de permisos por endpoint.
- No genera automáticamente el catálogo MCP desde los schemas de Zod.
- Las pruebas unitarias no sustituyen las pruebas de integración.

---

## Mejoras futuras

Como posibles evoluciones del proyecto se contemplan:

- Soporte para múltiples cuentas de GitHub.
- Incorporación de nuevas herramientas MCP.
- Creación y gestión de Pull Requests.
- Gestión de archivos múltiples mediante un mismo commit.
- Paginación automática.
- Filtros adicionales para issues y commits.
- Persistencia de métricas.
- Dashboard de utilización.
- Métricas de latencia y errores.
- Caché distribuida.
- Rate limiter configurable.
- Verificación anticipada de permisos.
- Estrategias de idempotencia para operaciones de escritura.
- Mayor cobertura de pruebas unitarias.
- Pruebas de integración automatizadas.
- Pipeline de integración continua mediante GitHub Actions.
- Contenedorización mediante Docker.
- Incorporación de transporte MCP remoto.
- Generación automática de documentación a partir de schemas.
- Confirmación explícita para operaciones sensibles.

Estas mejoras no forman parte de la implementación actual.

---

## Demostración

Para realizar una demostración del funcionamiento del servidor se propone la siguiente secuencia.

### 1. Verificar la conexión

```text
Verificá mi conexión con GitHub.
```

### 2. Crear un repositorio

```text
Creá un repositorio privado llamado demo-mcp-server con un README inicial.
```

### 3. Listar repositorios

```text
Mostrame mis repositorios privados.
```

### 4. Crear un issue

```text
Creá un issue en demo-mcp-server para implementar autenticación.
```

### 5. Crear una rama

```text
Creá una rama llamada feature/authentication desde main en demo-mcp-server.
```

### 6. Crear un commit

```text
Agregá un archivo documentation.md en la rama feature/authentication con una descripción del proyecto.
```

### 7. Listar commits

```text
Mostrame los últimos 10 commits del repositorio demo-mcp-server.
```

### 8. Comentar y cerrar un issue

```text
Comentá en el issue correspondiente que la implementación está finalizada y después cerralo.
```

### 9. Consultar métricas

```text
Mostrame cuántas veces se utilizó cada herramienta.
```

### 10. Ejecutar las pruebas

```bash
npm test
```

Esta demostración permite presentar la integración con el agente, las operaciones sobre GitHub, la autenticación, la validación, las métricas y el testing.

---

## Documentación de referencia

- [Model Context Protocol](https://modelcontextprotocol.io/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [GitHub REST API](https://docs.github.com/en/rest)
- [Octokit](https://github.com/octokit/octokit.js)
- [Node.js](https://nodejs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)
- [dotenv](https://github.com/motdotla/dotenv)
- [MCP Inspector](https://github.com/modelcontextprotocol/inspector)

---

## Información del proyecto

- Proyecto: GitHub MCP Server.
- Versión: 1.0.0.
- Categoría: Proyecto Integrador Backend.
- Institución: Henry.
- Lenguaje principal: TypeScript.
- Entorno de ejecución: Node.js.
- Protocolo de integración: MCP.
- Servicio externo: GitHub REST API.

---

## Conclusión

GitHub MCP Server demuestra cómo integrar agentes de inteligencia artificial con servicios externos mediante una arquitectura backend modular y extensible.

La implementación permite transformar instrucciones en lenguaje natural en operaciones concretas sobre GitHub, manteniendo una separación entre la interpretación del usuario, el protocolo de comunicación, la validación de argumentos y la ejecución de las acciones.

Mediante TypeScript, Zod, Octokit, MCP SDK y Vitest, el proyecto incorpora mecanismos de validación, reutilización de componentes, manejo de errores, control de peticiones, caché y testing.

El resultado es una solución que facilita la automatización de tareas sobre GitHub y proporciona una base para incorporar nuevas herramientas e integraciones en futuras versiones.
