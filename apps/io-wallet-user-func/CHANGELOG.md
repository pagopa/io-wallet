# io-wallet-user-func

## 5.5.1

### Patch Changes

- b3fad58: Return 403 Forbidden instead of 500 when the nonce is invalid, expired or already used
- Updated dependencies [b3fad58]
  - io-wallet-common@1.8.1

## 5.5.0

### Minor Changes

- e3e167a: Return the wallet instance's status list reference in `GET /wallet-instances/{id}/status` when available.

## 5.4.0

### Minor Changes

- b37a6d9: Added `nonce` request parameter to the wallet instance creation API and deprecated `challenge`. Exactly one of the two must be provided.

## 5.3.1

### Patch Changes

- af637df: Skip credential revocation during wallet instance renewal.

## 5.3.0

### Minor Changes

- 7aca3a7: Updated pnpm to 12.23.0

### Patch Changes

- Updated dependencies [7aca3a7]
  - io-wallet-common@1.8.0

## 5.2.7

### Patch Changes

- 8e4b581: Fix Android integrity check failures when the app’s bundle ID is not first in the allowed list.

## 5.2.6

### Patch Changes

- c62e2c5: Added retry Play Integrity Google API

## 5.2.5

### Patch Changes

- 8883856: Updated @pagopa/azure-tracing package

## 5.2.4

### Patch Changes

- 03778d9: Removed Documenti su IO specific emails

## 5.2.3

### Patch Changes

- 9ff0cae: Updated creation and revocation WI emails

## 5.2.2

### Patch Changes

- 57f1958: fix: update wallet activation email FAQ link

## 5.2.1

### Patch Changes

- b40b64d: Fix Play Integrity bug and validate attestation request platform against wallet instance in createWIA, createKA and createWA when possible

## 5.2.0

### Minor Changes

- 9d4f589: Added createEntityConfigurationV1 and createEntityConfigurationV2 functions

## 5.1.6

### Patch Changes

- 2fb89f8: JWT signing delegated to the configured signing API

## 5.1.5

### Patch Changes

- bbb0806: Updated @pagopa/io-app-email-templates dependency

## 5.1.4

### Patch Changes

- 9f7f22a: Updated subject and link in welcome ITW email
- 6e53dc4: Updated Email after Wallet Instance Creation (ITW)

## 5.1.3

### Patch Changes

- efb981e: Updated createWalletAttestation and createKeyAttestation for load tests

## 5.1.2

### Patch Changes

- 2463dfa: Remove env vars no longer needed

## 5.1.1

### Patch Changes

- 7dace66: Fix keyRepository dependency in CreateWalletAttestation

## 5.1.0

### Minor Changes

- e308227: Add V1/V2 entity configuration generation

## 5.0.2

### Patch Changes

- 3a2367f: Updated createWalletAttestation function: removed wallet attestation signing key from env var
- Updated dependencies [3a2367f]
  - io-wallet-common@1.7.2

## 5.0.1

### Patch Changes

- 92c7950: Simplified /wallet-attestations endpoint

## 5.0.0

### Major Changes

- 3e75b3d: Removed /wallet-unit-attestations endpoint and added the Key Vault JWT signing flow

### Patch Changes

- Updated dependencies [3e75b3d]
  - io-wallet-common@1.7.1

## 4.9.0

### Minor Changes

- f5abc59: Removed enqueueWhitelistedFiscalCodes and insertWhitelistedFiscalCodes functions

## 4.8.1

### Patch Changes

- 65ed781: Fix ITW creation email

## 4.8.0

### Minor Changes

- 7483b42: Updates Android Key Attestation certificate validation to apply the requested RKP/Non-RKP expiration policy

## 4.7.1

### Patch Changes

- 5e60d01: Fix android root expiry handling and chain validation

## 4.7.0

### Minor Changes

- a0e1e5a: Added /key-attestations endpoint

## 4.6.3

### Patch Changes

- da93643: Derive JWT alg from EC curve

## 4.6.2

### Patch Changes

- 1877d44: Refactored JWT signing key
- Updated dependencies [1877d44]
  - io-wallet-common@1.7.0

## 4.6.1

### Patch Changes

- ce2001c: Updated TSL x5c header

## 4.6.0

### Minor Changes

- 1659e7b: Added new http endpoint PUT /wallet-instances/status

### Patch Changes

- Updated dependencies [1659e7b]
  - io-wallet-common@1.6.1

## 4.5.1

### Patch Changes

- c82a8fc: Updated insertWhitelistedFiscalCodes function

## 4.5.0

### Minor Changes

- 5bca962: Added functions enqueueWhitelistedFiscalCodes and insertWhitelistedFiscalCodes to insert fiscal codes in the whitelist"

## 4.4.1

### Patch Changes

- cd0a971: Removed CreateWalletInstanceStatusEnabled flag

## 4.4.0

### Minor Changes

- ff978fc: Added TLS and updated wallet instance creation to include status list reference

### Patch Changes

- Updated dependencies [ff978fc]
  - io-wallet-common@1.6.0

## 4.3.8

### Patch Changes

- ad51f83: Wallet Instance Attestation: sub is now set to the SHA-256 thumbprint of the Wallet App Attestation JWK (wallet instance identifier)

## 4.3.7

### Patch Changes

- 0cf2816: Updated wallet instance and unit attestation payloads: removed eudi_wallet_info, added alg to cnf.jwk, and included status in wallet unit attestation.

## 4.3.6

### Patch Changes

- ca1b779: Route Wallet Instance/Unit Attestation to new certificates-v-1.3 Cosmos container

## 4.3.5

### Patch Changes

- 051eb92: Add support for separate federation entity base path settings for spec 1.0 (Wallet Attestation) and 1.3 (Wallet Instance Attestation and Wallet Unit Attestation).

## 4.3.4

### Patch Changes

- 4e0a4f4: Ignore PID issuer request timeouts during credential revocation

## 4.3.3

### Patch Changes

- 7240897: Made PID credential revocation non-blocking when updating wallet instance status

## 4.3.2

### Patch Changes

- d435a70: Updated Android Key Attestation validation

## 4.3.1

### Patch Changes

- 091a1ec: Updated Android integrity assertion check

## 4.3.0

### Minor Changes

- ba8ca29: Added /wallet-unit-attestations endpoint

## 4.2.3

### Patch Changes

- be03221: Update wallet instance creation revocation flow to call PID Issuer /revokeAll only when at least one previous valid wallet instance is actually revoked

## 4.2.2

### Patch Changes

- beedc34: Removed PID Issuer health-check logic and extended PID Issuer credential revocation flow

## 4.2.1

### Patch Changes

- ccd6292: Removed delete /wallet-instances endpoint
- 21ba8de: ""

## 4.2.0

### Minor Changes

- 7b2941c: Added /wallet-instance-attestations endpoint

## 4.1.15

### Patch Changes

- 4c96fad: Add optional is_renewal to wallet instance creation (default false) and skip email enqueue when true

## 4.1.14

### Patch Changes

- 5ab3006: Updated npm dependencies
- Updated dependencies [5ab3006]
  - io-wallet-common@1.5.4

## 4.1.13

### Patch Changes

- a621f33: Updated dependencies
- Updated dependencies [a621f33]
  - io-wallet-common@1.5.3

## 4.1.12

### Patch Changes

- 9683312: Fixed HTTP status for Google Play Integrity API failures: external service errors now return 500 instead of 409

## 4.1.11

### Patch Changes

- 0917748: Added external OpenAPI spec

## 4.1.10

### Patch Changes

- 239a3b2: Removed migrateWalletInstances function

## 4.1.9

### Patch Changes

- c9157f7: Switched DB connection from connection string to Managed Identity

## 4.1.8

### Patch Changes

- 36b21c3: Removed Slack and Trial System related code

## 4.1.7

### Patch Changes

- f78da99: Refactors the MobileAttestationService class

## 4.1.6

### Patch Changes

- e5d4fc6: Fixed entity configuration purge to use Azure Front Door endpoint instead of classic CDN endpoint

## 4.1.5

### Patch Changes

- 9ae0766: Fix sendEmailOnWalletInstanceRevocation with storage account identity-based connection

## 4.1.4

### Patch Changes

- ef3cb43: Implement identity-based connections for queue trigger and output

## 4.1.3

### Patch Changes

- 744c896: Switched DB connection from Managed Identity to connection string

## 4.1.2

### Patch Changes

- 1e61622: ""

## 4.1.1

### Patch Changes

- 2252b2e: Updated migrateWalletInstances function

## 4.1.0

### Minor Changes

- 35f833d: Added function `migrateWalletInstances` to copy wallet instances data to new tenant database collection

## 4.0.0

### Major Changes

- c8e4777: Removed /token endpoint

## 3.11.1

### Patch Changes

- 3d1bcff: Removed the feature flag AndroidAttestationStatusListCheckFF in the getWalletInstanceStatus endpoint

## 3.11.0

### Minor Changes

- 4e07db8: Updated wallet instance creation email functionality to send different email templates based on user whitelist status

## 3.10.1

### Patch Changes

- e12cc1b: Upgraded the Function App to Node.js v22
- Updated dependencies [e12cc1b]
  - io-wallet-common@1.5.2

## 3.10.0

### Minor Changes

- ca00242: Updated wallet instance revocation email functionality to send different email templates based on user whitelist status

## 3.9.2

### Patch Changes

- 424eb1c: Added HTTP caching functionality to the Android attestation status fetch operation

## 3.9.1

### Patch Changes

- ee48858: Refactor the Android CRL handling from multiple URLs to a single URL

## 3.9.0

### Minor Changes

- f1860dc: Add support for multiple Google root keys

## 3.8.3

### Patch Changes

- 3dfaba7: Update `validateRevocation` to return immediately upon finding a revoked certificate

## 3.8.2

### Patch Changes

- 794e6c1: Migration from applicationinsights SDK to OpenTelemetry with @pagopa/azure-tracing package
- Updated dependencies [794e6c1]
  - io-wallet-common@1.5.1

## 3.8.1

### Patch Changes

- da5d5bd: Fix ext extraction from certificate

## 3.8.0

### Minor Changes

- 35a8477: Added wallet instance revocation by wallet provider in `getWalletInstanceStatus` function

### Patch Changes

- Updated dependencies [35a8477]
  - io-wallet-common@1.5.0

## 3.7.7

### Patch Changes

- 8b81b21: Added endpoint CDN purge after uploading a new file

## 3.7.6

### Patch Changes

- c8e7082: Updated node version and migrated from yarn to pnpm
- Updated dependencies [c8e7082]
  - io-wallet-common@1.4.2

## 3.7.5

### Patch Changes

- f7f674d: Strengthened data validation in createWalletInstance and updated WalletInstance schema to allow string osPatchLevel for revoked instances
- Updated dependencies [f7f674d]
  - io-wallet-common@1.4.1

## 3.7.4

### Patch Changes

- ead85d6: Updated AI configuration

## 3.7.3

### Patch Changes

- 3581ee7: Updated user host.json file

## 3.7.2

### Patch Changes

- ef49aaa: Udpated host.json file

## 3.7.1

### Patch Changes

- 56ea851: Updated host.json file

## 3.7.0

### Minor Changes

- 8c7c0cb: Updated @azure/storage-blob and @azure/storage-queue dependencies"
- 1a07166: Updated dependencies

### Patch Changes

- 6c16860: Disabled email sending for fiscal codes in the whitelist
- Updated dependencies [1a07166]
  - io-wallet-common@1.4.0

## 3.6.2

### Patch Changes

- 9b9ec04: Updated vct Wallet Attestation

## 3.6.1

### Patch Changes

- d6017fd: Removed manual tracking of EntityNotFound exceptions in getCurrentWalletInstanceStatus

## 3.6.0

### Minor Changes

- 16ee9ce: Added x5c in wallet attestation mdoc cbor

## 3.5.5

### Patch Changes

- d72846d: Fixed `vct` value in wallet attestation SD-jWT

## 3.5.4

### Patch Changes

- 47905db: Added x5c generation for federation entity and wallet provider keys

## 3.5.3

### Patch Changes

- b4e56f0: Fix wallet attestation as mdoc cbor

## 3.5.2

### Patch Changes

- 901f649: Added support for using separate keys for the federation entity and the wallet provider

## 3.5.1

### Patch Changes

- 2a8ddc0: Fix typo
- 604a930: Removed trust_chain in wallet attestation header

## 3.5.0

### Minor Changes

- a74d443: Added wallet attestation mdoc cbor format

## 3.4.3

### Patch Changes

- e90742e: Fix: changed wallet attestation SD-JWT typ header in `dc+sd-jwt`

## 3.4.2

### Patch Changes

- c53ec5a: Temporarily removed `trust_chain` from wallet attestation header

## 3.4.1

### Patch Changes

- da599d1: Revert temp CRL fix

## 3.4.0

### Minor Changes

- 06ff9d0: Renamed endpoint /wallet-attestation in /wallet-attestations and updated createWalletAttestationV2 handler

## 3.3.6

### Patch Changes

- 0e14c2c: Fix CRL

## 3.3.5

### Patch Changes

- 1bc95f4: Added AddWalletInstanceUserIdFunction to populate wallet-instances-user-id collection

## 3.3.4

### Patch Changes

- 0543e2b: Removed collection `wallet-instances-user-id`

## 3.3.3

### Patch Changes

- 53c4ea2: Added in metadata.federation_entity.contacts field in EC

## 3.3.2

### Patch Changes

- 88979fc: Removed addWalletInstanceUserId function

## 3.3.1

### Patch Changes

- e22ca34: Fixed bug in /wallet-attestation endpoint

## 3.3.0

### Minor Changes

- 130ecca: Updated /wallet-attestation endpoint to return JWT and SD-JWT format

## 3.2.4

### Patch Changes

- cecfe31: Migrated Azure Blob Storage authentication from connection string to Azure Identity credentials

## 3.2.3

### Patch Changes

- b7705ee: Updated wallet provider entity configuration

## 3.2.2

### Patch Changes

- be80822: Added 503 response to the GET /whitelisted-fiscal-code/{fiscalCode} API

## 3.2.1

### Patch Changes

- be09148: Fix OpenAPI Spec

## 3.2.0

### Minor Changes

- aa53fb6: Added endpoint to check if a fiscal code is in the whitelist or not

## 3.1.0

### Minor Changes

- 6b58b6f: Added endpoint createWalletAttestationV2

## 3.0.4

### Patch Changes

- 89d6a5d: Removed the PUT /wallet-instances/current/status endpoint

## 3.0.3

### Patch Changes

- e0f6d17: Updated ioapp.it link in email

## 3.0.2

### Patch Changes

- 98321ad: Removed the check of the fiscal code list for sending the revocation email

## 3.0.1

### Patch Changes

- a1cc182: Bug fix: the revocation time in the email appears without considering the timezone

## 3.0.0

### Major Changes

- 19bb43d: Send email when wallet instance is revoked by user

## 2.4.0

### Minor Changes

- 1c8d468: Added deleteWalletInstances endpoint

## 2.3.4

### Patch Changes

- 248f6db: Removed feature flag on email sent after wallet instance creation

## 2.3.3

### Patch Changes

- f7ad7fa: Fix email on wallet instance creation title

## 2.3.2

### Patch Changes

- 24dd637: Add telemetryClient in sendEmailOnWalletInstanceCreation function

## 2.3.1

### Patch Changes

- b3ca3ff: Added fiscal codes whitelist for email test

## 2.3.0

### Minor Changes

- 4cf6097: Added email to the user after wallet instance creation

## 2.2.4

### Patch Changes

- 8798c8f: Revert to sync call to PID issuer for revoke

## 2.2.3

### Patch Changes

- 9d44162: Added async call to PID issuer
- Updated dependencies [9d44162]
  - io-wallet-common@1.3.2

## 2.2.2

### Patch Changes

- 50c4813: Add multiple Android CRL url

## 2.2.1

### Patch Changes

- e6e197b: Changed leaseContainerName for addWalletInstanceToValidationQueue function

## 2.2.0

### Minor Changes

- 02fd0bb: Removed migrateWalletInstances function

## 2.1.3

### Patch Changes

- d7e2dba: Changed cosmosdb env var in migrateWalletInstances function

## 2.1.2

### Patch Changes

- d1179a6: Updated migrateWalletInstances function

## 2.1.1

### Patch Changes

- 1671ade: Updated turbo dependency version
- Updated dependencies [1671ade]
  - io-wallet-common@1.3.1

## 2.1.0

### Minor Changes

- 94c97c3: Added migrateWalletInstances user function and updated repository dependencies

### Patch Changes

- Updated dependencies [94c97c3]
  - io-wallet-common@1.3.0

## 2.0.2

### Patch Changes

- 0feaede: Remove unused algs

## 2.0.1

### Patch Changes

- 125dfbe: Added getWalletInstance endpoint

## 2.0.0

### Major Changes

- 2e7ce98: Updated getCurrentWalletInstanceStatus method from POST to GET

## 1.3.10

### Patch Changes

- 07d296c: Add revocation reason to Wallet Instance
- Updated dependencies [07d296c]
  - io-wallet-common@1.2.1

## 1.3.9

### Minor Changes

- 47c24e1: Add Wallet Instance Attested Key revocation event based

### Patch Changes

- 853fea6: Add slack notification message on Wallet Instance revocation
- Updated dependencies [47c24e1]
- Updated dependencies [853fea6]
  - io-wallet-common@1.2.0

## 1.3.8

### Patch Changes

- 40f7a27: Refactor certificates validation

## 1.3.7

### Patch Changes

- f465ea9: Refactor to validation result for attestation/assertion library

## 1.3.6

### Patch Changes

- 35fdcb0: Moved IO Web token validation to APIM
- Updated dependencies [35fdcb0]
  - io-wallet-common@1.1.1

## 1.3.5

### Patch Changes

- 47bcac6: Fix Android Attestation revocation validation

## 1.3.4

### Patch Changes

- 9486e3c: Added `requests` telemetry in Application Insights

## 1.3.3

### Patch Changes

- f9dbfdd: Add integrity error logs

## 1.3.2

### Patch Changes

- c51f327: Update AI settings

## 1.3.1

### Patch Changes

- 3a7b52d: Add functionName in application insights exceptions

## 1.3.0

### Minor Changes

- 4144850: Add exceptions log

### Patch Changes

- Updated dependencies [4144850]
  - io-wallet-common@1.1.0

## 1.2.7

### Patch Changes

- 8125ecf: Fix test attestation

## 1.2.6

### Patch Changes

- 7da8056: Increase security on test wallet attestation

## 1.2.5

### Patch Changes

- 940b7cc: Fix bug

## 1.2.4

### Patch Changes

- a905214: Add allowedDeveloperUsers
- 9b858ab: Add load test integration

## 1.2.3

### Patch Changes

- 795121e: Removed PDV service
- Updated dependencies [795121e]
  - io-wallet-common@1.0.4

## 1.2.2

### Patch Changes

- 8b6d769: Fix attestation bug and remove SkipChainValidation

## 1.2.1

### Patch Changes

- 00d2603: Add SkipChainValidation

## 1.2.0

### Minor Changes

- 9c920d2: Added setCurrentWalletInstanceStatus function in user-func and added 503 response status code

### Patch Changes

- Updated dependencies [9c920d2]
  - io-wallet-common@1.0.3

## 1.1.9

### Patch Changes

- 78e84ea: Added CosmosClient and fetch timeout as environment variables
- Updated dependencies [78e84ea]
  - io-wallet-common@1.0.2

## 1.1.8

### Patch Changes

- 261a3d9: Increase error details

## 1.1.7

### Patch Changes

- bdf1332: Added getCurrentWalletInstanceByFiscalCode in support function

## 1.1.6

### Patch Changes

- 96ba448: Added support health check function. Moved shared code in io-wallet-common package
- Updated dependencies [96ba448]
  - io-wallet-common@1.0.1

## 1.1.5

### Patch Changes

- c86eea3: Added io-wallet-support-func and io-wallet-common packages. Consequently refactored io-wallet-user-func
- Updated dependencies [c86eea3]
  - io-wallet-common@1.0.0

## 1.1.4

### Patch Changes

- 5ed07a0: Add io-web magic link jwt validation

## 1.1.3

### Patch Changes

- a164214: Removed trailing slash in the body passed to pid issuer API

## 1.1.2

### Patch Changes

- 0d20ef2: Added pid issuer health check toggler

## 1.1.1

### Patch Changes

- 0a9dc42: Fix error attestation and assertion

## 1.1.0

### Minor Changes

- 4a2649e: Added 409 status code for /wallet-instance and /token endpoints

## 1.0.1

### Patch Changes

- 776707c: Added deviceDetails

## 1.0.0

### Major Changes

- a52b443: Created user wallet function
