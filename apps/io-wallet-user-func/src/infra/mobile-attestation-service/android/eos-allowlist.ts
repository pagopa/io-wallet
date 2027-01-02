import * as fs from "fs";

import { parseAttestationKeysFile } from "./grapheneos-allowlist";
import { verifySshSignature } from "./sshsig";

/**
 * Official list of the /e/OS verified boot key fingerprints, signed by e Foundation and Murena. It uses the
 * GrapheneOS format, extended with the devices behind each key, which are ignored here.
 * {@link https://e.foundation/play-integrity-alternative/developer-guide/#keys}
 */
export const EOS_ATTESTATION_URL =
  "https://e.foundation/play-integrity-alternative/attestation.json";
export const EOS_ATTESTATION_SIGNATURE_URL =
  "https://e.foundation/play-integrity-alternative/attestation.json.sig";
const EOS_SIGNER_PRINCIPAL = "device-OS-app-integrity@e.foundation";
const EOS_SIGNATURE_NAMESPACE = "attestation keys";

/**
 * Pinned /e/OS allowed_signers, published at https://e.foundation/play-integrity-alternative/allowed_signers
 * (verified on 2027-01-02): the Ed25519 list-signing key, SHA256:YGtfxNDYZFGaKKvzaPdAWxbCiZXzBxNlaaZ3o+nhw9o.
 * The developer guide states that it is also published on gitlab.e.foundation, in the /e/OS documentation
 * and on the Mastodon account of e Foundation, but on 2027-01-02 it could not be found on any of them:
 * it must be confirmed out of band before relying on it.
 * A rotation is announced by signing the new allowed_signers with the previous key: this value must be
 * updated after verifying the new file.
 */
export const EOS_ALLOWED_SIGNERS =
  'device-OS-app-integrity@e.foundation namespaces="attestation keys" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIEA/n1PYUZnPUN8VxPBxidWIpjgjHOV+q1N12I0RPl8F';

/**
 * Snapshot of the /e/OS verified boot key fingerprints of the signed list with timestamp 1795514116
 * (2026-11-24), downloaded on 2027-01-02. It is only used as initial "last known good" list until the signed list is
 * downloaded and verified, its timestamp is 0 so that any signed list replaces it.
 */
export const EOS_ALLOWLIST_SNAPSHOT = {
  timestamp: 0,
  verifiedBootKeys: [
    "9ba0f20d964e0c638028acdac09a7f4675f12f295861512ef88d9b11a3f45094", // Fairphone 5, Fairphone 6, SHIFTphone 8 (green)
    "c31e6ae2f6860a3f73e0b7451790d1b9d53a6560ba5ae9e258fbed58b39691d7", // Gigaset GS6 (green)
    "bf7cb6d5ea5327cba4ad35a5ae709131cfad52b318319c90e07a6e3be4dcb175", // Teracube 2e, 2s (green); Pixel 5, 7, 8, Tablet (yellow)
  ],
};

export interface EOsAllowlistOptions {
  /**
   * Content of the /e/OS allowed_signers file, {@link EOS_ALLOWED_SIGNERS} by default.
   */
  allowedSigners?: string;
  attestationUrl?: string;
  /** Optional file used to persist the last verified list and signature across restarts. */
  cacheFile?: string;
  fetchFn?: typeof fetch;
  signatureUrl?: string;
  timeoutMs?: number;
}

/**
 * Provider of the allowed /e/OS verified boot keys.
 * The list is downloaded from {@link EOS_ATTESTATION_URL} and accepted only if:
 * - its OpenSSH signature has been made by the pinned /e/OS key with the "attestation keys" namespace;
 * - its timestamp is not older than the last accepted one, to protect against downgrade attacks.
 * On any failure the last accepted list is kept, it never fails open.
 * The keys of the devices which boot in the `Verified` state are listed too: they are only relevant when a
 * device reports the `SelfSigned` state, such as the Google Pixels relocked with the /e/OS key.
 */
export class EOsAllowlist {
  private keys: ReadonlySet<string> = new Set(
    EOS_ALLOWLIST_SNAPSHOT.verifiedBootKeys,
  );
  private timestamp = EOS_ALLOWLIST_SNAPSHOT.timestamp;

  constructor(private readonly options: EOsAllowlistOptions = {}) {
    this.loadCache();
  }

  /**
   * Verifies and applies a signed list.
   * @param json - The content of attestation.json.
   * @param signature - The content of attestation.json.sig.
   * @throws {Error} - If the signature is invalid, the file is malformed or older than the accepted one.
   */
  apply(json: string, signature: string) {
    verifySshSignature({
      allowedSigners: this.options.allowedSigners ?? EOS_ALLOWED_SIGNERS,
      armoredSignature: signature,
      message: Buffer.from(json, "utf-8"),
      namespace: EOS_SIGNATURE_NAMESPACE,
      principal: EOS_SIGNER_PRINCIPAL,
    });
    const file = parseAttestationKeysFile(json, "/e/OS");
    if (file.timestamp < this.timestamp) {
      throw new Error(
        `/e/OS attestation keys downgrade detected: ${file.timestamp} < ${this.timestamp}`,
      );
    }
    this.keys = new Set(file.verifiedBootKeys);
    this.timestamp = file.timestamp;
  }

  /**
   * @returns the allowed verified boot keys, lowercase hex encoded.
   */
  getKeys(): ReadonlySet<string> {
    return this.keys;
  }

  /**
   * @returns the timestamp of the accepted list, 0 for the bundled snapshot.
   */
  getTimestamp(): number {
    return this.timestamp;
  }

  /**
   * Downloads, verifies and applies the signed list.
   * @throws {Error} - If the download or the verification fails, the current list is kept.
   */
  async refresh() {
    const fetchFn = this.options.fetchFn ?? fetch;
    const download = async (url: string) => {
      const res = await fetchFn(url, {
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 10000),
      });
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
      return res.text();
    };
    const [json, signature] = await Promise.all([
      download(this.options.attestationUrl ?? EOS_ATTESTATION_URL),
      download(this.options.signatureUrl ?? EOS_ATTESTATION_SIGNATURE_URL),
    ]);
    this.apply(json, signature);
    this.saveCache(json, signature);
  }

  /**
   * Refreshes the list now and then periodically, logging failures.
   * @param intervalMs - The refresh interval, 24 hours by default.
   * @returns the interval timer.
   */
  startAutoRefresh(intervalMs = 24 * 60 * 60 * 1000) {
    const refresh = () =>
      this.refresh().catch((e) =>
        console.warn(
          `[/e/OS allowlist] refresh failed, keeping the list with timestamp ${this.timestamp}: ${e}`,
        ),
      );
    refresh();
    return setInterval(refresh, intervalMs).unref();
  }

  private loadCache() {
    const { cacheFile } = this.options;
    if (!cacheFile || !fs.existsSync(cacheFile)) return;
    try {
      const { json, signature } = JSON.parse(
        fs.readFileSync(cacheFile, "utf-8"),
      );
      this.apply(json, signature);
    } catch (e) {
      console.warn(`[/e/OS allowlist] ignoring invalid cache: ${e}`);
    }
  }

  private saveCache(json: string, signature: string) {
    const { cacheFile } = this.options;
    if (!cacheFile) return;
    fs.writeFileSync(cacheFile, JSON.stringify({ json, signature }));
  }
}
