import { NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import * as E from "fp-ts/Either";
import * as TE from "fp-ts/TaskEither";
import {
  EntityNotFoundError,
  InvalidNonceError,
  ServiceUnavailableError,
} from "io-wallet-common/error";
import { describe, expect, it } from "vitest";

import { consumeNonce } from "@/wallet-instance-request";

const consume = (deleteNonce: () => TE.TaskEither<Error, void>) =>
  consumeNonce("some-nonce" as NonEmptyString)({
    nonceRepository: {
      delete: deleteNonce,
      insert: () => TE.right(undefined),
    },
  })();

describe("consumeNonce", () => {
  it("fails with InvalidNonceError when the nonce is not found", async () => {
    await expect(
      consume(() => TE.left(new EntityNotFoundError("Nonce not found"))),
    ).resolves.toEqual(E.left(new InvalidNonceError()));
  });

  it("keeps any other repository error as is", async () => {
    const error = new ServiceUnavailableError("timeout");

    await expect(consume(() => TE.left(error))).resolves.toEqual(E.left(error));
  });

  it("succeeds when the nonce is deleted", async () => {
    await expect(consume(() => TE.right(undefined))).resolves.toEqual(
      E.right(undefined),
    );
  });
});
