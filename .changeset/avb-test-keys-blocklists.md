---
"io-wallet-user-func": minor
---

Reject the Android key attestations of an OS whose verified boot key is a public test key, as anyone could sign a modified OS which boots with the same verified boot state:

- the AOSP test keys (AVB, GSI and build test keys) are rejected with the reason `VerifiedBootKey of the <verified|self-signed> OS is a public AOSP test key`;
- the manufacturers' test keys collected by NCC Group (https://github.com/nccgroup/test_avb_key), and the default keys of the MediaTek SDK compiled into the lk bootloader of devices of several manufacturers (both as AVB public key and as modulus digest, the latter having been attested by a Volla device), are rejected with the reason `VerifiedBootKey of the <verified|self-signed> OS is a public manufacturer test key`.

The blocklists are enforced for a verified OS (locked bootloader, `Verified` boot state) only by the hardware key attestation fallback, i.e. for the fresh key attestations accepted as integrity assertion proofs instead of Play Integrity, so that the standard flow is unaffected. They are always enforced for a self-signed OS, before its allowlist, as a safeguard for the allowlists of the self-signed OS.
