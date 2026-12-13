import app from "./app.js";

const PORT: number = 3001;

app.listen(PORT, () => {
  console.log(`Problem Service is running on port ${PORT}`);
});
