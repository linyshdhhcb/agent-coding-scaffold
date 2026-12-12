import Fastify from "fastify";
export function app() {
  const api = Fastify(),
    titles: string[] = [];
  api.get("/tasks", async () => [...titles]);
  api.post<{ Body: { title: string } }>(
    "/tasks",
    {
      schema: {
        body: {
          type: "object",
          required: ["title"],
          properties: { title: { type: "string", minLength: 1 } },
        },
      },
    },
    async (req, reply) => {
      const title = req.body.title.trim();
      if (!title) return reply.code(400).send({ error: "empty title" });
      titles.push(title);
      return reply.code(201).send({ id: titles.length, title });
    },
  );
  return api;
}
