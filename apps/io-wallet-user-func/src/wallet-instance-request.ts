import { FiscalCode, NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import * as t from "io-ts";

const WalletInstanceRequest = t.type({
  fiscalCode: FiscalCode,
  hardwareKeyTag: NonEmptyString,
  keyAttestation: NonEmptyString,
  nonce: NonEmptyString,
});

export type WalletInstanceRequest = t.TypeOf<typeof WalletInstanceRequest>;
