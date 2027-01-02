import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { describe, expect, it } from "vitest";

import { verifySshSignature } from "../sshsig";

const PRINCIPAL = "test@example.com";

const readFixture = (name: string) =>
  fs.readFileSync(path.join(__dirname, "fixtures", name));
const NAMESPACE = "attestation keys";

const sshString = (value: Buffer | string) => {
  const data = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf-8");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  return Buffer.concat([length, data]);
};

// Encodes an unsigned big endian integer as an SSH mpint, adding a leading zero when the high bit is set.
const sshMpint = (value: Buffer) => {
  const trimmed = value.subarray(value.findIndex((byte) => byte !== 0));
  return sshString(
    trimmed[0] >= 0x80 ? Buffer.concat([Buffer.from([0]), trimmed]) : trimmed,
  );
};

const CURVES = [
  {
    coordinateSize: 32,
    curveName: "nistp256",
    hashAlgorithm: "sha256",
    namedCurve: "P-256",
  },
  {
    coordinateSize: 48,
    curveName: "nistp384",
    hashAlgorithm: "sha384",
    namedCurve: "P-384",
  },
  {
    coordinateSize: 66,
    curveName: "nistp521",
    hashAlgorithm: "sha512",
    namedCurve: "P-521",
  },
] as const;

type Curve = (typeof CURVES)[number];

/**
 * Generates an ECDSA key pair and its allowed_signers line.
 */
const generateEcdsaSigner = (curve: Curve) => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: curve.namedCurve,
  });
  const jwk = publicKey.export({ format: "jwk" });
  const keyType = `ecdsa-sha2-${curve.curveName}`;
  const publicKeyBlob = Buffer.concat([
    sshString(keyType),
    sshString(curve.curveName),
    sshString(
      Buffer.concat([
        Buffer.from([0x04]),
        Buffer.from(jwk.x as string, "base64url"),
        Buffer.from(jwk.y as string, "base64url"),
      ]),
    ),
  ]);
  return {
    allowedSigners: `${PRINCIPAL} ${keyType} ${publicKeyBlob.toString("base64")}`,
    keyType,
    privateKey,
    publicKeyBlob,
  };
};

/**
 * Signs a message in the SSHSIG format with an ECDSA key, as `ssh-keygen -Y sign` does.
 */
const signEcdsa = (
  curve: Curve,
  signer: ReturnType<typeof generateEcdsaSigner>,
  message: Buffer,
  namespace = NAMESPACE,
) => {
  const hashAlgorithm = "sha512";
  const signedData = Buffer.concat([
    Buffer.from("SSHSIG", "utf-8"),
    sshString(namespace),
    sshString(""),
    sshString(hashAlgorithm),
    sshString(crypto.createHash(hashAlgorithm).update(message).digest()),
  ]);
  const signature = crypto.sign(curve.hashAlgorithm, signedData, {
    dsaEncoding: "ieee-p1363",
    key: signer.privateKey,
  });
  const r = signature.subarray(0, curve.coordinateSize);
  const s = signature.subarray(curve.coordinateSize);
  const signatureBlob = Buffer.concat([
    sshString(signer.keyType),
    sshString(Buffer.concat([sshMpint(r), sshMpint(s)])),
  ]);
  const version = Buffer.alloc(4);
  version.writeUInt32BE(1, 0);
  const blob = Buffer.concat([
    Buffer.from("SSHSIG", "utf-8"),
    version,
    sshString(signer.publicKeyBlob),
    sshString(namespace),
    sshString(""),
    sshString(hashAlgorithm),
    sshString(signatureBlob),
  ]);
  const lines = blob.toString("base64").match(/.{1,70}/g) ?? [];
  return [
    "-----BEGIN SSH SIGNATURE-----",
    ...lines,
    "-----END SSH SIGNATURE-----",
  ].join("\n");
};

describe("verifySshSignature", () => {
  const message = Buffer.from('{"verifiedBootKeys":[],"timestamp":1}');

  it("should verify a signature made by ssh-keygen with an ECDSA P-521 key", () => {
    // Signed with `ssh-keygen -Y sign -n "attestation keys"` and a test only key
    expect(() =>
      verifySshSignature({
        allowedSigners: readFixture("sshsig-p521-allowed_signers").toString(),
        armoredSignature: readFixture(
          "sshsig-p521-message.json.sig",
        ).toString(),
        message: readFixture("sshsig-p521-message.json"),
        namespace: NAMESPACE,
        principal: PRINCIPAL,
      }),
    ).not.toThrow();
  });

  it.each(CURVES)(
    "should verify the signatures of an ECDSA $namedCurve key",
    (curve) => {
      const signer = generateEcdsaSigner(curve);
      // Several signatures cover r and s values of different lengths
      for (let i = 0; i < 20; i++) {
        expect(() =>
          verifySshSignature({
            allowedSigners: signer.allowedSigners,
            armoredSignature: signEcdsa(curve, signer, message),
            message,
            namespace: NAMESPACE,
            principal: PRINCIPAL,
          }),
        ).not.toThrow();
      }
    },
  );

  it("should reject a tampered message signed with an ECDSA key", () => {
    const curve = CURVES[2];
    const signer = generateEcdsaSigner(curve);
    expect(() =>
      verifySshSignature({
        allowedSigners: signer.allowedSigners,
        armoredSignature: signEcdsa(curve, signer, message),
        message: Buffer.from('{"verifiedBootKeys":[],"timestamp":2}'),
        namespace: NAMESPACE,
        principal: PRINCIPAL,
      }),
    ).toThrow("Invalid SSH signature");
  });

  it("should reject an ECDSA signature with another namespace", () => {
    const curve = CURVES[2];
    const signer = generateEcdsaSigner(curve);
    expect(() =>
      verifySshSignature({
        allowedSigners: signer.allowedSigners,
        armoredSignature: signEcdsa(curve, signer, message, "file"),
        message,
        namespace: NAMESPACE,
        principal: PRINCIPAL,
      }),
    ).toThrow("Unexpected SSH signature namespace: file");
  });

  it("should reject an ECDSA signature made by a key which is not allowed", () => {
    const curve = CURVES[2];
    const signer = generateEcdsaSigner(curve);
    const other = generateEcdsaSigner(curve);
    expect(() =>
      verifySshSignature({
        allowedSigners: other.allowedSigners,
        armoredSignature: signEcdsa(curve, signer, message),
        message,
        namespace: NAMESPACE,
        principal: PRINCIPAL,
      }),
    ).toThrow("SSH signature has not been made by an allowed signer");
  });

  it("should verify an ECDSA signature when the allowed_signers file also contains an Ed25519 key", () => {
    const curve = CURVES[2];
    const signer = generateEcdsaSigner(curve);
    const ed25519 =
      "test@example.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIUg/m5CoP83b0rfSCzYSVA4cw4ir49io5GPoxbgxdJE";
    expect(() =>
      verifySshSignature({
        allowedSigners: `${signer.allowedSigners}\n${ed25519}\n`,
        armoredSignature: signEcdsa(curve, signer, message),
        message,
        namespace: NAMESPACE,
        principal: PRINCIPAL,
      }),
    ).not.toThrow();
  });
});
