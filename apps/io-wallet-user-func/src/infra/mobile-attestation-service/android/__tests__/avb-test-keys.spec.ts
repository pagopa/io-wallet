import { NonEmptyString } from "@pagopa/ts-commons/lib/strings";
import { createHash, createPublicKey, createSign } from "crypto";
import * as E from "fp-ts/Either";
import * as TE from "fp-ts/TaskEither";
import * as fs from "fs";
import { AndroidDeviceDetails } from "io-wallet-common/device-details";
import { JwkPublicKey } from "io-wallet-common/jwk";
import * as path from "path";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { validateAndroidAssertion } from "..";
import { GoogleAppCredentials } from "../assertion";
import { verifyAttestation } from "../attestation";
import {
  AOSP_AVB_TEST_KEYS,
  MANUFACTURER_AVB_TEST_KEYS,
} from "../avb-test-keys";
import { GRAPHENEOS_ALLOWLIST_SNAPSHOT } from "../grapheneos-allowlist";
import {
  createAttestation,
  createTestRoot,
  GRAPHENEOS_BOOT_KEY,
  grapheneOsParams,
  PACKAGE_NAME,
  SIGNATURE_DIGEST,
  TestRoot,
} from "./key-attestation-chain";

vi.mock("@/infra/telemetry", () => ({
  emitTelemetryCustomEvent: vi.fn(),
}));

vi.mock("@/certificates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/certificates")>()),
  getCrlFromUrl: () => TE.right({ entries: {} }),
}));

const AOSP_TESTKEY_RSA2048 =
  "22de3994532196f61c039e90260d78a93a4c57362c7e789be928036e80b77c8c";
const AOSP_TESTKEY_RSA4096 =
  "7728e30f50bfa5cea165f473175a08803f6a8346642b5aa10913e9d9e6defef6";
const ONEPLUS_TESTKEY_RSA4096 =
  "cf2f0bc143c118fe0075574ae952bac295b99045c2b2557566f176f48644da5f";
// Verified boot key attested by a Volla device: SHA-256 of the modulus of a MediaTek sample key
const MEDIATEK_SAMPLE_KEY_MODULUS =
  "952a0d4b2ce11a057b3da1ba63105da1e4b5e52efab0cb16557ed267370e9506";

/**
 * Computes the AVB public key digest of an RSA public key, as avbtool does:
 * SHA-256 of AvbRSAPublicKeyHeader(key_num_bits, n0inv) || n || rr.
 */
const avbPublicKeyDigest = (publicKeyPem: string) => {
  const jwk = createPublicKey(publicKeyPem).export({ format: "jwk" });
  const modulus = Buffer.from(jwk.n as string, "base64url");
  const n = BigInt(`0x${modulus.toString("hex")}`);
  const bits = n.toString(2).length;
  const b = 2n ** 32n;
  const modInverse = (a: bigint, m: bigint) => {
    let [oldR, r, oldS, s] = [a % m, m, 1n, 0n];
    while (r !== 0n) {
      const q = oldR / r;
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
    }
    return ((oldS % m) + m) % m;
  };
  const n0inv = b - modInverse(n, b);
  const rr = (2n ** BigInt(bits)) ** 2n % n;
  const toBytes = (value: bigint) =>
    Buffer.from(value.toString(16).padStart(bits / 4, "0"), "hex");
  const header = Buffer.alloc(8);
  header.writeUInt32BE(bits, 0);
  header.writeUInt32BE(Number(n0inv), 4);
  return createHash("sha256")
    .update(Buffer.concat([header, toBytes(n), toBytes(rr)]))
    .digest("hex");
};

const readFixture = (name: string) =>
  fs.readFileSync(path.join(__dirname, "fixtures", name), "utf-8");

/** SHA-256 of the big-endian modulus of an RSA public key. */
const modulusDigest = (publicKeyPem: string) =>
  createHash("sha256")
    .update(
      Buffer.from(
        createPublicKey(publicKeyPem).export({ format: "jwk" }).n as string,
        "base64url",
      ),
    )
    .digest("hex");

describe("AVB test key blocklists", () => {
  it("should contain the AVB digests of the AOSP test keys", () => {
    // Public keys of external/avb/test/data/testkey_rsa2048.pem and testkey_rsa4096.pem
    expect(
      avbPublicKeyDigest(readFixture("aosp-avb-testkey_rsa2048.pub.pem")),
    ).toBe(AOSP_TESTKEY_RSA2048);
    expect(
      avbPublicKeyDigest(readFixture("aosp-avb-testkey_rsa4096.pub.pem")),
    ).toBe(AOSP_TESTKEY_RSA4096);
    expect(AOSP_AVB_TEST_KEYS.get(AOSP_TESTKEY_RSA2048)).toBe(
      "external/avb/test/data/testkey_rsa2048.pem",
    );
    expect(AOSP_AVB_TEST_KEYS.get(AOSP_TESTKEY_RSA4096)).toBe(
      "external/avb/test/data/testkey_rsa4096.pem",
    );
  });

  it.each([
    [
      "mediatek-sample-cert-key1.pub.pem",
      "MediaTek SDK sample certificate key 1",
    ],
    [
      "mediatek-sample-cert-key2.pub.pem",
      "MediaTek SDK sample certificate key 2",
    ],
    ["mediatek-lk-key0.pub.pem", "MediaTek lk default key"],
  ])(
    "should contain both digests of the MediaTek default key %s",
    (fixture, name) => {
      // Public keys extracted from the lk bootloader of the Volla devices
      const publicKeyPem = readFixture(fixture);
      expect(
        MANUFACTURER_AVB_TEST_KEYS.get(avbPublicKeyDigest(publicKeyPem)),
      ).toBe(`${name} (AVB public key)`);
      expect(MANUFACTURER_AVB_TEST_KEYS.get(modulusDigest(publicKeyPem))).toBe(
        `${name} (modulus)`,
      );
    },
  );

  it("should contain disjoint lowercase SHA-256 hex digests", () => {
    const aosp = [...AOSP_AVB_TEST_KEYS.keys()];
    const manufacturers = [...MANUFACTURER_AVB_TEST_KEYS.keys()];
    for (const digest of [...aosp, ...manufacturers]) {
      expect(digest).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(aosp.filter((digest) => manufacturers.includes(digest))).toEqual([]);
  });

  it("should not block the official GrapheneOS verified boot keys", () => {
    for (const digest of GRAPHENEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys) {
      expect(AOSP_AVB_TEST_KEYS.has(digest)).toBe(false);
      expect(MANUFACTURER_AVB_TEST_KEYS.has(digest)).toBe(false);
    }
  });
});

describe("Key attestation of an OS signed with a test key", () => {
  let root: TestRoot;

  beforeAll(async () => {
    root = await createTestRoot();
  });

  const verifyVerifiedOs = async (
    verifiedBootKey: string,
    rejectAvbTestKeys = true,
  ) => {
    const { x509Chain } = await createAttestation(
      root,
      grapheneOsParams({ verifiedBootKey, verifiedBootState: 0 }),
    );
    return verifyAttestation({
      attestationCrl: { entries: {} },
      attestKey: { requiredForSelfSigned: true },
      bundleIdentifiers: [PACKAGE_NAME],
      challenge: "challenge",
      googlePublicKeys: [root.publicKeyPem],
      rejectAvbTestKeys,
      signatureDigests: [SIGNATURE_DIGEST],
      trustedSelfSignedBootKeys: new Set([GRAPHENEOS_BOOT_KEY]),
      x509Chain,
    });
  };

  it.each([AOSP_TESTKEY_RSA2048, AOSP_TESTKEY_RSA4096])(
    "should reject the AOSP test key %s",
    async (verifiedBootKey) => {
      const result = await verifyVerifiedOs(verifiedBootKey);
      expect(result.success).toBe(false);
      expect(!result.success && result.reason).toContain(
        `VerifiedBootKey of the verified OS is a public AOSP test key (${AOSP_AVB_TEST_KEYS.get(verifiedBootKey)}): ${verifiedBootKey}`,
      );
    },
  );

  it("should reject a manufacturer test key", async () => {
    const result = await verifyVerifiedOs(ONEPLUS_TESTKEY_RSA4096);
    expect(result.success).toBe(false);
    expect(!result.success && result.reason).toContain(
      `VerifiedBootKey of the verified OS is a public manufacturer test key (OnePlus testkey_rsa4096_oneplus.pem): ${ONEPLUS_TESTKEY_RSA4096}`,
    );
  });

  it("should reject the MediaTek sample key attested by a Volla device", async () => {
    const result = await verifyVerifiedOs(MEDIATEK_SAMPLE_KEY_MODULUS);
    expect(result.success).toBe(false);
    expect(!result.success && result.reason).toContain(
      `VerifiedBootKey of the verified OS is a public manufacturer test key (MediaTek SDK sample certificate key 2 (modulus)): ${MEDIATEK_SAMPLE_KEY_MODULUS}`,
    );
  });

  it("should not check the test keys in the standard flow", async () => {
    // The blocklists are enforced by the hardware key attestation fallback only
    const result = await verifyVerifiedOs(AOSP_TESTKEY_RSA2048, false);
    expect(result.success).toBe(true);
  });

  it("should accept a verified OS signed with another key", async () => {
    const result = await verifyVerifiedOs("12".repeat(32));
    expect(result.success).toBe(true);
  });

  it.each([
    ["not in the allowlist", new Set([GRAPHENEOS_BOOT_KEY]), true],
    // Safeguard against an allowlist which contains a public test key by mistake
    ["in the allowlist", new Set([AOSP_TESTKEY_RSA2048]), true],
    // A self-signed OS is checked against the blocklists also at registration
    ["at registration", new Set([AOSP_TESTKEY_RSA2048]), false],
  ])(
    "should reject a self-signed OS with a test key %s",
    async (_, trustedSelfSignedBootKeys, rejectAvbTestKeys) => {
      const { x509Chain } = await createAttestation(
        root,
        grapheneOsParams({ verifiedBootKey: AOSP_TESTKEY_RSA2048 }),
      );
      const result = await verifyAttestation({
        attestationCrl: { entries: {} },
        attestKey: { requiredForSelfSigned: true },
        bundleIdentifiers: [PACKAGE_NAME],
        challenge: "challenge",
        googlePublicKeys: [root.publicKeyPem],
        rejectAvbTestKeys,
        signatureDigests: [SIGNATURE_DIGEST],
        trustedSelfSignedBootKeys,
        x509Chain,
      });
      expect(result.success).toBe(false);
      expect(!result.success && result.reason).toContain(
        `VerifiedBootKey of the self-signed OS is a public AOSP test key (external/avb/test/data/testkey_rsa2048.pem): ${AOSP_TESTKEY_RSA2048}`,
      );
    },
  );
});

describe("Hardware key attestation fallback of a verified OS signed with a test key", () => {
  it("should register the device and reject its assertions", async () => {
    const root = await createTestRoot();
    const clientData = JSON.stringify({ challenge: "assertion-challenge" });
    const requestHash = createHash("sha256").update(clientData).digest("hex");
    const deviceParams = {
      verifiedBootKey: AOSP_TESTKEY_RSA2048,
      verifiedBootState: 0,
    };
    const trustedSelfSignedBootKeys = new Set([GRAPHENEOS_BOOT_KEY]);

    // The standard flow is unaffected: the registration is accepted
    const registration = await createAttestation(
      root,
      grapheneOsParams(deviceParams),
    );
    const verified = await verifyAttestation({
      attestationCrl: { entries: {} },
      attestKey: { requiredForSelfSigned: true },
      bundleIdentifiers: [PACKAGE_NAME],
      challenge: "challenge",
      googlePublicKeys: [root.publicKeyPem],
      signatureDigests: [SIGNATURE_DIGEST],
      trustedSelfSignedBootKeys,
      x509Chain: registration.x509Chain,
    });
    expect(verified.success).toBe(true);
    if (!verified.success) return;

    const fresh = await createAttestation(
      root,
      grapheneOsParams({ ...deviceParams, challenge: requestHash }),
      { attestKey: registration.attestKey ?? null },
    );
    const result = await validateAndroidAssertion({
      allowDevelopmentEnvironment: false,
      androidPlayIntegrityUrl: "",
      androidPlayStoreCertificateHash: "",
      bundleIdentifiers: [PACKAGE_NAME],
      clientData,
      deviceDetails: verified.deviceDetails as AndroidDeviceDetails,
      googleAppCredentials: {} as GoogleAppCredentials,
      hardwareKey: verified.hardwareKey as JwkPublicKey,
      hardwareKeyAttestation: fresh.encoded as NonEmptyString,
      hardwareSignature: createSign("SHA256")
        .update(clientData)
        .sign(registration.privateKey, "base64") as NonEmptyString,
      keyAttestationConfig: {
        androidCrlUrl: "",
        googlePublicKeys: [root.publicKeyPem],
        httpRequestTimeout: 1,
        signatureDigests: [SIGNATURE_DIGEST],
        trustedSelfSignedBootKeys,
      },
    })();
    expect(E.isLeft(result) && result.left.message).toContain(
      `VerifiedBootKey of the verified OS is a public AOSP test key (external/avb/test/data/testkey_rsa2048.pem): ${AOSP_TESTKEY_RSA2048}`,
    );
  });
});
