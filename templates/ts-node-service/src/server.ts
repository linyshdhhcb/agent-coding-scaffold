import { app } from "./app.js";
const api = app();
const address = await api.listen({
  port: Number(process.env.PORT ?? 3000),
  host: "127.0.0.1",
});
console.log(address);
process.once("SIGTERM", () => {
  void api.close();
});
