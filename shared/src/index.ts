export const SHARED_VERSION = "1.0.0";

export { runtimeManifestSchema, type RuntimeManifest } from "./contracts/runtime.contract.js";

export {
  httpMethodSchema,
  httpRequestSchema,
  type HttpMethod,
  type HttpRequest,
} from "./contracts/http.contract.js";

export {
  typeMatcherSchema,
  bodyMatcherSchema,
  type TypeMatcher,
  type BodyMatcher,
} from "./contracts/body-matcher.contract.js";

export {
  variableNameSchema,
  jsonPointerSchema,
  testExpectationSchema,
  testCaseSchema,
  testSuiteSchema,
  type TestExpectation,
  type TestCase,
  type TestSuite,
} from "./contracts/test-suite.contract.js";

export {
  exampleResponseSchema,
  problemExampleSchema,
  problemExamplesSchema,
  type ExampleResponse,
  type ProblemExample,
  type ProblemExamples,
} from "./contracts/example.contract.js";

export {
  errorCodeSchema,
  errorDetailSchema,
  errorResponseSchema,
  type ErrorCode,
  type ErrorDetail,
  type ErrorResponse,
} from "./contracts/error.contract.js";

export { AppError } from "./errors/app.error.js";

export {
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "./errors/http.error.js";

export { INTERNAL_SERVICE_SECRET_HEADER } from "./constants/internal-auth.js";
