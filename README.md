# Directorio de candidatos

[![CI/CD](https://github.com/sebasgomezg/candidate-directory-fullstack/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/sebasgomezg/candidate-directory-fullstack/actions/workflows/ci.yml)

Aplicación web de una sola pantalla para consultar y registrar candidatos. La API inicia con Ana y Luis y conserva los registros nuevos en memoria hasta que se reinicia el backend.

[Abrir la demostración](https://sebasgomezg.github.io/candidate-directory-fullstack/) · [Consultar la API pública](https://candidate-directory-api.onrender.com/candidates)

## Vista previa

![Directorio en escritorio con tres candidatos y confirmación del alta de Valeria Ejemplo](docs/directorio-escritorio.png)

## Ejecución local

Necesitas Git, Node.js 22.13+ de la serie 22 o Node.js 24+, y npm.

```bash
git clone https://github.com/sebasgomezg/candidate-directory-fullstack.git
cd candidate-directory-fullstack
npm ci
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173). La API queda disponible en [http://localhost:3000/candidates](http://localhost:3000/candidates).

Para iniciar los servicios por separado, ejecuta un comando en cada terminal desde la raíz.

```bash
npm run dev:backend
npm run dev:frontend
```

Los valores locales funcionan sin configuración adicional. Si necesitas cambiarlos, copia los archivos `.env.example` de cada directorio a `.env` antes de iniciar.

| Variable | Ubicación | Predeterminado |
| --- | --- | --- |
| `PORT` | `backend/.env` | `3000` |
| `FRONTEND_ORIGINS` | `backend/.env` | `http://localhost:5173,http://localhost:4173` |
| `VITE_API_URL` | `frontend/.env` | `http://localhost:3000` |

Si los puertos predeterminados están ocupados, define `PORT=3100` y `FRONTEND_ORIGINS=http://localhost:5180` en `backend/.env`, y `VITE_API_URL=http://localhost:3100` en `frontend/.env`. Ejecuta `npm run dev:backend` y `npm run dev -w frontend -- --port 5180` en terminales separadas y abre [http://localhost:5180](http://localhost:5180).

## API

| Método y ruta | Comportamiento |
| --- | --- |
| `GET /candidates` | `200` con el listado actual, inicialmente Ana y Luis. |
| `POST /candidates` | Recibe JSON como `{"name":"Sebastián"}`. Responde `201` con el candidato y su ID, o `400` si la entrada es inválida. |

## Pruebas y compilación

```bash
npm run lint
npm test
npm run build
npm audit
```

GitHub Actions ejecuta `npm ci`, ESLint, las pruebas, el build y `npm audit --audit-level=high` en cada push y pull request. Las vulnerabilidades altas o críticas bloquean el pipeline.

## Decisiones técnicas

Express sirve la API y valida el nombre antes de asignar un ID. CORS permite los orígenes configurados. React y Vite mantienen una sola pantalla con CSS y un cliente Fetch separado de los componentes. Tras confirmar un alta, la pantalla vuelve a consultar la API para actualizar el listado y el contador. Lucide aporta iconos y Manrope se sirve con los recursos locales del frontend. npm workspaces permite instalar desde la raíz con un solo archivo de bloqueo.

## CI/CD y despliegue

GitHub Pages sirve el frontend estático y Render Free aloja Express. Con CI aprobado en `main`, el pipeline compila Vite con la ruta de Pages y `PUBLIC_API_URL`, despliega ese mismo commit en Render y publica el artefacto cuando la API responde con el CORS esperado. Después comprueba Pages, el listado y el preflight de alta mediante solicitudes de solo lectura (`GET` y `OPTIONS`).

### Activación inicial

1. En [Render](https://dashboard.render.com/), selecciona **New → Blueprint** y usa la URL pública del repositorio. Revisa `render.yaml` antes de aplicarlo desde un `main` con CI aprobado. El Blueprint crea un servicio Web **Free** con **Auto-Deploy Off**. En **Blueprint → Settings**, deja también **Auto Sync** en **No**. Render asigna `PORT` y el Blueprint autoriza el origen de Pages.
2. En GitHub, verifica que **Settings → Pages → Source** esté en **GitHub Actions**. En **Settings → Secrets and variables → Actions → Variables**, crea `RENDER_SERVICE_ID` con el ID `srv-…` y `PUBLIC_API_URL` con la URL HTTPS que muestra Render, sin añadir `/candidates`.
3. En Render, crea una clave del workspace con **Services → Read** y **Deploys → Run**. Guárdala como `RENDER_API_KEY` en **GitHub → Settings → Environments → github-pages → Environment secrets**.
4. Crea la variable de repositorio `PUBLISH_DEMO` con valor `true` para habilitar las publicaciones. Luego ejecuta **Actions → CI/CD → Run workflow** sobre `main`. Esa ejecución vuelve a pasar por CI.

El listado vive en memoria y vuelve a Ana y Luis cuando el backend se reinicia o se despliega. Render Free también puede suspender el proceso por inactividad. Si la primera consulta tras un periodo sin tráfico agota su tiempo de espera, espera a que la API arranque y pulsa **Reintentar**. Usa solo nombres ficticios en la demostración.
