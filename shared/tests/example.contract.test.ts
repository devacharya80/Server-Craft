import { describe, it, expect } from "vitest";
import { problemExamplesSchema } from "../src/index.js";

const example = {
  title: "Create a user",
  request: {
    method: "POST",
    path: "/users",
    body: {
      name: "Deva",
    },
  },
  response: {
    status: 201,
    body: {
      id: 1,
      name: "Deva",
    },
  },
  explanation: "Creates a user and returns the generated ID.",
};

describe("Problem example contract", () => {
  it("accepts a valid example", () => {
    expect(problemExamplesSchema.safeParse([example]).success).toBe(true);
  });

  it("rejects an invalid response status", () => {
    expect(
      problemExamplesSchema.safeParse([
        {
          ...example,
          response: {
            status: 999,
          },
        },
      ]).success,
    ).toBe(false);
  });

  it("rejects hidden test-specific fields", () => {
    expect(
      problemExamplesSchema.safeParse([
        {
          ...example,
          save: {
            userId: "/id",
          },
        },
      ]).success,
    ).toBe(false);
  });
});
