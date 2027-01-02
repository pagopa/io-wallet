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
  AndroidAttestationValidationConfig,
  AssertionValidationConfig,
  IntegrityCheckError,
  verifyAndroidAssertion,
  verifyAndroidAttestation,
  verifyIosAssertion,
} from "@/infra/mobile-attestation-service";
import { iOSMockData } from "@/infra/mobile-attestation-service/ios/__tests__/config";
import { KeyRepository } from "@/keys";
import { NonceRepository } from "@/nonce";
import { WalletInstanceRepository } from "@/wallet-instance";

import { CreateKeyAttestationHandler } from "../create-key-attestation";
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

const statusListBaseUrl = "https://status-list.example.org";

const walletInstanceStatus = {
  index: 412,
  statusListId: "status-list-a" as NonEmptyString,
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

const androidAttestationValidationConfig: AndroidAttestationValidationConfig = {
  androidBundleIdentifiers: ["a"],
  androidCrlUrl: "",
  androidSigningCertificateDigests: [],
  googlePublicKeys: [""],
  httpRequestTimeout: 1,
  trustedSelfSignedBootKeys: () => new Set(),
};

const keyAttestationKeyName = "key-attestation-key-name";

const keyRepository: KeyRepository = {
  getKeyByName: () =>
    TE.right(
      O.some({
        ...publicEcKey,
        certificateChain: ["cert1", "cert2"],
        keyName: keyAttestationKeyName,
        kid: publicEcKey.kid,
      }),
    ),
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
        status: walletInstanceStatus,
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
    verifyAndroidAttestation: vi.fn(
      () => () =>
        TE.right({
          deviceDetails: {
            attestationSecurityLevel: 2,
            attestationVersion: 3,
            keymasterSecurityLevel: 2,
            keymasterVersion: 4,
            platform: "android",
          },
          jwk: publicEcKey,
        }),
    ),
    verifyIosAssertion: vi.fn(() => () => TE.right(void 0)),
  };
});

describe("CreateKeyAttestationHandler", async () => {
  const josePrivateKey = await jose.importJWK(privateEcKey);
  const publicEcKeyWithoutKid = {
    crv: publicEcKey.crv,
    kty: publicEcKey.kty,
    x: publicEcKey.x,
    y: publicEcKey.y,
  };

  const keyToAttestJwtIos = await new jose.SignJWT({
    cnf: {
      jwk: publicEcKey,
    },
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    wscd_key_attestation: {
      storage_type: "LOCAL_NATIVE",
    },
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "key-attestation-request+jwt",
    })
    .sign(josePrivateKey);

  const keyAttestationRequestIos = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKey,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: keyId,
    keys_to_attest: [keyToAttestJwtIos],
    nonce,
    platform: "iOS",
    sub: "https://wallet-provider.example.org/",
    wallet_solution_id: "appio",
    wallet_solution_version: "3.25.0.1",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wua-request+jwt",
    })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(josePrivateKey);

  const keyToAttestJwtAndroid = await new jose.SignJWT({
    cnf: {
      jwk: publicEcKey,
    },
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    wscd_key_attestation: {
      attestation: "base64_attestation",
      storage_type: "LOCAL_NATIVE",
    },
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "key-attestation-request+jwt",
    })
    .sign(josePrivateKey);

  const keyAttestationRequestAndroid = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKey,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: keyId,
    keys_to_attest: [keyToAttestJwtAndroid],
    nonce,
    platform: "Android",
    sub: "https://wallet-provider.example.org/",
    wallet_solution_id: "appio",
    wallet_solution_version: "3.25.0.1",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wua-request+jwt",
    })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(josePrivateKey);

  const keyToAttestJwtAndroidWithoutKid = await new jose.SignJWT({
    cnf: {
      jwk: publicEcKeyWithoutKid,
    },
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    wscd_key_attestation: {
      attestation: "base64_attestation",
      storage_type: "LOCAL_NATIVE",
    },
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "key-attestation-request+jwt",
    })
    .sign(josePrivateKey);

  const keyAttestationRequestAndroidWithoutKid = await new jose.SignJWT({
    aud: "aud",
    cnf: {
      jwk: publicEcKeyWithoutKid,
    },
    hardware_key_tag: keyId,
    hardware_signature: signature.toString("base64"),
    integrity_assertion: authenticatorData.toString("base64"),
    iss: keyId,
    keys_to_attest: [keyToAttestJwtAndroidWithoutKid],
    nonce,
    platform: "Android",
    sub: "https://wallet-provider.example.org/",
    wallet_solution_id: "appio",
    wallet_solution_version: "3.25.0.1",
  })
    .setProtectedHeader({
      alg: "ES256",
      kid: publicEcKey.kid,
      typ: "wua-request+jwt",
    })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(josePrivateKey);

  const req = {
    ...H.request("https://wallet-provider.example.org"),
    body: {
      assertion: keyAttestationRequestIos,
      fiscal_code: mockFiscalCode,
    },
    method: "POST",
  };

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
      vi.mocked(verifyAndroidAttestation).mockClear();
      const signJwt = vi.fn(keyOperationsClient.sign);
      const handler = CreateKeyAttestationHandler({
        androidAttestationValidationConfig,
        assertionValidationConfig,
        federationEntityId,
        input: {
          ...req,
          body: {
            assertion:
              storedPlatform === "ios"
                ? keyAttestationRequestAndroid
                : keyAttestationRequestIos,
            fiscal_code: userId,
          },
        },
        inputDecoder: H.HttpRequest,
        keyAttestationSigningKeyName: keyAttestationKeyName,
        keyRepository,
        logger,
        nonceRepository,
        signJwt,
        statusListBaseUrl,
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
      expect(verifyAndroidAttestation).not.toHaveBeenCalled();
      expect(signJwt).not.toHaveBeenCalled();
    },
  );

  it("should return a 200 HTTP response on success if is a test user", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestIos,
          fiscal_code: "LVTEST00A00H501P",
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          key_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it("should return a 200 HTTP response on success with iOS platform", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          key_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it("should return a 500 HTTP response when KeyRepository.getKeyByName returns an error", async () => {
    const failingKeyRepository: KeyRepository = {
      getKeyByName: () => TE.left(new Error("key repository error")),
    };

    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository: failingKeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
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

    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository: emptyKeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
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

  it("should sign the jwt with the algorithm derived from the provider key curve - P-256", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    const result = await handler();

    expect(E.isRight(result)).toBe(true);
    if (E.isLeft(result)) {
      throw result.left;
    }

    const body = t
      .type({
        key_attestation: t.string,
      })
      .decode(result.right.body);

    expect(E.isRight(body)).toBe(true);
    if (E.isLeft(body)) {
      throw new Error("Invalid response body");
    }

    expect(
      jose.decodeProtectedHeader(body.right.key_attestation),
    ).toMatchObject({
      alg: "ES256",
      kid: publicEcKey.kid,
    });
  });

  it("should sign the jwt with the algorithm derived from the provider key curve - P-521", async () => {
    const p521SigningKey = {
      ...privateEcKey,
      crv: "P-521",
      kid: "p521#key-attestation",
    };
    const p521KeyRepository: KeyRepository = {
      getKeyByName: () =>
        TE.right(
          O.some({
            ...p521SigningKey,
            certificateChain: ["cert1", "cert2"],
            keyName: keyAttestationKeyName,
          }),
        ),
    };

    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository: p521KeyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    const result = await handler();

    expect(E.isRight(result)).toBe(true);
    if (E.isLeft(result)) {
      throw result.left;
    }

    const body = t
      .type({
        key_attestation: t.string,
      })
      .decode(result.right.body);

    expect(E.isRight(body)).toBe(true);
    if (E.isLeft(body)) {
      throw new Error("Invalid response body");
    }

    expect(
      jose.decodeProtectedHeader(body.right.key_attestation),
    ).toMatchObject({
      alg: "ES512",
      kid: p521SigningKey.kid,
    });
  });

  it("should return a 200 HTTP response on success with Android platform", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroid,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          key_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });

    expect(verifyAndroidAttestation).toHaveBeenCalledWith(
      "base64_attestation",
      nonce,
    );
  });

  it("should include kid in attested_keys when present in the request for Android", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroid,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
    });

    const result = await handler();
    expect.assertions(5);

    if (E.isRight(result)) {
      const body = t
        .type({
          key_attestation: t.string,
        })
        .decode(result.right.body);

      expect(E.isRight(body)).toBe(true);

      if (E.isRight(body)) {
        const keyAttestation = jose.decodeJwt(body.right.key_attestation);
        expect(keyAttestation.iss).toBe(
          "https://wallet-provider-v2.example.org/bar",
        );
        expect(keyAttestation.status).toEqual({
          status_list: {
            idx: walletInstanceStatus.index,
            uri: `${statusListBaseUrl}/${walletInstanceStatus.statusListId}`,
          },
        });
        const attestedKeys = t
          .array(
            t.type({
              crv: t.string,
              kid: t.string,
              kty: t.string,
              x: t.string,
              y: t.string,
            }),
          )
          .decode(keyAttestation.attested_keys);

        expect(E.isRight(attestedKeys)).toBe(true);

        if (E.isRight(attestedKeys)) {
          expect(attestedKeys.right[0].kid).toBe(publicEcKey.kid);
        }
      }
    }
  });

  it("should include kid in attested_keys when present in the request for iOS", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    const result = await handler();
    expect.assertions(3);

    if (E.isRight(result)) {
      const body = t
        .type({
          key_attestation: t.string,
        })
        .decode(result.right.body);

      expect(E.isRight(body)).toBe(true);

      if (E.isRight(body)) {
        const keyAttestation = jose.decodeJwt(body.right.key_attestation);
        const attestedKeys = t
          .array(
            t.type({
              crv: t.string,
              kid: t.string,
              kty: t.string,
              x: t.string,
              y: t.string,
            }),
          )
          .decode(keyAttestation.attested_keys);

        expect(E.isRight(attestedKeys)).toBe(true);

        if (E.isRight(attestedKeys)) {
          expect(attestedKeys.right[0].kid).toBe(publicEcKey.kid);
        }
      }
    }
  });

  it("should omit kid in attested_keys when cnf.jwk.kid is absent in the request for Android", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroidWithoutKid,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
    });

    const result = await handler();
    expect.assertions(3);

    if (E.isRight(result)) {
      const body = t
        .type({
          key_attestation: t.string,
        })
        .decode(result.right.body);

      expect(E.isRight(body)).toBe(true);

      if (E.isRight(body)) {
        const keyAttestation = jose.decodeJwt(body.right.key_attestation);
        const attestedKeys = t
          .array(
            t.type({
              crv: t.string,
              kty: t.string,
              x: t.string,
              y: t.string,
            }),
          )
          .decode(keyAttestation.attested_keys);

        expect(E.isRight(attestedKeys)).toBe(true);

        if (E.isRight(attestedKeys)) {
          expect(attestedKeys.right[0]).not.toHaveProperty("kid");
        }
      }
    }
  });

  it("should return a 409 HTTP response with Android platform when verifyAndroidAttestation fails", async () => {
    vi.mocked(verifyAndroidAttestation).mockReturnValueOnce(() =>
      TE.left(new IntegrityCheckError(["foo"])),
    );
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroid,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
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

    expect(verifyAndroidAttestation).toHaveBeenCalledWith(
      "base64_attestation",
      nonce,
    );
  });

  it("should return 422 when platform is Android and key attestation is missing", async () => {
    const keyToAttestJwtAndroidWithoutAttestation = await new jose.SignJWT({
      cnf: {
        jwk: publicEcKey,
      },
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
      wscd_key_attestation: {
        storage_type: "LOCAL_NATIVE",
      },
    })
      .setProtectedHeader({
        alg: "ES256",
        kid: publicEcKey.kid,
        typ: "key-attestation-request+jwt",
      })
      .sign(josePrivateKey);

    const keyAttestationRequestAndroidWithoutAttestation =
      await new jose.SignJWT({
        aud: "aud",
        cnf: {
          jwk: publicEcKey,
        },
        hardware_key_tag: keyId,
        hardware_signature: signature.toString("base64"),
        integrity_assertion: authenticatorData.toString("base64"),
        iss: keyId,
        keys_to_attest: [keyToAttestJwtAndroidWithoutAttestation],
        nonce,
        platform: "Android",
        wallet_solution_id: "appio",
        wallet_solution_version: "3.25.0.1",
      })
        .setProtectedHeader({
          alg: "ES256",
          kid: publicEcKey.kid,
          typ: "wua-request+jwt",
        })
        .setIssuedAt()
        .setExpirationTime("2h")
        .sign(josePrivateKey);

    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroidWithoutAttestation,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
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

  it("should return 409 when platform is Android and keyAttestation key does not match payload.cnf.jwk", async () => {
    vi.mocked(verifyAndroidAttestation).mockImplementationOnce(
      () => () =>
        TE.right({
          deviceDetails: {
            attestationSecurityLevel: 2,
            attestationVersion: 3,
            keymasterSecurityLevel: 2,
            keymasterVersion: 4,
            platform: "android",
          },
          jwk: {
            ...publicEcKey,
            x: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
          },
        }),
    );

    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: {
        ...H.request("https://wallet-provider.example.org"),
        body: {
          assertion: keyAttestationRequestAndroid,
          fiscal_code: mockFiscalCode,
        },
        method: "POST",
      },
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository: androidWalletInstanceRepository,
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

  it("should return 200 when platform is iOS and key attestation is absent", async () => {
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
      walletInstanceRepository,
    });

    await expect(handler()).resolves.toEqual({
      _tag: "Right",
      right: expect.objectContaining({
        body: expect.objectContaining({
          key_attestation: expect.any(String),
        }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        statusCode: 200,
      }),
    });
  });

  it("should return a 409 HTTP response with iOS platform when verifyIosAssertion fails", async () => {
    vi.mocked(verifyIosAssertion).mockReturnValueOnce(() =>
      TE.left(new IntegrityCheckError(["foo"])),
    );
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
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

  it("should return a 403 HTTP response when the nonce is not found", async () => {
    const nonceRepositoryThatFailsOnDelete: NonceRepository = {
      delete: () => TE.left(new EntityNotFoundError("Nonce not found")),
      insert: () => TE.left(new Error("not implemented")),
    };
    const handler = CreateKeyAttestationHandler({
      androidAttestationValidationConfig,
      assertionValidationConfig,
      federationEntityId,
      input: req,
      inputDecoder: H.HttpRequest,
      keyAttestationSigningKeyName: keyAttestationKeyName,
      keyRepository,
      logger,
      nonceRepository: nonceRepositoryThatFailsOnDelete,
      signJwt: keyOperationsClient.sign,
      statusListBaseUrl,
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
