# io-wallet-common

## 1.8.1

### Patch Changes

- b3fad58: Return 403 Forbidden instead of 500 when the nonce is invalid, expired or already used

## 1.8.0

### Minor Changes

- 7aca3a7: Updated pnpm to 12.23.0

## 1.7.2

### Patch Changes

- 3a2367f: Removed unused schemas and types

## 1.7.1

### Patch Changes

- 3e75b3d: Updated `jwk` module in package `common`

## 1.7.0

### Minor Changes

- 1877d44: Added the ECPrivateKeyWithKid codec for EC signing keys and removed the unused JWK kid validation helper

## 1.6.1

### Patch Changes

- 1659e7b: Added USER_DECEASED to the revocation reasons set

## 1.6.0

### Minor Changes

- ff978fc: Updated the WalletInstance type to support status list references

## 1.5.4

### Patch Changes

- 5ab3006: Updated npm dependencies

## 1.5.3

### Patch Changes

- a621f33: Updated dependencies

## 1.5.2

### Patch Changes

- e12cc1b: Upgraded the Function App to Node.js v22

## 1.5.1

### Patch Changes

- 794e6c1: Removed Application Insights dependency

## 1.5.0

### Minor Changes

- 35a8477: Added `sendTelemetryEvent` function

## 1.4.2

### Patch Changes

- c8e7082: Updated node version and migrated from yarn to pnpm

## 1.4.1

### Patch Changes

- f7f674d: Strengthened data validation in createWalletInstance and updated WalletInstance schema to allow string osPatchLevel for revoked instances

## 1.4.0

### Minor Changes

- 1a07166: Updated dependencies

## 1.3.2

### Patch Changes

- 9d44162: Added async call to PID issuer

## 1.3.1

### Patch Changes

- 1671ade: Updated turbo dependency version

## 1.3.0

### Minor Changes

- 94c97c3: Added migrateWalletInstances user function and updated repository dependencies

## 1.2.1

### Patch Changes

- 07d296c: Add revocation reason to Wallet Instance

## 1.2.0

### Minor Changes

- 853fea6: Add slack notification message on Wallet Instance revocation

### Patch Changes

- 47c24e1: Add Wallet Instance Attested Key revocation event based

## 1.1.2

### Patch Changes

- WalletInstanceRepository improvement

## 1.1.1

### Patch Changes

- 35fdcb0: Moved IO Web token validation to APIM

## 1.1.0

### Minor Changes

- 4144850: Add exceptions log

## 1.0.4

### Patch Changes

- 795121e: Removed PDV service

## 1.0.3

### Patch Changes

- 9c920d2: Added setCurrentWalletInstanceStatus function in user-func and added 503 response status code

## 1.0.2

### Patch Changes

- 78e84ea: Added CosmosClient and fetch timeout as environment variables

## 1.0.1

### Patch Changes

- 96ba448: Added support health check function. Moved shared code in io-wallet-common package

## 1.0.0

### Major Changes

- c86eea3: Added io-wallet-support-func and io-wallet-common packages. Consequently refactored io-wallet-user-func
