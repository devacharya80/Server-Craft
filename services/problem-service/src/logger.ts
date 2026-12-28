import { createLogger } from "@servercraft/shared/logger";

import { config } from "./config.js";

export const logger = createLogger("problem-service", config.logLevel);
