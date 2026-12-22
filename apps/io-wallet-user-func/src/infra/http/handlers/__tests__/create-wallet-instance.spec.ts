/* eslint-disable max-lines-per-function */
import { QueueClient, QueueSendMessageResponse } from "@azure/storage-queue";
import * as H from "@pagopa/handler-kit";
import * as L from "@pagopa/logger";
import { FiscalCode, NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import * as O from "fp-ts/Option";
import * as TE from "fp-ts/TaskEither";
import { EntityNotFoundError } from "io-wallet-common/error";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AttestationService } from "@/attestation-service";
import { CredentialRepository } from "@/credential";
import { IntegrityCheckError } from "@/infra/mobile-attestation-service";
import { iOSMockData } from "@/infra/mobile-attestation-service/ios/__tests__/config";
import { NonceRepository } from "@/nonce";
import { StatusListAllocator } from "@/status-list";
import { WalletInstanceRepository } from "@/wallet-instance";

import { CreateWalletInstanceHandler } from "../create-wallet-instance";

const mockFiscalCode = "AAACCC94E17H501P" as FiscalCode;

describe("CreateWalletInstanceHandler", () => {
  const { attestation, keyId, nonce } = iOSMockData;

  const walletInstanceRequest = {
    fiscal_code: mockFiscalCode,
    hardware_key_tag: keyId,
    key_attestation: attestation,
    nonce,
  };

  const deleteNonceSpy = vi.fn<NonceRepository["delete"]>(() =>
    TE.right(void 0),
  );

  const walletInstanceRequestWithChallenge = {
    challenge: nonce,
    fiscal_code: mockFiscalCode,
    hardware_key_tag: keyId,
    key_attestation: attestation,
  };

  const nonceRepository: NonceRepository = {
    delete: deleteNonceSpy,
    insert: () => TE.left(new Error("not implemented")),
  };

  const insertWalletInstanceSpy = vi.fn(() => TE.right(undefined));

  const allocateStatusBindingSpy = vi.fn(() =>
    TE.right({
      index: 100,
      statusListId: "status-list-a" as NonEmptyString,
    }),
  );

  const walletInstanceRepository: WalletInstanceRepository = {
    batchPatch: () => TE.right(undefined),
    getByUserId: () => TE.left(new Error("not implemented")),
    getLastByUserId: () => TE.left(new Error("not implemented")),
    getValidByUserId: () => TE.left(new Error("not implemented")),
    getValidByUserIdExcludingOne: () => TE.right(O.some([])),
    insert: insertWalletInstanceSpy,
  };

  const statusListAllocator: StatusListAllocator = {
    get allocateStatusBinding() {
      return allocateStatusBindingSpy();
    },
  };

  const logger = {
    format: L.format.simple,
    log: () => () => void 0,
  };

  const mockAttestationService: AttestationService = {
    getHardwarePublicTestKey: () => TE.left(new Error("not implemented")),
    validateAndroidAssertion: () => TE.right(undefined),
    validateAssertion: () => TE.right(undefined),
    validateAttestation: () =>
      TE.right({
        deviceDetails: { platform: "ios" },
        hardwareKey: {
          crv: "P-256",
          kid: "ea693e3c-e8f6-436c-ac78-afdf9956eecb",
          kty: "EC",
          x: "01m0xf5ujQ5g22FvZ2zbFrvyLx9bgN2AiLVFtca2BUE",
          y: "7ZIKVr_WCQgyLOpTysVUrBKJz1LzjNlK3DD4KdOGHjo",
        },
      }),
    validateIosAssertion: () => TE.right(undefined),
  };

  const sendMessageSpy = vi.fn(() =>
    Promise.resolve({
      errorCode: undefined,
      messageId: "messageId",
    } as QueueSendMessageResponse),
  );

  const revokeAllCredentialsSpy = vi.fn(() => TE.right(undefined));

  const credentialRepository: CredentialRepository = {
    revokeAllCredentials: revokeAllCredentialsSpy,
  };

  const queueClient: QueueClient = {
    sendMessage: sendMessageSpy,
  } as unknown as QueueClient;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return a 204 HTTP response on success and enqueue email by default", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(deleteNonceSpy).toHaveBeenCalledWith(nonce);
    expect(sendMessageSpy).toHaveBeenCalledTimes(1);
    expect(allocateStatusBindingSpy).toHaveBeenCalledTimes(1);
    expect(insertWalletInstanceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: keyId,
        status: {
          index: 100,
          statusListId: "status-list-a",
        },
        userId: mockFiscalCode,
      }),
    );
  });

  it("should enqueue email when is_renewal is false", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        ...walletInstanceRequest,
        is_renewal: false,
      },
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(sendMessageSpy).toHaveBeenCalledTimes(1);
  });

  it("should skip email enqueue when is_renewal is true", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        ...walletInstanceRequest,
        is_renewal: true,
      },
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(sendMessageSpy).not.toHaveBeenCalled();
  });

  it("should return a 204 HTTP response and consume the nonce when the request contains only `challenge`", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequestWithChallenge,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({ statusCode: 204 }),
    });

    expect(deleteNonceSpy).toHaveBeenCalledWith(nonce);
  });

  it("should return a 422 HTTP response when the request contains both `nonce` and `challenge`", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: { ...walletInstanceRequest, challenge: nonce },
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({ statusCode: 422 }),
    });

    expect(deleteNonceSpy).not.toHaveBeenCalled();
    expect(insertWalletInstanceSpy).not.toHaveBeenCalled();
  });

  it("should return a 422 HTTP response when the request contains neither `nonce` nor `challenge`", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        fiscal_code: walletInstanceRequestWithChallenge.fiscal_code,
        hardware_key_tag: walletInstanceRequestWithChallenge.hardware_key_tag,
        key_attestation: walletInstanceRequestWithChallenge.key_attestation,
      },
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({ statusCode: 422 }),
    });

    expect(deleteNonceSpy).not.toHaveBeenCalled();
  });

  it("should return a 422 HTTP response on invalid body", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        foo: "foo",
      },
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 422,
      }),
    });
  });

  it("should return a 500 HTTP response on validateNonce error", async () => {
    const nonceRepositoryThatFailsOnDelete: NonceRepository = {
      delete: () => TE.left(new Error("failed on delete!")),
      insert: () => TE.left(new Error("not implemented")),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository: nonceRepositoryThatFailsOnDelete,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 500,
      }),
    });
  });

  it("should return a 403 HTTP response when the nonce is not found", async () => {
    const nonceRepositoryThatFailsOnDelete: NonceRepository = {
      delete: () => TE.left(new EntityNotFoundError("Nonce not found")),
      insert: () => TE.left(new Error("not implemented")),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository: nonceRepositoryThatFailsOnDelete,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 403,
      }),
    });

    expect(insertWalletInstanceSpy).not.toHaveBeenCalled();
  });

  it("should return a 500 HTTP response on insertWalletInstance error", async () => {
    const walletInstanceRepositoryThatFailsOnInsert: WalletInstanceRepository =
      {
        batchPatch: () => TE.left(new Error("not implemented")),
        getByUserId: () => TE.left(new Error("not implemented")),
        getLastByUserId: () => TE.left(new Error("not implemented")),
        getValidByUserId: () => TE.left(new Error("not implemented")),
        getValidByUserIdExcludingOne: () =>
          TE.left(new Error("not implemented")),
        insert: () => TE.left(new Error("failed on insert!")),
      };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository: walletInstanceRepositoryThatFailsOnInsert,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 500,
      }),
    });
  });

  it("should return a 500 HTTP response on allocateStatusBinding error", async () => {
    const failingStatusListAllocator: StatusListAllocator = {
      allocateStatusBinding: TE.left(
        new Error("failed on allocateStatusBinding!"),
      ),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator: failingStatusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 500,
      }),
    });

    expect(insertWalletInstanceSpy).not.toHaveBeenCalled();
  });

  it("should not call revokeAllCredentials when there are no old wallet instances to revoke", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(revokeAllCredentialsSpy).not.toHaveBeenCalled();
  });

  it("should call revokeAllCredentials when there are old wallet instances to revoke", async () => {
    const walletInstanceRepositoryWithOldValidWalletInstance: WalletInstanceRepository =
      {
        ...walletInstanceRepository,
        getValidByUserIdExcludingOne: () =>
          TE.right(
            O.some([
              {
                createdAt: new Date(),
                deviceDetails: {
                  platform: "ios",
                },
                hardwareKey: {
                  crv: "P-256",
                  kid: "ea693e3c-e8f6-436c-ac78-afdf9956eecb",
                  kty: "EC",
                  x: "01m0xf5ujQ5g22FvZ2zbFrvyLx9bgN2AiLVFtca2BUE",
                  y: "7ZIKVr_WCQgyLOpTysVUrBKJz1LzjNlK3DD4KdOGHjo",
                },
                id: "old-wallet-instance" as NonEmptyString,
                isRevoked: false,
                signCount: 0,
                userId: mockFiscalCode,
              },
            ]),
          ),
      };

    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository:
        walletInstanceRepositoryWithOldValidWalletInstance,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(revokeAllCredentialsSpy).toHaveBeenCalledWith(mockFiscalCode);
  });

  const walletInstanceId = "wallet-instance-id" as NonEmptyString;
  const batchPatch = vi.fn(() => TE.right(undefined));

  const createWalletInstance = (isRenewal?: boolean) =>
    CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body:
          isRenewal === undefined
            ? walletInstanceRequest
            : { ...walletInstanceRequest, is_renewal: isRenewal },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository: {
        ...walletInstanceRepository,
        batchPatch,
        getValidByUserIdExcludingOne: () =>
          TE.right(
            O.some([
              {
                createdAt: new Date(),
                deviceDetails: { platform: "ios" },
                hardwareKey: iOSMockData.hardwareKey,
                id: walletInstanceId,
                isRevoked: false,
                signCount: 0,
                userId: mockFiscalCode,
              },
            ]),
          ),
      },
    })();

  it("should revoke credentials when is_renewal is false", async () => {
    await expect(createWalletInstance(false)).resolves.toMatchObject({
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(batchPatch).toHaveBeenCalledWith(
      [expect.objectContaining({ id: walletInstanceId })],
      mockFiscalCode,
    );
    expect(revokeAllCredentialsSpy).toHaveBeenCalledWith(mockFiscalCode);
  });

  it("should revoke credentials when is_renewal is omitted", async () => {
    await expect(createWalletInstance()).resolves.toMatchObject({
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(batchPatch).toHaveBeenCalledWith(
      [expect.objectContaining({ id: walletInstanceId })],
      mockFiscalCode,
    );
    expect(revokeAllCredentialsSpy).toHaveBeenCalledWith(mockFiscalCode);
  });

  it("should skip credential revocation when is_renewal is true", async () => {
    await expect(createWalletInstance(true)).resolves.toMatchObject({
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });

    expect(batchPatch).toHaveBeenCalledWith(
      [expect.objectContaining({ id: walletInstanceId })],
      mockFiscalCode,
    );
    expect(revokeAllCredentialsSpy).not.toHaveBeenCalled();
  });

  it("should return a 204 HTTP response when revokeAllCredentials fails", async () => {
    const walletInstanceRepositoryWithOldValidWalletInstance: WalletInstanceRepository =
      {
        ...walletInstanceRepository,
        getValidByUserIdExcludingOne: () =>
          TE.right(
            O.some([
              {
                createdAt: new Date(),
                deviceDetails: {
                  platform: "ios",
                },
                hardwareKey: {
                  crv: "P-256",
                  kid: "ea693e3c-e8f6-436c-ac78-afdf9956eecb",
                  kty: "EC",
                  x: "01m0xf5ujQ5g22FvZ2zbFrvyLx9bgN2AiLVFtca2BUE",
                  y: "7ZIKVr_WCQgyLOpTysVUrBKJz1LzjNlK3DD4KdOGHjo",
                },
                id: "old-wallet-instance" as NonEmptyString,
                isRevoked: false,
                signCount: 0,
                userId: mockFiscalCode,
              },
            ]),
          ),
      };

    const credentialRepositoryThatFailsOnRevoke: CredentialRepository = {
      revokeAllCredentials: () =>
        TE.left(new Error("failed on revokeAllCredentials!")),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository: credentialRepositoryThatFailsOnRevoke,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository:
        walletInstanceRepositoryWithOldValidWalletInstance,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        statusCode: 204,
      }),
    });
  });

  it("should return a 500 HTTP response on getValidByUserIdExcludingOne error", async () => {
    const walletInstanceRepositoryThatFails: WalletInstanceRepository = {
      batchPatch: () => TE.left(new Error("not implemented")),
      getByUserId: () => TE.left(new Error("not implemented")),
      getLastByUserId: () => TE.left(new Error("not implemented")),
      getValidByUserId: () => TE.left(new Error("not implemented")),
      getValidByUserIdExcludingOne: () =>
        TE.left(new Error("failed on getValidByUserIdExcludingOne!")),
      insert: () => TE.left(new Error("not implemented")),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository: walletInstanceRepositoryThatFails,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 500,
      }),
    });
  });

  it("should return a 500 HTTP response on batchPatch error", async () => {
    const walletInstanceRepositoryThatFailsOnBatchPatch: WalletInstanceRepository =
      {
        batchPatch: () => TE.left(new Error("failed on batchPatch!")),
        getByUserId: () => TE.left(new Error("not implemented")),
        getLastByUserId: () => TE.left(new Error("not implemented")),
        getValidByUserId: () => TE.left(new Error("not implemented")),
        getValidByUserIdExcludingOne: () =>
          TE.left(new Error("not implemented")),
        insert: () => TE.left(new Error("not implemented")),
      };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: mockAttestationService,
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository: walletInstanceRepositoryThatFailsOnBatchPatch,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 500,
      }),
    });
  });

  it("should return a 409 HTTP response when AttestationService.validateAttestation returns an integrity check error", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: walletInstanceRequest,
      method: "POST",
    };
    const handler = CreateWalletInstanceHandler({
      attestationService: {
        ...mockAttestationService,
        validateAttestation: () =>
          TE.left(new IntegrityCheckError(["foo", "bar"])),
      },
      credentialRepository,
      input: req,
      inputDecoder: H.HttpRequest,
      logger,
      nonceRepository,
      queueClient,
      statusListAllocator,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 409,
      }),
    });
  });
});
