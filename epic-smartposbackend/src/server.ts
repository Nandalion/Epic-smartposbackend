import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

const app = createApp();
app.listen(env.PORT, () => {
  logger.info(`EPIC Snacks API listening on ${env.PORT}`);
});
