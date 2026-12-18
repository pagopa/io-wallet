---
"io-wallet-user-func": minor
---

Reject the Android key attestations whose records are inconsistent with the provenance of the chain, typical of an attestation forged in software with a key issued by the Google Remote Key Provisioning (RKP) servers to another device, which would otherwise pass as a stock OS:

- a Keymaster record (attestation version below 100) in a chain issued by the RKP servers, which require KeyMint;
- a verified boot state different from the one recorded by the RKP servers when the key was provisioned (provisioning information extension `1.3.6.1.4.1.11129.2.1.30`, e.g. `orange` for a device attested as locked).

The rejections are tracked with the `ANDROID_KEY_ATTESTATION_INCONSISTENT` telemetry event (`check`, `manufacturer`). A verified (green) OS whose build is not approved by the RKP servers is not rejected yet, it is only tracked with the `ANDROID_KEY_ATTESTATION_NOT_APPROVED_BUILD` event (`buildStatus`, `manufacturer`, `verifiedBootKey`), to assess it without rejecting stock builds not yet approved and custom OSes signed with their own keys.
