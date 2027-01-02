---
"io-wallet-user-func": minor
---

Support Android devices running iodéOS with a locked bootloader through hardware key attestation, with the same rules as GrapheneOS:

- the key attestation accepts the `SelfSigned` verified boot state also when the verified boot key is included in the official iodéOS list (https://gitlab.iode.tech/ota/ota/-/tree/master/signing, `attestation.json` in the GrapheneOS format), verified with the pinned minisign key which signs the iodéOS builds, refreshed every 24 hours with a bundled snapshot and protection against downgrades;
- as for GrapheneOS, the wallet instance key must be attested by an app attest key and the AVB test key blocklists are always enforced;
- the `ANDROID_INTEGRITY_FALLBACK_SUCCEEDED` telemetry event reports `os: iodeos` for the devices running iodéOS.
