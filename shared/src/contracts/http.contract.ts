import { z } from "zod";

export const httpMethodSchema = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]);

function isValidHttpPath(path: string): boolean {
  const hasControlCharacters = Array.from(path).some((character) => {
    const code = character.charCodeAt(0);

    return code < 32 || code === 127;
  });

  return (
    !path.startsWith("//") && !/[\\\s]/.test(path) && !path.includes("#") && !hasControlCharacters
  );
}

export const httpRequestSchema = z.strictObject({
  method: httpMethodSchema,

  path: z.string().startsWith("/").refine(isValidHttpPath, {
    message: "Path must be a valid local HTTP request path",
  }),

  headers: z.record(z.string(), z.string()).optional(),

  body: z.json().optional(),
});

export type HttpMethod = z.infer<typeof httpMethodSchema>;
export type HttpRequest = z.infer<typeof httpRequestSchema>;
