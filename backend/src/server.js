import { createApp } from './app.js';

const port = Number(process.env.PORT || 3000);
const origins = process.env.FRONTEND_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean);

createApp({ origins }).listen(port, () => {
  console.log(`API disponible en el puerto ${port}`);
});
