import cors from 'cors';
import express from 'express';

export function createApp({ origins = ['http://localhost:5173', 'http://localhost:4173'] } = {}) {
  const app = express();
  const candidates = [
    { id: 1, name: 'Ana' },
    { id: 2, name: 'Luis' },
  ];
  let nextId = 3;

  app.disable('x-powered-by');
  app.use(cors({ origin: origins, methods: ['GET', 'POST'] }));
  app.use(express.json({ limit: '8kb' }));

  app.get('/candidates', (_request, response) => {
    response.set('Cache-Control', 'no-store').json(candidates);
  });

  app.post('/candidates', (request, response) => {
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';

    if (!name) {
      return response.status(400).json({ message: 'Ingresa un nombre válido.' });
    }

    const candidate = { id: nextId++, name };
    candidates.push(candidate);
    return response.status(201).json(candidate);
  });

  app.use((_request, response) => {
    response.status(404).json({ message: 'Ruta no encontrada.' });
  });

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') {
      return response.status(400).json({ message: 'El cuerpo debe ser JSON válido.' });
    }
    if (error.type === 'entity.too.large') {
      return response.status(413).json({ message: 'La solicitud supera el tamaño permitido.' });
    }
    if (error.status === 415) {
      return response.status(415).json({ message: 'El formato del cuerpo no es compatible.' });
    }
    if (error.status === 400) {
      return response.status(400).json({ message: 'El cuerpo de la solicitud no es válido.' });
    }
    console.error(error);
    return response.status(500).json({ message: 'Ocurrió un error interno.' });
  });

  return app;
}
