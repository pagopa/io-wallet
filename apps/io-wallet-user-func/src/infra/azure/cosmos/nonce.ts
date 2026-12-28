import { Container, Database } from "@azure/cosmos";
import { pipe } from "fp-ts/lib/function";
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
  The 404 is reported as an `EntityNotFoundError`
  */
  delete(nonce: string): TE.TaskEither<Error, void> {
    return pipe(
      TE.tryCatch(async () => {
        await this.#container.item(nonce, nonce).delete();
      }, toCosmosError("Error deleting nonce")),
      TE.mapLeft((error) =>
        error instanceof CosmosNotFoundError
          ? new EntityNotFoundError("Nonce not found")
          : error,
      ),
    );
  }

  insert(nonce: string) {
    return TE.tryCatch(async () => {
      await this.#container.items.create({
        id: nonce,
      });
    }, toCosmosError("Error inserting nonce"));
  }
}
