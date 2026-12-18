import { describe, it, expect } from "vitest";
import { testSuiteSchema } from "../src/index.js";

const suite = {
  contractVersion: 1,
  tests: [
    {
      id: "create-user",
      name: "Create a user",
      request: {
        method: "POST",
        path: "/users",
        body: {
          name: "Deva",
        },
      },
      expect: {
        status: 201,
        body: {
          id: { $type: "number" },
          name: "Deva",
        },
      },
      save: {
        userId: "/id",
      },
    },
    {
      id: "get-user",
      name: "Retrieve the user",
      request: {
        method: "GET",
        path: "/users/{{userId}}",
      },
      expect: {
        status: 200,
        body: {
          name: "Deva",
        },
      },
    },
    {
      id: "update-user",
      name: "Update the user",
      request: {
        method: "PATCH",
        path: "/users/{{userId}}",
        body: {
          name: "Devacharya",
        },
      },
      expect: {
        status: 200,
        body: {
          name: "Devacharya",
        },
      },
    },
    {
      id: "delete-user",
      name: "Delete the user",
      request: {
        method: "DELETE",
        path: "/users/{{userId}}",
      },
      expect: {
        status: 204,
      },
    },
    {
      id: "verify-deletion",
      name: "Confirm the user was deleted",
      request: {
        method: "GET",
        path: "/users/{{userId}}",
      },
      expect: {
        status: 404,
      },
    },
  ],
};

describe("Test suite contract", () => {
  it("accepts a valid CRUD test suite", () => {
    expect(testSuiteSchema.safeParse(suite).success).toBe(true);
  });

  it("rejects an unknown property", () => {
    expect(
      testSuiteSchema.safeParse({
        ...suite,
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported HTTP method", () => {
    const invalid = structuredClone(suite);

    invalid.tests[0]!.request.method = "INVALID";

    expect(testSuiteSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects a missing expected status", () => {
    const invalid = {
      ...suite,
      tests: [
        {
          ...suite.tests[0],
          expect: {},
        },
      ],
    };

    expect(testSuiteSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects an unsupported contract version", () => {
    expect(
      testSuiteSchema.safeParse({
        ...suite,
        contractVersion: 2,
      }).success,
    ).toBe(false);
  });

  it("rejects an empty test suite", () => {
    expect(
      testSuiteSchema.safeParse({
        ...suite,
        tests: [],
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate test IDs", () => {
    const result = testSuiteSchema.safeParse({
      ...suite,
      tests: [suite.tests[0], suite.tests[0]],
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("Duplicate test ID");
    }
  });

  it("rejects a variable used before it is saved", () => {
    const result = testSuiteSchema.safeParse({
      ...suite,
      tests: [...suite.tests].reverse(),
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("must be saved by an earlier test");
    }
  });

  it("rejects a variable used before saving in a request body", () => {
    const invalid = {
      ...suite,
      tests: [
        {
          ...suite.tests[0],
          request: {
            method: "POST",
            path: "/users",
            body: {
              id: "{{userId}}",
            },
          },
        },
        ...suite.tests.slice(1),
      ],
    };

    expect(testSuiteSchema.safeParse(invalid).success).toBe(false);
  });
});
