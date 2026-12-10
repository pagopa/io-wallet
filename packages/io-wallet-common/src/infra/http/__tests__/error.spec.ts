import * as L from "@pagopa/logger";
import { describe, expect, it } from "vitest";

import { EntityNotFoundError, InvalidNonceError } from "../../../error";
import { logErrorAndReturnResponse } from "../error";

describe("logErrorAndReturnResponse", () => {
  const logger = {
    format: L.format.simple,
    log: () => () => void 0,
  };

  it("maps InvalidNonceError to 403", async () => {
    const result = await logErrorAndReturnResponse(new InvalidNonceError())({
      logger,
    })();

    expect(result).toEqual({
      _tag: "Right",
      right: expect.objectContaining({ statusCode: 403 }),
    });
  });

  it("maps EntityNotFoundError to 404", async () => {
    const result = await logErrorAndReturnResponse(new EntityNotFoundError())({
      logger,
    })();

    expect(result).toEqual({
      _tag: "Right",
      right: expect.objectContaining({ statusCode: 404 }),
    });
  });
});
