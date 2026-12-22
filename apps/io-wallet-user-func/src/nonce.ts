import { NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import { randomBytes } from "crypto";
import { pipe } from "fp-ts/function";
import * as IOE from "fp-ts/IOEither";
import * as RTE from "fp-ts/lib/ReaderTaskEither";
import * as TE from "fp-ts/lib/TaskEither";
import { EntityNotFoundError, InvalidNonceError } from "io-wallet-common/error";

export interface NonceEnvironment {
  nonceRepository: NonceRepository;
}

export interface NonceRepository {
  delete: (nonce: string) => TE.TaskEither<Error, void>;
  insert: (nonce: string) => TE.TaskEither<Error, void>;
}

export const generateNonce: IOE.IOEither<Error, string> = IOE.tryCatch(
  () => randomBytes(32).toString("hex"),
  (error) => new Error(`Failed to generate nonce: ${error}`),
);

export const insertNonce: (
  nonce: string,
) => RTE.ReaderTaskEither<NonceEnvironment, Error, void> =
  (nonce) =>
  ({ nonceRepository }) =>
    nonceRepository.insert(nonce);

export const deleteNonce: (
  nonce: string,
) => RTE.ReaderTaskEither<NonceEnvironment, Error, void> =
  (nonce) =>
  ({ nonceRepository }) =>
    nonceRepository.delete(nonce);

/**
 * This function is used for nonce validation and consumption. Instead of checking if the nonce
 * exists and then deleting it, we delete it directly to ensure an atomic
 * operation.
 *
 * If the nonce is valid, it is consumed; if it does not exist, the operation
 * fails with an `InvalidNonceError`.
 */
export const consumeNonce = (
  nonce: NonEmptyString,
): RTE.ReaderTaskEither<NonceEnvironment, Error, void> =>
  pipe(
    nonce,
    deleteNonce,
    RTE.mapLeft((error) =>
      error instanceof EntityNotFoundError ? new InvalidNonceError() : error,
    ),
  );
