---
"io-wallet-user-func": minor
---

Support Android devices running /e/OS with a locked bootloader through hardware key attestation, with the same rules as GrapheneOS and iodéOS:

- the key attestation accepts the `SelfSigned` verified boot state also when the verified boot key is included in the official /e/OS list (https://e.foundation/play-integrity-alternative/attestation.json, in the GrapheneOS format extended with the devices behind each key), verified with the pinned Ed25519 list-signing key of e Foundation (OpenSSH signature, namespace `attestation keys`), refreshed every 24 hours with a bundled snapshot and protection against downgrades;
- as for GrapheneOS and iodéOS, the wallet instance key must be attested by an app attest key and the AVB test key blocklists are always enforced;
- the `ANDROID_INTEGRITY_FALLBACK_SUCCEEDED` telemetry event reports `os: eos` for the devices running /e/OS.
