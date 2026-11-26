import { env } from './config/env.js';
import { createApp } from './app.js';

createApp().listen(env.port, () => {
  console.log(`API lista en http://localhost:${env.port}/api`);
});
