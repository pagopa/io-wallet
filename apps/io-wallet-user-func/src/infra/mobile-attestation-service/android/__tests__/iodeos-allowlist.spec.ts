import * as crypto from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { describe, expect, it } from "vitest";

import {
  IODEOS_ALLOWLIST_SNAPSHOT,
  IODEOS_MINISIGN_PUBLIC_KEY,
  IodeOsAllowlist,
} from "../iodeos-allowlist";
import { parseMinisignPublicKey, verifyMinisignSignature } from "../minisign";

const readFixture = (name: string) =>
  fs.readFileSync(path.join(__dirname, "fixtures", name), "utf-8");

// Real files published by iodé on 2026-12-16
const ATTESTATION_JSON = readFixture("iodeos-attestation.json");
const ATTESTATION_MINISIG = readFixture("iodeos-attestation.json.minisig");
const MINISIGN_PUB = readFixture("iodeos-minisign.pub");
const IODEOS_TIMESTAMP = 1797433920;

const KEY_ID = Buffer.from("0123456789abcdef", "hex");

/**
 * Creates a throwaway minisign key pair and a signer which produces `.minisig` files like minisign.
 */
const createMinisignKey = () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519");
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
  const encodedPublicKey = Buffer.concat([
    Buffer.from("Ed"),
    KEY_ID,
    raw,
  ]).toString("base64");
  const sign = (
    message: Buffer,
    {
      prehashed = true,
      trustedComment = "timestamp:1797433986\tfile:attestation.json\thashed",
    } = {},
  ) => {
    const signed = prehashed
      ? crypto.createHash("blake2b512").update(message).digest()
      : message;
    const signature = crypto.sign(null, signed, privateKey);
    const globalSignature = crypto.sign(
      null,
      Buffer.concat([signature, Buffer.from(trustedComment)]),
      privateKey,
    );
    return [
      "untrusted comment: signature from minisign secret key",
      Buffer.concat([
        Buffer.from(prehashed ? "ED" : "Ed"),
        KEY_ID,
        signature,
      ]).toString("base64"),
      `trusted comment: ${trustedComment}`,
      globalSignature.toString("base64"),
      "",
    ].join("\n");
  };
  return { publicKey: encodedPublicKey, sign };
};

describe("verifyMinisignSignature", () => {
  it("should verify the real list signed by iodé and return the trusted comment", () => {
    expect(
      verifyMinisignSignature({
        message: Buffer.from(ATTESTATION_JSON),
        publicKey: MINISIGN_PUB,
        signature: ATTESTATION_MINISIG,
      }),
    ).toBe("timestamp:1797433986\tfile:attestation.json\thashed");
  });

  it("should pin the minisign public key published by iodé", () => {
    expect(parseMinisignPublicKey(MINISIGN_PUB).keyId).toBe("2AFE61744C9B190C");
    expect(MINISIGN_PUB.trim().split("\n")[1]).toBe(IODEOS_MINISIGN_PUBLIC_KEY);
  });

  it("should reject a tampered message", () => {
    expect(() =>
      verifyMinisignSignature({
        message: Buffer.from(ATTESTATION_JSON.replace("05f8", "05f9")),
        publicKey: MINISIGN_PUB,
        signature: ATTESTATION_MINISIG,
      }),
    ).toThrow(/Invalid minisign signature$/);
  });

  it("should reject a tampered trusted comment", () => {
    expect(() =>
      verifyMinisignSignature({
        message: Buffer.from(ATTESTATION_JSON),
        publicKey: MINISIGN_PUB,
        signature: ATTESTATION_MINISIG.replace(
          "timestamp:1797433986",
          "timestamp:1797433987",
        ),
      }),
    ).toThrow(/Invalid minisign trusted comment signature/);
  });

  it("should reject a signature made by another key", () => {
    const other = createMinisignKey();
    expect(() =>
      verifyMinisignSignature({
        message: Buffer.from(ATTESTATION_JSON),
        publicKey: MINISIGN_PUB,
        signature: other.sign(Buffer.from(ATTESTATION_JSON)),
      }),
    ).toThrow(/made by another key: EFCDAB8967452301/);
  });

  it.each([true, false])(
    "should verify a signature with prehashed = %s",
    (prehashed) => {
      const key = createMinisignKey();
      const message = Buffer.from("message");
      expect(
        verifyMinisignSignature({
          message,
          publicKey: key.publicKey,
          signature: key.sign(message, {
            prehashed,
            trustedComment: "comment",
          }),
        }),
      ).toBe("comment");
    },
  );

  it("should reject malformed signature files and keys", () => {
    const key = createMinisignKey();
    const message = Buffer.from("message");
    const lines = key.sign(message).split("\n");
    for (const signature of [
      lines.slice(1).join("\n"),
      [lines[0], lines[1], "comment", lines[3]].join("\n"),
      [lines[0], "not base64!", lines[2], lines[3]].join("\n"),
      [...lines.slice(0, 4), "extra"].join("\n"),
    ]) {
      expect(() =>
        verifyMinisignSignature({
          message,
          publicKey: key.publicKey,
          signature,
        }),
      ).toThrow(/Invalid minisign/);
    }
    expect(() => parseMinisignPublicKey("RWQMGZtM")).toThrow(
      /Invalid minisign public key/,
    );
  });
});

describe("IodeOsAllowlist", () => {
  it("should use the bundled snapshot until a signed list is applied", () => {
    const allowlist = new IodeOsAllowlist();
    expect(allowlist.getTimestamp()).toBe(0);
    expect([...allowlist.getKeys()]).toEqual(
      IODEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys,
    );
  });

  it("should bundle the keys of the real signed list", () => {
    const allowlist = new IodeOsAllowlist();
    allowlist.apply(ATTESTATION_JSON, ATTESTATION_MINISIG);
    expect(allowlist.getTimestamp()).toBe(IODEOS_TIMESTAMP);
    expect([...allowlist.getKeys()].sort()).toEqual(
      [...IODEOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys].sort(),
    );
  });

  it("should reject a downgrade to an older signed list", () => {
    const key = createMinisignKey();
    const allowlist = new IodeOsAllowlist({ publicKey: key.publicKey });
    const newer = JSON.stringify({
      timestamp: 2,
      verifiedBootKeys: ["AB".repeat(32)],
    });
    const older = JSON.stringify({
      timestamp: 1,
      verifiedBootKeys: ["cd".repeat(32)],
    });
    allowlist.apply(newer, key.sign(Buffer.from(newer)));
    expect([...allowlist.getKeys()]).toEqual(["ab".repeat(32)]);
    expect(() => allowlist.apply(older, key.sign(Buffer.from(older)))).toThrow(
      /iodéOS attestation keys downgrade detected: 1 < 2/,
    );
    expect([...allowlist.getKeys()]).toEqual(["ab".repeat(32)]);
  });

  it("should reject a list which is not signed by the pinned iodé key", () => {
    const key = createMinisignKey();
    const allowlist = new IodeOsAllowlist();
    const json = JSON.stringify({
      timestamp: IODEOS_TIMESTAMP + 1,
      verifiedBootKeys: ["ab".repeat(32)],
    });
    expect(() => allowlist.apply(json, key.sign(Buffer.from(json)))).toThrow(
      /another key/,
    );
    expect(allowlist.getTimestamp()).toBe(0);
  });

  it("should reject a signed list with an invalid schema", () => {
    const key = createMinisignKey();
    const allowlist = new IodeOsAllowlist({ publicKey: key.publicKey });
    const json = JSON.stringify({ timestamp: 1, verifiedBootKeys: ["key"] });
    expect(() => allowlist.apply(json, key.sign(Buffer.from(json)))).toThrow(
      /Invalid iodéOS attestation keys file/,
    );
  });

  it("should download the signed list and persist it in the cache file", async () => {
    const responses: Record<string, string> = {
      "https://test/attestation.json": ATTESTATION_JSON,
      "https://test/attestation.json.minisig": ATTESTATION_MINISIG,
    };
    const fetchFn = (async (url: string) =>
      new Response(responses[url] ?? "", {
        status: responses[url] ? 200 : 404,
      })) as typeof fetch;
    const cacheFile = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "iodeos-")),
      "cache.json",
    );
    const allowlist = new IodeOsAllowlist({
      attestationUrl: "https://test/attestation.json",
      cacheFile,
      fetchFn,
      signatureUrl: "https://test/attestation.json.minisig",
    });
    await allowlist.refresh();
    expect(allowlist.getTimestamp()).toBe(IODEOS_TIMESTAMP);
    // A new instance starts from the verified cache
    expect(new IodeOsAllowlist({ cacheFile }).getTimestamp()).toBe(
      IODEOS_TIMESTAMP,
    );
  });

  it("should keep the current list when the download fails", async () => {
    const allowlist = new IodeOsAllowlist({
      fetchFn: (async () => new Response("", { status: 503 })) as typeof fetch,
    });
    await expect(allowlist.refresh()).rejects.toThrow(/503/);
    expect(allowlist.getTimestamp()).toBe(0);
    expect(allowlist.getKeys().size).toBe(17);
  });
});
