import { createConfiguredApp, createNestExpressHandler } from './app-factory';

export { createConfiguredApp, createNestExpressHandler };

async function bootstrap() {
  const app = await createConfiguredApp();
  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`Sugandhini Spices API listening on http://localhost:${port}/api/v1`);
  console.log(`Swagger API Docs available at http://localhost:${port}/api/docs`);
}

if (require.main === module) {
  bootstrap();
}
