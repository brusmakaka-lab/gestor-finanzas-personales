import { app } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./lib/prisma.js";

await prisma.$connect();
const server = app.listen(config.port, "127.0.0.1", () => {
  console.log(`API disponible en http://localhost:${config.port}/api`);
});
server.on("error", async (error) => {
  console.error(`No se pudo iniciar el servidor: ${error.message}`);
  await prisma.$disconnect();
  process.exit(1);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
