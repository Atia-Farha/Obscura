import { PgBoss } from "pg-boss";
import { config } from "../config";
import { registerCleanupJobs } from "./cleanup";

export const boss = new PgBoss({
  connectionString: config.database_url,
});

boss.on("error", (error) => console.error("pg-boss Error:", error));

export const initJobs = async () => {
  try {
    await boss.start();
    console.log(" pg-boss Job Scheduler Started");
    await registerCleanupJobs();
  } catch (error) {
    console.error("Failed to start pg-boss scheduler:", error);
  }
};
