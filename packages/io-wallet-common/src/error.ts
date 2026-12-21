export class EntityNotFoundError extends Error {
  name = "EntityNotFoundError";
}

export class ForbiddenError extends Error {
  name = "ForbiddenError";
  constructor() {
    super("Access to this resource is forbidden");
  }
}

export class HealthCheckError extends Error {
  name = "HealthCheckError";
  constructor(cause?: string) {
    super(`The function is not healthy. ${cause}`);
  }
}

export class InvalidNonceError extends Error {
  name = "InvalidNonceError";
  constructor(message = "The provided nonce is not valid") {
    super(message);
  }
}

export class ServiceUnavailableError extends Error {
  name = "ServiceUnavailable";
  constructor(cause?: string) {
    super(`Service Unavailable. Please try again later. ${cause}`);
  }
}

export class UnauthorizedError extends Error {
  name = "UnauthorizedError";
  constructor() {
    super("You are not authorized to perform this operation");
  }
}
