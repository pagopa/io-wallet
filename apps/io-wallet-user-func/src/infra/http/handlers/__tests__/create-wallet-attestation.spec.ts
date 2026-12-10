/* eslint-disable max-lines-per-function */
/* eslint-disable vitest/no-conditional-expect */
import * as H from "@pagopa/handler-kit";
import * as L from "@pagopa/logger";
import { FiscalCode, NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import { UrlFromString } from "@pagopa/ts-commons/lib/url";
import { decode } from "cbor-x";
import * as E from "fp-ts/Either";
import { flow } from "fp-ts/lib/function";
import * as O from "fp-ts/Option";
import * as TE from "fp-ts/TaskEither";
import * as t from "io-ts";
import { EntityNotFoundError } from "io-wallet-common/error";
import * as jose from "jose";
import { describe, expect, it, vi } from "vitest";

import { AttestationService } from "@/attestation-service";
import { KeyOperations } from "@/infra/crypto/key-operations-client";
import { IntegrityCheckError } from "@/infra/mobile-attestation-service";
import { ExternalServiceError } from "@/infra/mobile-attestation-service/android/assertion";
import { iOSMockData } from "@/infra/mobile-attestation-service/ios/__tests__/config";
import { KeyRepository } from "@/keys";
import { NonceRepository } from "@/nonce";
import { WalletInstanceRepository } from "@/wallet-instance";

import { CreateWalletAttestationHandler } from "../create-wallet-attestation";
import { privateEcKey, publicEcKey } from "./keys";

const { assertion, hardwareKey, keyId, nonce } = iOSMockData;

const mockFiscalCode = "AAACCC94E17H501P" as FiscalCode;

const nonceRepository: NonceRepository = {
  delete: () => TE.right(void 0),
  insert: () => TE.left(new Error("not implemented")),
};

const logger = {
  format: L.format.simple,
  log: () => () => void 0,
};

const url = flow(
  UrlFromString.decode,
  E.getOrElseW((_) => {
    throw new Error(`Failed to parse url ${_[0].value}`);
  }),
);

const federationEntityId = url("https://wallet-provider-v1.example.org/foo/");

const walletAttestationConfig = {
  walletLink: "https://foo.com",
  walletName: "Wallet name",
};

const walletAttestationSigningKeyName = "wallet-attestation-signing-key-name";

const keyRepository: KeyRepository = {
  getKeyByName: () =>
    TE.right(
      O.some({
        ...publicEcKey,
        certificateChain: ["cert1", "cert2"],
        keyName: walletAttestationSigningKeyName,
        kid: privateEcKey.kid,
      }),
    ),
};

const keyOperationsClient: KeyOperations = {
  sign: () => Promise.resolve("AA"),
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

const walletInstanceRepository: WalletInstanceRepository = {
  batchPatch: () => TE.left(new Error("not implemented")),
  getByUserId: () =>
    TE.right(
      O.some({
        createdAt: new Date(),
        hardwareKey,
        id: "123" as NonEmptyString,
        isRevoked: false,
        signCount: 0,
        userId: mockFiscalCode,
      }),
    ),
  getLastByUserId: () => TE.left(new Error("not implemented")),
  getValidByUserId: () => TE.left(new Error("not implemented")),
  getValidByUserIdExcludingOne: () => TE.left(new Error("not implemented")),
  insert: () => TE.left(new Error("not implemented")),
};

const data = Buffer.from(assertion, "base64");
const { authenticatorData, signature } = decode(data);

describe("CreateWalletAttestationHandler", async () => {
  const josePrivateKey = await jose.importJWK(privateEcKey);

  const walletAttestationRequest = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKey,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: "demokey",
    nonce,
    sub: "https://wallet-provider.example.org/",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wp-war+jwt",
    })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(josePrivateKey);

  const req = {
    ...H.request("https://wallet-provider.example.org"),
    body: {
      assertion: walletAttestationRequest,
      fiscal_code: mockFiscalCode,
    },
    method: "POST",
  };

  it.each([
    undefined,
    { platform: "ios" } as const,
    {
      attestationSecurityLevel: 2,
      attestationVersion: 3,
      keymasterSecurityLevel: 2,
      keymasterVersion: 4,
      platform: "android",
    } as const,
  ])(
    "should pass stored device details %j to assertion validation and return 409 on failure",
    async (deviceDetails) => {
      const attestationService = {
        ...mockAttestationService,
        validateAndroidAssertion: vi.fn(() =>
          TE.left(new IntegrityCheckError(["Invalid assertion"])),
        ),
        validateAssertion: vi.fn(() =>
          TE.left(new IntegrityCheckError(["Invalid assertion"])),
        ),
        validateIosAssertion: vi.fn(() =>
          TE.left(new IntegrityCheckError(["Invalid assertion"])),
        ),
      };
      const signJwt = vi.fn(keyOperationsClient.sign);
      const handler = CreateWalletAttestationHandler({
        attestationService,
        federationEntityId,
        input: req,
        inputDecoder: H.HttpRequest,
        keyRepository,
        logger,
        nonceRepository,
        signJwt,
        walletAttestationConfig,
        walletAttestationSigningKeyName,
        walletInstanceRepository: {
          ...walletInstanceRepository,
          getByUserId: () =>
            TE.right(
              O.some({
                createdAt: new Date(),
                deviceDetails,
                hardwareKey,
                id: "123" as NonEmptyString,
                isRevoked: false,
                signCount: 0,
                userId: mockFiscalCode,
              }),
            ),
        },
      });

      await expect(handler()).resolves.toEqual({
        _tag: "Right",
        right: expect.objectContaining({
          body: expect.objectContaining({ detail: "Invalid assertion" }),
          statusCode: 409,
        }),
      });
      expect(attestationService.validateIosAssertion).toHaveBeenCalledTimes(
        deviceDetails?.platform === "ios" ? 1 : 0,
      );
      expect(attestationService.validateAndroidAssertion).toHaveBeenCalledTimes(
        deviceDetails?.platform === "android" ? 1 : 0,
      );
      expect(attestationService.validateAssertion).toHaveBeenCalledTimes(
        deviceDetails === undefined ? 1 : 0,
      );
      expect(signJwt).not.toHaveBeenCalled();
    },
  );

  it("should return a 200 HTTP response on success", async () => {
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: {
        body: expect.objectContaining({
          wallet_attestations: expect.arrayContaining([
            expect.objectContaining({
              format: expect.any(String),
              wallet_attestation: expect.any(String),
            }),
          ]),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      },
    });
  });

  it("should return a correctly encoded jwt on success and URLs within the token should not have trailing slashes", async () => {
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
      walletInstanceRepository,
    });

    const result = await handler();
    expect.assertions(6);

    if (E.isRight(result)) {
      const body = t
        .type({
          wallet_attestations: t.array(
            t.type({
              format: t.literal("jwt"),
              wallet_attestation: t.string,
            }),
          ),
        })
        .decode(result.right.body);
      if (E.isRight(body)) {
        const walletAttestations = body.right.wallet_attestations;
        const walletAttestationJwt = walletAttestations.find(
          (walletAttestation) => walletAttestation.format === "jwt",
        );
        if (walletAttestationJwt) {
          const jwtHeader = jose.decodeProtectedHeader(
            walletAttestationJwt.wallet_attestation,
          );
          expect(Object.keys(jwtHeader).sort()).toEqual(
            ["alg", "typ", "kid"].sort(),
          );
          const jwtPayload = jose.decodeJwt(
            walletAttestationJwt.wallet_attestation,
          );
          expect(Object.keys(jwtPayload).sort()).toEqual(
            [
              "aal",
              "exp",
              "iat",
              "cnf",
              "iss",
              "sub",
              "wallet_name",
              "wallet_link",
            ].sort(),
          );
          expect(jwtPayload.iss).toBe(
            "https://wallet-provider-v1.example.org/foo",
          );
          expect(jwtPayload.aal).toBe(
            "https://wallet-provider-v1.example.org/foo/LoA/basic",
          );
          // check trailing slashes are removed
          expect((jwtPayload.iss || "").endsWith("/")).toBe(false);
          expect((jwtPayload.sub || "").endsWith("/")).toBe(false);
        }
      }
    }
  });

  it("should return a 500 HTTP response when getKeyByName returns an error", async () => {
    const keyRepositoryError: KeyRepository = {
      getKeyByName: () => TE.left(new Error()),
    };

    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository: keyRepositoryError,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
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

  it("should return a 500 HTTP response when getKeyByName returns an O.none", async () => {
    const keyRepositoryNone: KeyRepository = {
      getKeyByName: () => TE.right(O.none),
    };

    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository: keyRepositoryNone,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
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

  it("should return a 422 HTTP response on invalid body", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion1: "foo",
      },
      method: "POST",
    };
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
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

  it("should return a 403 HTTP response when the wallet instance is revoked", async () => {
    const walletInstanceRepositoryWithRevokedWI: WalletInstanceRepository = {
      ...walletInstanceRepository,
      getByUserId: () =>
        TE.right(
          O.some({
            createdAt: new Date(),
            hardwareKey,
            id: "123" as NonEmptyString,
            isRevoked: true,
            revokedAt: new Date(),
            signCount: 0,
            userId: mockFiscalCode,
          }),
        ),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: walletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
      walletInstanceRepository: walletInstanceRepositoryWithRevokedWI,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: {
          detail: "The wallet instance has been revoked.",
          status: 403,
          title: "Forbidden",
        },
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 403,
      }),
    });
  });

  it("should return a 404 HTTP response when the wallet instance is not found", async () => {
    const walletInstanceRepositoryWithNotFoundWI: WalletInstanceRepository = {
      ...walletInstanceRepository,
      getByUserId: () => TE.right(O.none),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: walletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
      walletInstanceRepository: walletInstanceRepositoryWithNotFoundWI,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: {
          detail: "Wallet instance not found",
          status: 404,
          title: "Not Found",
        },
        headers: expect.objectContaining({
          "Content-Type": "application/problem+json",
        }),
        statusCode: 404,
      }),
    });
  });

  it("should return a 500 HTTP response when validateAssertion returns ExternalServiceError", async () => {
    const mockAttestationServiceExternalServiceError: AttestationService = {
      getHardwarePublicTestKey: () => TE.left(new Error("not implemented")),
      validateAndroidAssertion: () => TE.left(new ExternalServiceError("foo")),
      validateAssertion: () => TE.left(new ExternalServiceError("foo")),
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
      validateIosAssertion: () => TE.left(new ExternalServiceError("foo")),
    };
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: walletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationServiceExternalServiceError,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: {
          detail: "ExternalServiceError",
          status: 500,
          title: "Internal Server Error",
        },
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
    const handler = CreateWalletAttestationHandler({
      attestationService: mockAttestationService,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository: nonceRepositoryThatFailsOnDelete,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletAttestationSigningKeyName,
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
  });
});
