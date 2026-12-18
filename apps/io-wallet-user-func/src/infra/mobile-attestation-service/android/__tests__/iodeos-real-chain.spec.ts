import { NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import { X509Certificate } from "crypto";
import * as E from "fp-ts/Either";
import * as TE from "fp-ts/TaskEither";
import * as fs from "fs";
import { AndroidDeviceDetails } from "io-wallet-common/device-details";
import { JwkPublicKey } from "io-wallet-common/jwk";
import * as path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { decodeBase64String, GOOGLE_PUBLIC_KEY } from "@/app/config";
import { GoogleAppCredentials } from "@/infra/mobile-attestation-service/android/assertion";
import { emitTelemetryCustomEvent } from "@/infra/telemetry";

import { validateAndroidAssertion } from "..";
import { verifyAttestation } from "../attestation";
import { GRAPHENEOS_ALLOWLIST_SNAPSHOT } from "../grapheneos-allowlist";
import { IODEOS_ALLOWLIST_SNAPSHOT } from "../iodeos-allowlist";

vi.mock("@/infra/telemetry", () => ({
  emitTelemetryCustomEvent: vi.fn(),
}));

vi.mock("@/certificates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/certificates")>()),
  getCrlFromUrl: () => TE.right({ entries: {} }),
}));

const readPem = (name: string) =>
  fs
    .readFileSync(path.join(__dirname, "fixtures", name), "utf-8")
    .match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ??
  [];

const readChain = (name: string) =>
  readPem(name).map((pem) => new X509Certificate(pem));

// The chain as sent by the native module: comma separated base64 DER certificates, each followed by a
// newline (Base64.DEFAULT), base64 encoded
const encodeChain = (name: string) =>
  Buffer.from(
    readChain(name)
      .map((certificate) => `${certificate.raw.toString("base64")}\n`)
      .join(","),
  ).toString("base64");

const PACKAGE_NAME = "it.capptests.itwattauditor";
const SIGNATURE_DIGEST =
  "477cf555b636125b7bdaf126b694f3b990fdc4f8ae5247fdd29296becd160053";
const googlePublicKeys = GOOGLE_PUBLIC_KEY.split(",").map(decodeBase64String);
const iodeOsBootKeys = new Set(IODEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys);
const trustedSelfSignedBootKeys = new Set([
  ...GRAPHENEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys,
  ...IODEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys,
]);

/**
 * Real chains exported by the ITW Att Auditor test app on Pixels running iodéOS with a locked bootloader.
 */
const PIXEL8 = {
  // Assertion: client data signed with the registered hardware key and fresh key attestation
  assertion: {
    chain: "google-shiba-iodeos-sb-rkp-assert.pem",
    clientData:
      '{"challenge":"1797581348.4qR5ZQvDlM96XDdE1tu4Yw.Ps59lFqme0SXuD87UF5WzQ","purpose":"itwattauditor-assertion","timestamp":"2026-12-18T08:04:09.643Z"}',
    date: "2026-12-18T08:04:11.491Z",
    signature:
      "MEUCIQCylXo2M7oqKHIHblr1wKi3v6gKB+oLb92kbh1b3CnERgIgApQM0Q0jHPgDCPzjkwIwcVz8oF2T1PxY0HoAr1iVPRI=",
  },
  registration: {
    chain: "google-shiba-iodeos-sb-rkp-register.pem",
    challenge: "1797581344.GFHOSIcPHWwSiJY26Rboig.Ystb8gAyGbTMp-fXQbqs1Q",
    date: "2026-12-18T08:04:06.207Z",
  },
};

const register = (
  chain: string,
  challenge: string,
  bootKeys: ReadonlySet<string> = trustedSelfSignedBootKeys,
) =>
  verifyAttestation({
    attestationCrl: { entries: {} },
    attestKey: { requiredForSelfSigned: true },
    bundleIdentifiers: [PACKAGE_NAME],
    challenge,
    googlePublicKeys,
    signatureDigests: [SIGNATURE_DIGEST],
    trustedSelfSignedBootKeys: bootKeys,
    x509Chain: readChain(chain),
  });

describe("Real iodéOS key attestations", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(emitTelemetryCustomEvent).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should register a Pixel 8 running iodéOS (RKP, StrongBox) and pin its attest key", async () => {
    vi.setSystemTime(new Date(PIXEL8.registration.date));
    const result = await register(
      PIXEL8.registration.chain,
      PIXEL8.registration.challenge,
    );
    expect(result).toMatchObject({
      deviceDetails: {
        attestKey: expect.objectContaining({ kty: "EC" }),
        deviceLocked: true,
        verifiedBootKey:
          "c7bc39d31150927d919145a8a9d153300be75253061afb0cd03e0644ce504018",
        verifiedBootState: 1,
      },
      success: true,
    });
    // The RKP provisioning information records the same (yellow) state: no inconsistency
    expect(emitTelemetryCustomEvent).not.toHaveBeenCalled();
  });

  it("should reject the Pixel 8 when only the GrapheneOS keys are allowed", async () => {
    vi.setSystemTime(new Date(PIXEL8.registration.date));
    const result = await register(
      PIXEL8.registration.chain,
      PIXEL8.registration.challenge,
      new Set(GRAPHENEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys),
    );
    expect(result).toEqual({
      reason:
        "VerifiedBootKey of the self-signed OS is not allowed: c7bc39d31150927d919145a8a9d153300be75253061afb0cd03e0644ce504018",
      success: false,
    });
  });

  it("should accept the assertion of the Pixel 8 through the fresh key attestation and report iodéOS", async () => {
    vi.setSystemTime(new Date(PIXEL8.registration.date));
    const registration = await register(
      PIXEL8.registration.chain,
      PIXEL8.registration.challenge,
    );
    if (!registration.success) throw new Error(registration.reason);

    vi.setSystemTime(new Date(PIXEL8.assertion.date));
    const result = await validateAndroidAssertion({
      allowDevelopmentEnvironment: false,
      androidPlayIntegrityUrl: "",
      androidPlayStoreCertificateHash: "",
      bundleIdentifiers: [PACKAGE_NAME],
      clientData: PIXEL8.assertion.clientData,
      deviceDetails: registration.deviceDetails as AndroidDeviceDetails,
      googleAppCredentials: {} as GoogleAppCredentials,
      hardwareKey: registration.hardwareKey as JwkPublicKey,
      hardwareKeyAttestation: encodeChain(
        PIXEL8.assertion.chain,
      ) as NonEmptyString,
      hardwareSignature: PIXEL8.assertion.signature as NonEmptyString,
      keyAttestationConfig: {
        androidCrlUrl: "",
        googlePublicKeys,
        httpRequestTimeout: 1,
        iodeOsBootKeys,
        signatureDigests: [SIGNATURE_DIGEST],
        trustedSelfSignedBootKeys,
      },
    })();

    expect(result).toEqual(E.right(undefined));
    expect(emitTelemetryCustomEvent).toHaveBeenCalledWith({
      name: "ANDROID_INTEGRITY_FALLBACK_SUCCEEDED",
      properties: { os: "iodeos", playIntegrity: "missing" },
    });
  });

  it.each([
    [
      "Pixel 6",
      "google-oriole-iodeos-sb-factory-expired-root.pem",
      "1797580861.VwFSDuADMeheCzafDrJlgw.SvFNC74oi-8PaQIWA4sP_g",
      "2026-12-18T07:56:03.845Z",
    ],
    [
      "Pixel 6a",
      "google-bluejay-iodeos-sb-factory-expired-root.pem",
      "1797581228.X532D-Ki6-ZJGtIurKgYrQ.93uou86uAAhdIW8XO9QOPQ",
      "2026-12-18T08:02:08.768Z",
    ],
  ])(
    "should register a %s running iodéOS, with a factory provisioned key and the old Google RSA root certificate",
    async (_, chain, challenge, date) => {
      vi.setSystemTime(new Date(date));
      const result = await register(chain, challenge);
      expect(result).toMatchObject({
        deviceDetails: {
          attestKey: expect.objectContaining({ kty: "EC" }),
          verifiedBootKey:
            "84458722b6e381871deb3b1fc303e7f2b477c95c1e77db651d8025ad3d4c517a",
          verifiedBootState: 1,
        },
        success: true,
      });
    },
  );
});
