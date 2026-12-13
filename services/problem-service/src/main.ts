import app from "./app.js";
import { config } from "./config.js";

app.listen(config.port, () => {
  console.log(`Problem Service is running on port ${config.port}`);
});
