import app from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

if (!process.env.VERCEL) {
  app.listen(env.PORT, () => {
    logger.info(`EPIC Snacks API listening on ${env.PORT}`);
  });
}
