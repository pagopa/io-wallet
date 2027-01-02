import * as crypto from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { describe, expect, it } from "vitest";

import {
  EOS_ALLOWED_SIGNERS,
  EOS_ALLOWLIST_SNAPSHOT,
  EOsAllowlist,
} from "../eos-allowlist";

const readFixture = (name: string) =>
  fs.readFileSync(path.join(__dirname, "fixtures", name), "utf-8");

// Real files published by e Foundation and Murena, downloaded on 2027-01-02
const ATTESTATION_JSON = readFixture("eos-attestation.json");
const ATTESTATION_SIG = readFixture("eos-attestation.json.sig");
const EOS_TIMESTAMP = 1795514116;
const PRINCIPAL = "device-OS-app-integrity@e.foundation";

const sshString = (value: Buffer | string) => {
  const data = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf-8");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  return Buffer.concat([length, data]);
};

/**
 * Creates a throwaway Ed25519 key, its allowed_signers line and a signer which produces the same
 * signatures as `ssh-keygen -Y sign -n <namespace>`.
 */
const createSshSigner = (namespace = "attestation keys") => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519");
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
  const publicKeyBlob = Buffer.concat([
    sshString("ssh-ed25519"),
    sshString(raw),
  ]);
  const allowedSigners = `${PRINCIPAL} ssh-ed25519 ${publicKeyBlob.toString("base64")}`;
  const sign = (message: string) => {
    const hash = crypto.createHash("sha512").update(message).digest();
    const signedData = Buffer.concat([
      Buffer.from("SSHSIG", "utf-8"),
      sshString(namespace),
      sshString(""),
      sshString("sha512"),
      sshString(hash),
    ]);
    const signature = crypto.sign(null, signedData, privateKey);
    const blob = Buffer.concat([
      Buffer.from("SSHSIG", "utf-8"),
      Buffer.from([0, 0, 0, 1]),
      sshString(publicKeyBlob),
      sshString(namespace),
      sshString(""),
      sshString("sha512"),
      sshString(
        Buffer.concat([sshString("ssh-ed25519"), sshString(signature)]),
      ),
    ]);
    const lines = blob.toString("base64").match(/.{1,70}/g) ?? [];
    return [
      "-----BEGIN SSH SIGNATURE-----",
      ...lines,
      "-----END SSH SIGNATURE-----",
      "",
    ].join("\n");
  };
  return { allowedSigners, sign };
};

describe("EOsAllowlist", () => {
  it("should use the bundled snapshot until a signed list is applied", () => {
    const allowlist = new EOsAllowlist();
    expect(allowlist.getTimestamp()).toBe(0);
    expect([...allowlist.getKeys()]).toEqual(
      EOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys,
    );
  });

  it("should pin the allowed_signers published by e Foundation", () => {
    expect(EOS_ALLOWED_SIGNERS).toBe(readFixture("eos-allowed_signers").trim());
  });

  it("should verify the real list signed by e Foundation and bundle its keys", () => {
    const allowlist = new EOsAllowlist();
    allowlist.apply(ATTESTATION_JSON, ATTESTATION_SIG);
    expect(allowlist.getTimestamp()).toBe(EOS_TIMESTAMP);
    expect([...allowlist.getKeys()].sort()).toEqual(
      [...EOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys].sort(),
    );
  });

  it("should ignore the extra fields of the /e/OS format", () => {
    const signer = createSshSigner();
    const allowlist = new EOsAllowlist({
      allowedSigners: signer.allowedSigners,
    });
    const json = JSON.stringify({
      devices: [{ codename: "shiba", verifiedBootState: "yellow" }],
      os: "/e/OS",
      timestamp: 1,
      verifiedBootKeys: ["AB".repeat(32)],
      version: 1,
    });
    allowlist.apply(json, signer.sign(json));
    expect([...allowlist.getKeys()]).toEqual(["ab".repeat(32)]);
  });

  it("should reject a tampered list", () => {
    const allowlist = new EOsAllowlist();
    expect(() =>
      allowlist.apply(
        ATTESTATION_JSON.replace("bf7cb6d5", "bf7cb6d6"),
        ATTESTATION_SIG,
      ),
    ).toThrow();
    expect(allowlist.getTimestamp()).toBe(0);
  });

  it("should reject a list which is not signed by the pinned /e/OS key", () => {
    const signer = createSshSigner();
    const allowlist = new EOsAllowlist();
    const json = JSON.stringify({
      timestamp: EOS_TIMESTAMP + 1,
      verifiedBootKeys: ["ab".repeat(32)],
    });
    expect(() => allowlist.apply(json, signer.sign(json))).toThrow();
    expect(allowlist.getTimestamp()).toBe(0);
  });

  it("should reject a list signed with another namespace", () => {
    const signer = createSshSigner("file");
    const allowlist = new EOsAllowlist({
      allowedSigners: signer.allowedSigners,
    });
    const json = JSON.stringify({
      timestamp: 1,
      verifiedBootKeys: ["ab".repeat(32)],
    });
    expect(() => allowlist.apply(json, signer.sign(json))).toThrow();
  });

  it("should reject a downgrade to an older signed list", () => {
    const signer = createSshSigner();
    const allowlist = new EOsAllowlist({
      allowedSigners: signer.allowedSigners,
    });
    const newer = JSON.stringify({
      timestamp: 2,
      verifiedBootKeys: ["ab".repeat(32)],
    });
    const older = JSON.stringify({
      timestamp: 1,
      verifiedBootKeys: ["cd".repeat(32)],
    });
    allowlist.apply(newer, signer.sign(newer));
    expect(() => allowlist.apply(older, signer.sign(older))).toThrow(
      /\/e\/OS attestation keys downgrade detected: 1 < 2/,
    );
    expect([...allowlist.getKeys()]).toEqual(["ab".repeat(32)]);
  });

  it("should reject a signed list with an invalid schema", () => {
    const signer = createSshSigner();
    const allowlist = new EOsAllowlist({
      allowedSigners: signer.allowedSigners,
    });
    const json = JSON.stringify({ timestamp: 1, verifiedBootKeys: ["key"] });
    expect(() => allowlist.apply(json, signer.sign(json))).toThrow(
      /Invalid \/e\/OS attestation keys file/,
    );
  });

  it("should download the signed list and persist it in the cache file", async () => {
    const responses: Record<string, string> = {
      "https://test/attestation.json": ATTESTATION_JSON,
      "https://test/attestation.json.sig": ATTESTATION_SIG,
    };
    const fetchFn = (async (url: string) =>
      new Response(responses[url] ?? "", {
        status: responses[url] ? 200 : 404,
      })) as typeof fetch;
    const cacheFile = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "eos-")),
      "cache.json",
    );
    const allowlist = new EOsAllowlist({
      attestationUrl: "https://test/attestation.json",
      cacheFile,
      fetchFn,
      signatureUrl: "https://test/attestation.json.sig",
    });
    await allowlist.refresh();
    expect(allowlist.getTimestamp()).toBe(EOS_TIMESTAMP);
    // A new instance starts from the verified cache
    expect(new EOsAllowlist({ cacheFile }).getTimestamp()).toBe(EOS_TIMESTAMP);
  });

  it("should keep the current list when the download fails", async () => {
    const allowlist = new EOsAllowlist({
      fetchFn: (async () => new Response("", { status: 503 })) as typeof fetch,
    });
    await expect(allowlist.refresh()).rejects.toThrow(/503/);
    expect(allowlist.getTimestamp()).toBe(0);
    expect(allowlist.getKeys().size).toBe(3);
  });
});
