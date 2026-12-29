# Directorio de candidatos

Aplicación web de una sola pantalla para consultar y registrar candidatos. La API inicia con Ana y Luis y conserva los registros nuevos en memoria hasta que se reinicia el backend.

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

GitHub Actions verifica la instalación, el análisis estático, las pruebas y la compilación en cada push y pull request.

## Decisiones técnicas

Express sirve la API y valida el nombre antes de asignar un ID. CORS permite los orígenes configurados. React y Vite mantienen una sola pantalla con CSS y un cliente Fetch separado de los componentes. Tras confirmar un alta, la pantalla vuelve a consultar la API para actualizar el listado y el contador. Lucide aporta iconos y Manrope se sirve con los recursos locales del frontend. npm workspaces permite instalar desde la raíz con un solo archivo de bloqueo.

## Despliegue

Para desplegar, sirve `frontend/dist` como sitio estático y ejecuta Express con `npm run start -w backend`. Define `VITE_API_URL` antes de compilar y configura `FRONTEND_ORIGINS` con el origen del sitio. El almacenamiento vive en un solo proceso, por lo que reiniciar el backend restablece los datos iniciales.
