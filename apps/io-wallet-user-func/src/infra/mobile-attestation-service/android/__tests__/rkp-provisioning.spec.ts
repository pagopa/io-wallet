import { X509Certificate } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { decodeBase64String, GOOGLE_PUBLIC_KEY } from "@/app/config";
import { emitTelemetryCustomEvent } from "@/infra/telemetry";

import { verifyAttestation } from "../attestation";
import {
  checkRkpConsistency,
  decodeCbor,
  isRkpChain,
  parseProvisioningInfo,
  readProvisioningInfo,
} from "../rkp-provisioning";

vi.mock("@/infra/telemetry", () => ({
  emitTelemetryCustomEvent: vi.fn(),
}));

const readChain = (name: string) =>
  (
    fs
      .readFileSync(path.join(__dirname, "fixtures", name), "utf-8")
      .match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ??
    []
  ).map((pem) => new X509Certificate(pem));

const cbor = (hex: string) => decodeCbor(Buffer.from(hex, "hex"));

/**
 * Real registration chains exported by ITW Att Auditor, with the challenge of the registration.
 */
const REAL_CHAINS = {
  // Fairphone 6 running /e/OS 4.5.1: TEE, RKP, NOT_APPROVED
  fp6: {
    chain: readChain("fairphone-fp6-eos-tee-ec-rkp.pem"),
    challenge: "1795802993.poIB9IvVqQYgwZjlpxS5Ng.itLrR1aQvKuVF8OW-R5nNQ",
    date: "2026-11-27T18:04:55.296Z",
  },
  // Pixel 9 Pro XL running the stock OS: StrongBox, RKP, APPROVED
  komodo: {
    chain: readChain("google-komodo-sb-ec-rkp-approved.pem"),
    challenge: "1795364960.c9BCavsb7ulXPu-iexQA0w.IRRCrPZ0ejz7anBr0LpPdQ",
    date: "2026-11-22T16:24:24.655Z",
  },
  // Xiaomi Mi 9T Pro running Evolution X: Keymaster 4.1 record signed by a key issued by RKP
  mi9t: {
    chain: readChain("xiaomi-raphael-evolutionx-km41-rkp-forged.pem"),
    challenge: "1797411623.AV1sRxUEQa41mqq9JnEmUQ.mNlggVbwKj2_V2iPUyMdMA",
    date: "2026-12-16T08:55:25.760Z",
  },
  // moto g71 5G running the stock OS: TEE, factory provisioned key, RSA root
  motoG71: {
    chain: readChain("motorola-g71-tee-rsa-factory.pem"),
    challenge: "1795131388.SlvysUYQcqz9I0JS8mferQ.zYdwfnbb6UBTvLtlanfbmQ",
    date: "2026-11-19T23:31:30.328Z",
  },
};

const verify = ({
  chain,
  challenge,
}: {
  chain: X509Certificate[];
  challenge: string;
}) =>
  verifyAttestation({
    attestationCrl: { entries: {} },
    bundleIdentifiers: ["it.capptests.itwattauditor"],
    challenge,
    googlePublicKeys: GOOGLE_PUBLIC_KEY.split(",").map(decodeBase64String),
    signatureDigests: [
      "477cf555b636125b7bdaf126b694f3b990fdc4f8ae5247fdd29296becd160053",
    ],
    x509Chain: chain,
  });

describe("decodeCbor", () => {
  it("should decode integers, strings, arrays, maps and simple values", () => {
    expect(cbor("17")).toBe(23);
    expect(cbor("190100")).toBe(256);
    expect(cbor("3863")).toBe(-100);
    expect(cbor("43010203")).toBe("010203");
    expect(cbor("6449455446")).toBe("IETF");
    expect(cbor("f5")).toBe(true);
    expect(cbor("83010203")).toEqual([1, 2, 3]);
    expect(cbor("a16161a1016162")).toEqual({ a: { "1": "b" } });
  });

  it.each([
    ["", /Truncated/],
    ["0101", /Trailing bytes/],
    ["9f01ff", /Unsupported CBOR length/],
    ["c101", /Unsupported CBOR tag/],
    ["1bffffffffffffffff", /too large/],
    ["81".repeat(10) + "01", /nested too deeply/],
  ])("should reject the malformed data %s", (hex, error) => {
    expect(() => cbor(hex)).toThrow(error);
  });
});

describe("parseProvisioningInfo", () => {
  it("should read the manufacturer and the build status", () => {
    // {1: 32, 3: "Fairphone", 5: {1: "NOT_APPROVED"}}
    expect(
      parseProvisioningInfo(
        Buffer.from(
          "a301182003694661697270686f6e6505a1016c4e4f545f415050524f564544",
          "hex",
        ),
      ),
    ).toEqual({
      buildStatus: "NOT_APPROVED",
      certsIssued: 32,
      manufacturer: "Fairphone",
      provisionedVerifiedBootState: undefined,
    });
  });

  it("should reject a value which is not a map", () => {
    expect(() => parseProvisioningInfo(Buffer.from("83010203", "hex"))).toThrow(
      /not a CBOR map/,
    );
  });

  it("should read the provisioning information of the real chains", () => {
    expect(readProvisioningInfo(REAL_CHAINS.mi9t.chain)).toEqual({
      buildStatus: "NOT_APPROVED",
      certsIssued: 64,
      manufacturer: "Xiaomi",
      provisionedVerifiedBootState: "orange",
    });
    expect(readProvisioningInfo(REAL_CHAINS.komodo.chain)?.buildStatus).toBe(
      "APPROVED",
    );
    expect(readProvisioningInfo(REAL_CHAINS.motoG71.chain)).toBeUndefined();
    expect(isRkpChain(REAL_CHAINS.motoG71.chain, undefined)).toBe(false);
    expect(isRkpChain(REAL_CHAINS.fp6.chain, undefined)).toBe(true);
  });
});

describe("checkRkpConsistency", () => {
  const forged = {
    buildStatus: "NOT_APPROVED",
    manufacturer: "Xiaomi",
    provisionedVerifiedBootState: "orange",
  };

  it("should reject a Keymaster record in a chain issued by RKP, also of the attest key", () => {
    expect(
      checkRkpConsistency({
        attestationVersions: [300, 4],
        provisioningInfo: undefined,
        rkp: true,
        verifiedBootState: 0,
      })?.check,
    ).toBe("keymaster_record_in_rkp_chain");
  });

  it("should reject a verified boot state different from the provisioned one", () => {
    expect(
      checkRkpConsistency({
        attestationVersions: [300],
        provisioningInfo: forged,
        rkp: true,
        verifiedBootState: 0,
      }),
    ).toEqual({
      check: "provisioned_boot_state_mismatch",
      reason:
        "Verified boot state green, but the Remote Key Provisioning servers recorded orange when the key was provisioned.",
    });
  });

  it.each([
    [
      "a factory provisioned Keymaster key",
      { attestationVersions: [3], rkp: false },
    ],
    [
      "the same provisioned state, case insensitively",
      {
        attestationVersions: [300],
        provisioningInfo: { ...forged, provisionedVerifiedBootState: "ORANGE" },
        verifiedBootState: 2,
      },
    ],
    [
      "a provisioning information without state",
      {
        attestationVersions: [300],
        provisioningInfo: { buildStatus: "NOT_APPROVED" },
      },
    ],
  ])("should accept %s", (_, params) => {
    expect(
      checkRkpConsistency({
        provisioningInfo: undefined,
        rkp: true,
        verifiedBootState: 0,
        ...params,
      }),
    ).toBeUndefined();
  });
});

describe("verifyAttestation with real chains", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(emitTelemetryCustomEvent).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should reject the attestation forged with a key issued by RKP (Xiaomi Mi 9T Pro, Evolution X)", async () => {
    vi.setSystemTime(new Date(REAL_CHAINS.mi9t.date));
    const result = await verify(REAL_CHAINS.mi9t);
    expect(result).toEqual({
      reason:
        "Keymaster attestation record (attestation version 4) in a chain issued by the Remote Key Provisioning servers, which require KeyMint.",
      success: false,
    });
    expect(emitTelemetryCustomEvent).toHaveBeenCalledWith({
      name: "ANDROID_KEY_ATTESTATION_INCONSISTENT",
      properties: {
        check: "keymaster_record_in_rkp_chain",
        manufacturer: "Xiaomi",
      },
    });
  });

  it("should accept a verified OS not approved by RKP and report it (Fairphone 6, /e/OS)", async () => {
    vi.setSystemTime(new Date(REAL_CHAINS.fp6.date));
    const result = await verify(REAL_CHAINS.fp6);
    expect(result).toMatchObject({
      deviceDetails: { verifiedBootState: 0 },
      success: true,
    });
    expect(emitTelemetryCustomEvent).toHaveBeenCalledTimes(1);
    expect(emitTelemetryCustomEvent).toHaveBeenCalledWith({
      name: "ANDROID_KEY_ATTESTATION_NOT_APPROVED_BUILD",
      properties: {
        buildStatus: "NOT_APPROVED",
        manufacturer: "Fairphone",
        verifiedBootKey:
          "9ba0f20d964e0c638028acdac09a7f4675f12f295861512ef88d9b11a3f45094",
      },
    });
  });

  it.each([
    ["an approved stock build (Pixel 9 Pro XL)", "komodo"],
    ["a factory provisioned stock device (moto g71 5G)", "motoG71"],
  ] as const)("should accept %s without telemetry", async (_, device) => {
    vi.setSystemTime(new Date(REAL_CHAINS[device].date));
    const result = await verify(REAL_CHAINS[device]);
    expect(result).toMatchObject({
      deviceDetails: { deviceLocked: true, verifiedBootState: 0 },
      success: true,
    });
    expect(emitTelemetryCustomEvent).not.toHaveBeenCalled();
  });
});
