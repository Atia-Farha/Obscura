import app from "./app";
import { config } from "./config";
import { initJobs } from "./jobs/boss";
import { prisma } from "./lib/prisma";
import { seedAll } from "./utils/seed";

const PORT = config.port;

const main = async () => {
  try {
    await prisma.$connect();
    console.log("Connected to the database successfully.");

    await seedAll();

    await initJobs();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

main();
