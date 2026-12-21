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

import { KeyOperations } from "@/infra/crypto/key-operations-client";
import {
  AssertionValidationConfig,
  verifyAndroidAssertion,
  verifyIosAssertion,
} from "@/infra/mobile-attestation-service";
import { ExternalServiceError } from "@/infra/mobile-attestation-service/android/assertion";
import { iOSMockData } from "@/infra/mobile-attestation-service/ios/__tests__/config";
import { KeyRepository } from "@/keys";
import { NonceRepository } from "@/nonce";
import { WalletInstanceRepository } from "@/wallet-instance";

import { CreateWalletInstanceAttestationHandler } from "../create-wallet-instance-attestation";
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

const keyOperationsClient: KeyOperations = {
  sign: () => Promise.resolve("AA"),
};

const url = flow(
  UrlFromString.decode,
  E.getOrElseW((_) => {
    throw new Error(`Failed to parse url ${_[0].value}`);
  }),
);

const federationEntityId = url("https://wallet-provider-v2.example.org/bar/");

const walletAttestationConfig = {
  oauthClientSub: "oauthClientSub",
};

const walletInstanceAttestationKeyName = "wallet-instance-attestation-key-name";

const keyRepository: KeyRepository = {
  getKeyByName: () =>
    TE.right(
      O.some({
        ...publicEcKey,
        certificateChain: ["cert1", "cert2"],
        keyName: walletInstanceAttestationKeyName,
        kid: publicEcKey.kid,
      }),
    ),
};

const assertionValidationConfig: AssertionValidationConfig = {
  allowedDeveloperUsers: ["a"],
  androidBundleIdentifiers: [],
  androidCrlUrl: "",
  androidPlayIntegrityUrl: "",
  androidPlayStoreCertificateHash: "",
  androidSigningCertificateDigests: [],
  googleAppCredentialsEncoded: "",
  googlePublicKeys: [""],
  httpRequestTimeout: 1,
  iosBundleIdentifiers: [],
  iOsTeamIdentifier: "",
  trustedSelfSignedBootKeys: () => new Set(),
};

const createWalletInstanceRepository = (
  platform?: "android" | "ios",
): WalletInstanceRepository => ({
  batchPatch: () => TE.left(new Error("not implemented")),
  getByUserId: () =>
    TE.right(
      O.some({
        createdAt: new Date(),
        deviceDetails:
          platform === "android"
            ? {
                attestationSecurityLevel: 2,
                attestationVersion: 3,
                keymasterSecurityLevel: 2,
                keymasterVersion: 4,
                platform,
              }
            : platform === "ios"
              ? { platform }
              : undefined,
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
});

const walletInstanceRepository = createWalletInstanceRepository("ios");
const androidWalletInstanceRepository =
  createWalletInstanceRepository("android");

const data = Buffer.from(assertion, "base64");
const { authenticatorData, signature } = decode(data);

vi.mock("@/infra/mobile-attestation-service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/infra/mobile-attestation-service")>();
  return {
    ...actual,
    verifyAndroidAssertion: vi.fn(() => () => TE.right(void 0)),
    verifyIosAssertion: vi.fn(() => () => TE.right(void 0)),
  };
});

describe("CreateWalletInstanceAttestationHandler", async () => {
  const josePrivateKey = await jose.importJWK(privateEcKey);

  const walletAttestationRequest = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKey,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: keyId,
    nonce,
    platform: "ios",
    sub: "https://wallet-provider.example.org/",
    wallet_solution_id: "appio",
    wallet_solution_version: "3.25.0.1",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wia-request+jwt",
    })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(josePrivateKey);

  const androidWalletAttestationRequest = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKey,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: keyId,
    nonce,
    platform: "android",
    sub: "https://wallet-provider.example.org/",
    wallet_solution_id: "appio",
    wallet_solution_version: "3.25.0.1",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wia-request+jwt",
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

  const androidReq = {
    ...H.request("https://wallet-provider.example.org"),
    body: {
      assertion: androidWalletAttestationRequest,
      fiscal_code: mockFiscalCode,
    },
    method: "POST",
  };

  it("should return a 200 HTTP response on success", async () => {
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          wallet_instance_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it("should return a 403 HTTP response when the nonce is not found", async () => {
    const nonceRepositoryThatFailsOnDelete: NonceRepository = {
      delete: () => TE.left(new EntityNotFoundError("Nonce not found")),
      insert: () => TE.left(new Error("not implemented")),
    };
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository: nonceRepositoryThatFailsOnDelete,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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

  it("should return a 200 HTTP response on android request success", async () => {
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: androidReq,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository: androidWalletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          wallet_instance_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it.each([
    ["android", mockFiscalCode],
    ["ios", mockFiscalCode],
    [undefined, mockFiscalCode],
    ["android", "LVTEST00A00H501P" as FiscalCode],
    ["ios", "LVTEST00A00H501P" as FiscalCode],
    [undefined, "LVTEST00A00H501P" as FiscalCode],
  ] as const)(
    "should reject incompatible stored platform %s for user %s",
    async (storedPlatform, userId) => {
      vi.mocked(verifyAndroidAssertion).mockClear();
      vi.mocked(verifyIosAssertion).mockClear();
      const request = storedPlatform === "ios" ? androidReq : req;
      const signJwt = vi.fn(keyOperationsClient.sign);
      const handler = CreateWalletInstanceAttestationHandler({
        assertionValidationConfig,
        federationEntityId,
        input: {
          ...request,
          body: { ...request.body, fiscal_code: userId },
        },
        inputDecoder: H.HttpRequest,
        keyRepository,
        logger,
        nonceRepository,
        signJwt,
        walletAttestationConfig,
        walletInstanceAttestationSigningKeyName:
          walletInstanceAttestationKeyName,
        walletInstanceRepository:
          createWalletInstanceRepository(storedPlatform),
      });

      await expect(handler()).resolves.toEqual({
        _tag: "Right",
        right: expect.objectContaining({
          body: expect.objectContaining({
            detail: storedPlatform
              ? "Request platform does not match wallet instance platform"
              : "Wallet instance device details not found",
          }),
          statusCode: 409,
        }),
      });
      expect(verifyAndroidAssertion).not.toHaveBeenCalled();
      expect(verifyIosAssertion).not.toHaveBeenCalled();
      expect(signJwt).not.toHaveBeenCalled();
    },
  );

  it("should return a 500 HTTP response when KeyRepository.getKeyByName returns an error", async () => {
    const failingKeyRepository: KeyRepository = {
      getKeyByName: () => TE.left(new Error("key repository error")),
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository: failingKeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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

  it("should return a 500 HTTP response when KeyRepository.getKeyByName returns an O.none", async () => {
    const emptyKeyRepository: KeyRepository = {
      getKeyByName: () => TE.right(O.none),
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository: emptyKeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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

  it("should return a correctly encoded jwt on success and URLs within the token should not have trailing slashes", async () => {
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    const result = await handler();
    // expect.assertions(7);
    expect.assertions(5);

    if (E.isRight(result)) {
      const body = t
        .type({
          wallet_instance_attestation: t.string,
        })
        .decode(result.right.body);
      if (E.isRight(body)) {
        const walletInstanceAtt = body.right.wallet_instance_attestation;
        const walletInstanceAttHeader =
          jose.decodeProtectedHeader(walletInstanceAtt);
        expect(Object.keys(walletInstanceAttHeader).sort()).toEqual(
          ["alg", "typ", "kid", "x5c"].sort(),
        );
        const walletInstanceAttPayload = jose.decodeJwt(walletInstanceAtt);
        expect(Object.keys(walletInstanceAttPayload).sort()).toEqual(
          // ["cnf", "exp", "iat", "iss", "sub", "eudi_wallet_info"].sort(),
          [
            "cnf",
            "exp",
            "iat",
            "iss",
            "sub",
            "wallet_link",
            "wallet_name",
          ].sort(),
        );
        // const eudiWalletInfo = t
        //   .type({
        //     general_info: t.type({
        //       wallet_provider_name: t.string,
        //     }),
        //   })
        //   .decode(walletInstanceAttPayload.eudi_wallet_info);
        // expect(E.isRight(eudiWalletInfo)).toBe(true);
        // if (E.isRight(eudiWalletInfo)) {
        //   expect(eudiWalletInfo.right.general_info.wallet_provider_name).toBe(
        //     walletInstanceAttPayload.iss,
        //   );
        // }
        expect(walletInstanceAttPayload.iss).toBe(
          "https://wallet-provider-v2.example.org/bar",
        );
        // check trailing slashes are removed
        expect((walletInstanceAttPayload.iss || "").endsWith("/")).toBe(false);
        expect((walletInstanceAttPayload.sub || "").endsWith("/")).toBe(false);
      }
    }
  });

  it("should sign the jwt with the algorithm derived from the provider key curve - P-256", async () => {
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    const result = await handler();

    expect(E.isRight(result)).toBe(true);
    if (E.isLeft(result)) {
      throw result.left;
    }

    const body = t
      .type({
        wallet_instance_attestation: t.string,
      })
      .decode(result.right.body);

    expect(E.isRight(body)).toBe(true);
    if (E.isLeft(body)) {
      throw new Error("Invalid response body");
    }

    const walletInstanceAttestation = body.right.wallet_instance_attestation;
    expect(jose.decodeProtectedHeader(walletInstanceAttestation)).toMatchObject(
      {
        alg: "ES256",
        kid: publicEcKey.kid,
      },
    );

    const payload = t
      .type({
        cnf: t.type({
          jwk: t.type({
            alg: t.string,
          }),
        }),
      })
      .decode(jose.decodeJwt(walletInstanceAttestation));

    expect(E.isRight(payload)).toBe(true);
    if (E.isLeft(payload)) {
      throw new Error("Invalid wallet instance attestation payload");
    }

    expect(payload.right.cnf.jwk.alg).toBe("ES256");
  });

  it("should sign the jwt with the algorithm derived from the provider key curve - P-521", async () => {
    const p521SigningKey = {
      ...privateEcKey,
      crv: "P-521",
      kid: "p521#wia",
    };
    const p521KeyRepository: KeyRepository = {
      getKeyByName: () =>
        TE.right(
          O.some({
            ...p521SigningKey,
            certificateChain: ["cert1", "cert2"],
            keyName: walletInstanceAttestationKeyName,
          }),
        ),
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository: p521KeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    const result = await handler();

    expect(E.isRight(result)).toBe(true);
    if (E.isLeft(result)) {
      throw result.left;
    }

    const body = t
      .type({
        wallet_instance_attestation: t.string,
      })
      .decode(result.right.body);

    expect(E.isRight(body)).toBe(true);
    if (E.isLeft(body)) {
      throw new Error("Invalid response body");
    }

    const walletInstanceAttestation = body.right.wallet_instance_attestation;
    expect(jose.decodeProtectedHeader(walletInstanceAttestation)).toMatchObject(
      {
        alg: "ES512",
        kid: p521SigningKey.kid,
      },
    );

    const payload = t
      .type({
        cnf: t.type({
          jwk: t.type({
            alg: t.string,
          }),
        }),
      })
      .decode(jose.decodeJwt(walletInstanceAttestation));

    expect(E.isRight(payload)).toBe(true);
    if (E.isLeft(payload)) {
      throw new Error("Invalid wallet instance attestation payload");
    }

    expect(payload.right.cnf.jwk.alg).toBe("ES256");
  });

  it("should return a 422 HTTP response on invalid body", async () => {
    const req = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion1: "foo",
      },
      method: "POST",
    };
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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

  it("should return a 500 HTTP response when verifyAndroidAssertion returns ExternalServiceError", async () => {
    vi.mocked(verifyAndroidAssertion).mockReturnValueOnce(() =>
      TE.left(new ExternalServiceError("foo")),
    );
    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: androidReq,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository: androidWalletInstanceRepository,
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

  it("should return a 422 HTTP response when payload.iss does not match payload.hardware_key_tag", async () => {
    const invalidIssuerWalletAttestationRequest = await new jose.SignJWT({
      aud: "aud",
      cnf: {
        jwk: publicEcKey,
      },
      hardware_key_tag: keyId,
      hardware_signature: signature.toString("base64"),
      integrity_assertion: authenticatorData.toString("base64"),
      iss: "invalid-issuer",
      nonce,
      platform: "ios",
      wallet_solution_id: "appio",
      wallet_solution_version: "3.25.0.1",
    })
      .setProtectedHeader({
        alg: "ES256",
        kid: publicEcKey.kid,
        typ: "wia-request+jwt",
      })
      .setIssuedAt()
      .setExpirationTime("2h")
      .sign(josePrivateKey);

    const invalidReq = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: invalidIssuerWalletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: invalidReq,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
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

  it("should return a 200 HTTP response when payload.cnf.jwk.kid does not match header.kid", async () => {
    const publicEcKeyWithDifferentKid = {
      ...publicEcKey,
      kid: "different-cnf-kid",
    };
    const invalidCnfKidWalletAttestationRequest = await new jose.SignJWT({
      aud: "aud",
      cnf: {
        jwk: publicEcKeyWithDifferentKid,
      },
      hardware_key_tag: keyId,
      hardware_signature: signature.toString("base64"),
      integrity_assertion: authenticatorData.toString("base64"),
      iss: keyId,
      nonce,
      platform: "ios",
      wallet_solution_id: "appio",
      wallet_solution_version: "3.25.0.1",
    })
      .setProtectedHeader({
        alg: "ES256",
        kid: publicEcKey.kid,
        typ: "wia-request+jwt",
      })
      .setIssuedAt()
      .setExpirationTime("2h")
      .sign(josePrivateKey);

    const invalidReq = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: invalidCnfKidWalletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: invalidReq,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it("should return a 200 HTTP response when payload.cnf.jwk.kid is missing", async () => {
    const publicEcKeyWithoutKid = { ...publicEcKey };
    delete (publicEcKeyWithoutKid as { kid?: unknown }).kid;
    const invalidCnfKidWalletAttestationRequest = await new jose.SignJWT({
      aud: "aud",
      cnf: {
        jwk: publicEcKeyWithoutKid,
      },
      hardware_key_tag: keyId,
      hardware_signature: signature.toString("base64"),
      integrity_assertion: authenticatorData.toString("base64"),
      iss: keyId,
      nonce,
      platform: "ios",
      wallet_solution_id: "appio",
      wallet_solution_version: "3.25.0.1",
    })
      .setProtectedHeader({
        alg: "ES256",
        kid: publicEcKey.kid,
        typ: "wia-request+jwt",
      })
      .setIssuedAt()
      .setExpirationTime("2h")
      .sign(josePrivateKey);

    const invalidReq = {
      ...H.request("https://wallet-provider.example.org"),
      body: {
        assertion: invalidCnfKidWalletAttestationRequest,
        fiscal_code: mockFiscalCode,
      },
      method: "POST",
    };

    const handler = CreateWalletInstanceAttestationHandler({
      assertionValidationConfig,
      federationEntityId,
      input: invalidReq,
      inputDecoder: H.HttpRequest,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      walletAttestationConfig,
      walletInstanceAttestationSigningKeyName: walletInstanceAttestationKeyName,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });
});
