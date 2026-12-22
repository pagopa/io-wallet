import { QueueClient } from "@azure/storage-queue";
import * as H from "@pagopa/handler-kit";
import { FiscalCode, NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import { flow, pipe } from "fp-ts/function";
import * as E from "fp-ts/lib/Either";
import * as RTE from "fp-ts/lib/ReaderTaskEither";
import * as TE from "fp-ts/lib/TaskEither";
import * as t from "io-ts";
import { logErrorAndReturnResponse } from "io-wallet-common/infra/http/error";
import { WalletInstanceValid } from "io-wallet-common/wallet-instance";

import {
  AttestationService,
  validateAttestation,
  ValidatedAttestation,
} from "@/attestation-service";
import { revokeAllCredentials } from "@/credential";
import { enqueue } from "@/infra/azure/storage/queue";
import { consumeNonce } from "@/nonce";
import { allocateStatusListBinding, StatusListAllocator } from "@/status-list";
import { sendTelemetryExceptionWithBody } from "@/telemetry";
import { isLoadTestUser } from "@/user";
import {
  addStatus,
  insertWalletInstance,
  revokeUserValidWalletInstancesExceptOne,
} from "@/wallet-instance";
import { WalletInstanceRequest } from "@/wallet-instance-request";

const WalletInstanceRequestPayload = t.intersection([
  t.type({
    fiscal_code: FiscalCode,
    hardware_key_tag: NonEmptyString,
    key_attestation: NonEmptyString,
  }),
  // Exactly one of `nonce` or `challenge` must be provided.
  // `challenge` is deprecated and kept only for the migration grace period.
  t.union([
    t.type({ challenge: t.undefined, nonce: NonEmptyString }),
    t.type({ challenge: NonEmptyString, nonce: t.undefined }),
  ]),
  t.partial({ is_renewal: t.boolean }),
]);

type WalletInstanceRequestPayload = t.TypeOf<
  typeof WalletInstanceRequestPayload
>;

const requireWalletInstanceRequest = (req: H.HttpRequest) =>
  pipe(
    req.body,
    H.parse(WalletInstanceRequestPayload),
    E.map(
      ({
        challenge,
        fiscal_code,
        hardware_key_tag,
        is_renewal,
        key_attestation,
        nonce,
      }) => ({
        fiscalCode: fiscal_code,
        hardwareKeyTag: hardware_key_tag,
        isRenewal: is_renewal ?? false,
        keyAttestation: key_attestation,
        nonce: challenge ?? nonce,
      }),
    ),
  );

const sendEmail: (
  fiscalCode: FiscalCode,
) => RTE.ReaderTaskEither<{ queueClient: QueueClient }, Error, void> = enqueue;

const addStatusToWalletInstance =
  (
    walletInstance: WalletInstanceValid,
  ): RTE.ReaderTaskEither<
    {
      statusListAllocator: StatusListAllocator;
    },
    Error,
    WalletInstanceValid
  > =>
  ({ statusListAllocator }) =>
    pipe(
      { statusListAllocator },
      allocateStatusListBinding,
      TE.map((statusBinding) => addStatus(walletInstance, statusBinding)),
    );

export const CreateWalletInstanceHandler = H.of((req: H.HttpRequest) =>
  pipe(
    req,
    requireWalletInstanceRequest,
    RTE.fromEither,
    RTE.chainW((walletInstanceRequest) =>
      pipe(
        consumeNonce(walletInstanceRequest.nonce),
        RTE.chainW(() =>
          isLoadTestUser(walletInstanceRequest.fiscalCode)
            ? skipAttestationValidation(walletInstanceRequest)
            : validateAttestation(walletInstanceRequest),
        ),
        RTE.bind("walletInstance", ({ deviceDetails, hardwareKey }) =>
          RTE.right({
            createdAt: new Date(),
            deviceDetails,
            hardwareKey,
            id: walletInstanceRequest.hardwareKeyTag,
            isRevoked: false as const,
            signCount: 0,
            userId: walletInstanceRequest.fiscalCode,
          }),
        ),
        RTE.chainW(({ walletInstance }) =>
          pipe(
            walletInstance,
            addStatusToWalletInstance,
            RTE.chainW(insertWalletInstance),
            RTE.chainW(() =>
              revokeUserValidWalletInstancesExceptOne(
                walletInstanceRequest.fiscalCode,
                walletInstanceRequest.hardwareKeyTag,
                walletInstanceRequest.isRenewal
                  ? "WALLET_INSTANCE_RENEWAL"
                  : "NEW_WALLET_INSTANCE_CREATED",
              ),
            ),
            RTE.chainW((hasRevokedOldWalletInstances) =>
              hasRevokedOldWalletInstances && !walletInstanceRequest.isRenewal
                ? pipe(
                    walletInstanceRequest.fiscalCode,
                    revokeAllCredentials,
                    // If revokeAllCredentials fails, emit telemetry and continue revoking the wallet instance
                    // This avoids blocking wallet revocation on external dependencies
                    RTE.orElseW(
                      flow(
                        sendTelemetryExceptionWithBody({
                          body: req.body,
                          functionName: "createWalletInstance",
                        }),
                        E.fold(
                          () => E.right(undefined),
                          () => E.right(undefined),
                        ),
                        RTE.fromEither,
                      ),
                    ),
                  )
                : RTE.right(undefined),
            ),
            RTE.chainW(() =>
              walletInstanceRequest.isRenewal
                ? RTE.right(undefined)
                : sendEmail(walletInstanceRequest.fiscalCode),
            ),
          ),
        ),
      ),
    ),
    RTE.map(() => H.empty),
    RTE.orElseFirstW(
      flow(
        sendTelemetryExceptionWithBody({
          body: req.body,
          functionName: "createWalletInstance",
        }),
        RTE.fromEither,
      ),
    ),
    RTE.orElseW(logErrorAndReturnResponse),
  ),
);

const skipAttestationValidation: (
  walletInstanceRequest: WalletInstanceRequest,
) => RTE.ReaderTaskEither<
  { attestationService: AttestationService },
  Error,
  ValidatedAttestation
> =
  (walletInstanceRequest) =>
  ({ attestationService }) =>
    pipe(
      attestationService.getHardwarePublicTestKey(),
      TE.map((hardwareKey) => ({
        createdAt: new Date(),
        deviceDetails: {
          platform: "ios",
        },
        hardwareKey,
        id: walletInstanceRequest.hardwareKeyTag,
        isRevoked: false as const,
        signCount: 0,
        userId: walletInstanceRequest.fiscalCode,
      })),
    );
