import { Container, Database } from "@azure/cosmos";
import * as E from "fp-ts/lib/Either";
import * as TE from "fp-ts/lib/TaskEither";
import { EntityNotFoundError } from "io-wallet-common/error";

import {
  CosmosNotFoundError,
  toCosmosError,
} from "@/infra/azure/cosmos/errors";
import { NonceRepository } from "@/nonce";

export class CosmosDbNonceRepository implements NonceRepository {
  #container: Container;

  constructor(db: Database) {
    this.#container = db.container("nonces");
  }

  /*
  This method is used for nonce validation.
  Instead of checking if the nonce exists and then deleting it, we delete it directly to ensure an atomic operation. The `delete` method used will return a 404 error if the item to be deleted does not exist.
  The 404 is reported as an `EntityNotFoundError`: it is up to the use case to decide that this means the nonce is invalid.
  */
  delete(nonce: string): TE.TaskEither<Error, void> {
    return async () => {
      try {
        await this.#container.item(nonce, nonce).delete();
        return E.right(undefined);
      } catch (e) {
        const error = toCosmosError("Error deleting nonce")(e);
        return E.left(
          error instanceof CosmosNotFoundError
            ? new EntityNotFoundError("Nonce not found")
            : error,
        );
      }
    };
  }

  insert(nonce: string) {
    return TE.tryCatch(async () => {
      await this.#container.items.create({
        id: nonce,
      });
    }, toCosmosError("Error inserting nonce"));
  }
}
