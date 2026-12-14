/**
 * Blocklists of the Android Verified Boot (AVB) keys whose private key is publicly known.
 *
 * With a locked bootloader, the `Verified` boot state only means that the OS has been verified with a
 * key trusted by the bootloader as the manufacturer's one. If that key is a public test key, anyone can
 * sign a modified OS which still boots with the `Verified` state, so these devices can't be considered
 * secure devices.
 *
 * The values are the lowercase hex SHA-256 digests of the AVB public keys, i.e. the `verifiedBootKey`
 * reported by the key attestation (`avbtool extract_public_key_digest`), mapped to the name of the key.
 * They have been computed from the public keys following `RSAPublicKey.encode()` and
 * `MLDSAPublicKey.encode()` of avbtool, and the AOSP AVB unit tests confirm the digest of
 * `testkey_rsa2048.pem` (https://android.googlesource.com/platform/external/avb/+/refs/heads/main/test/avb_slot_verify_unittest.cc).
 */

/**
 * AOSP test keys, published with their private key in the AOSP sources:
 * - https://android.googlesource.com/platform/external/avb/+/refs/heads/main/test/data/ (AVB test keys);
 * - https://android.googlesource.com/platform/build/+/refs/heads/main/target/product/gsi/ (GSI test key);
 * - https://android.googlesource.com/platform/build/+/refs/heads/main/target/product/security/ (test keys
 *   of the builds, meant to sign apps and updates, blocked in case they are reused as AVB keys);
 * - https://android.googlesource.com/platform/build/+/refs/tags/android-9.0.0_r1/target/product/security/
 *   (verified boot 1.0 key, removed afterwards).
 */
export const AOSP_AVB_TEST_KEYS: ReadonlyMap<string, string> = new Map([
  [
    "0e84a0f0725841b15919a9db89705791c13d39be002516d2481dec3ed3f2b6ce",
    "external/avb/test/data/testkey_mldsa65.pem",
  ],
  [
    "1bbf8e310f1fb2f46cbb78a02dae49a072defca60ed34c7b94297ff47b1ab352",
    "build/target/product/security/sdk_sandbox",
  ],
  [
    "002fe7ff2d694978ae72584a516912132e7c257202119c791d83e350c5c2f87d",
    "build/target/product/gsi/testkey_rsa2048.pem",
  ],
  [
    "2bed47451bc698e9e82d92a6668bd03ab6cf8dd1a144341cb7f426f20b2879cf",
    "external/avb/test/data/testkey_rsa2048_2.pem",
  ],
  [
    "2ec52b1617dfd35327a766571a410c46a5d3299d2d0f858300a49bd614a8df21",
    "external/avb/test/data/testkey_mldsa87.pem",
  ],
  [
    "05b41893c4c223aac8efc3fea622e3613f5ad0b11d375d4651c63a2f99f6cb38",
    "build/target/product/security/media",
  ],
  [
    "7ec02ee1be696366f3fa91240a8ec68125c4145d698f597aa2b3464b59ca7fc3",
    "external/avb/test/data/testkey_cert_psk.pem",
  ],
  [
    "16cf038c37c6663fbc74c540410f92de48ce9b6a0177831d6c73a949bc717397",
    "build/target/product/security/bluetooth",
  ],
  [
    "22de3994532196f61c039e90260d78a93a4c57362c7e789be928036e80b77c8c",
    "external/avb/test/data/testkey_rsa2048.pem",
  ],
  [
    "044bf2c0da30ee94f16845c818a619f61c0b836a2b71697ccc5d67c2da387df2",
    "build/target/product/security/networkstack",
  ],
  [
    "77d6f842ad7a91bf6818ac72dd0f9d6a81e298f7677fe4ff12c05c73575ec2fa",
    "build/target/product/security/testkey",
  ],
  [
    "86b04a9d62807fda80cbf445118e8a4a73aa5937283b49e018e432dd8e3a76a1",
    "external/avb/test/data/testkey_cert_prk.pem",
  ],
  [
    "5875ecfe5a5f8d8c88662eb6efa7fc48a08dfa8f94fb9ce2652ddbf474d9ffbe",
    "build/target/product/security/nfc",
  ],
  [
    "7728e30f50bfa5cea165f473175a08803f6a8346642b5aa10913e9d9e6defef6",
    "external/avb/test/data/testkey_rsa4096.pem",
  ],
  [
    "b73b0be0cb60879844ab32d2c63319ee62a639ebd46035d74efb0d58957aa2e9",
    "build/target/product/security/shared",
  ],
  [
    "c608ffa5e7ee92984f4486e03088440c360cf315ec6a5f52aef790cb30efcec9",
    "external/avb/test/data/testkey_cert_puk.pem",
  ],
  [
    "ce464c0fefc023760adc3fe0207c282d337e1b91e3df7ab4fee43fcd620db46d",
    "external/avb/test/data/testkey_cert_pik.pem",
  ],
  [
    "e4d54d1a30ddcba2007b3a36e3d53cb08d7dd9b5c9fd3a0af537e87bfebf903f",
    "build/target/product/security/cts_uicc_2021",
  ],
  [
    "e15e2365469ce672a91d02cc8d9c2f29b787481e574d3b56ac774153d7ced614",
    "external/avb/test/data/testkey_rsa8192.pem",
  ],
  [
    "ec89a334185d0e5ecd7cd89fbae289449d3181329dcca7378eaaacff02339b7c",
    "build/target/product/security/platform",
  ],
  [
    "f1b00f9e0c4d74798f64b401becb120ad1acf06ecc4e040ef3715fac34a79bac",
    "build/target/product/security/verity (android-9.0.0_r1)",
  ],
]);

/**
 * Test keys of SoC and device manufacturers:
 * - keys whose private key has been published, as collected by NCC Group in
 *   https://github.com/nccgroup/test_avb_key (sample/aosp/external/avb/test/data/);
 * - default keys of the MediaTek SDK, compiled into the lk bootloader of devices of several manufacturers
 *   (e.g. Volla, Gigaset, Teracube): the keys of the two sample secure boot certificates
 *   (O=Mediatek, ST=Some-State, C=AU, valid 2015-2035) and the key stored next to the AOSP
 *   testkey_rsa2048. They are not production keys, even if their private key isn't known to be public.
 *   A Volla device attested the SHA-256 of the modulus of one of them as its verified boot key, instead
 *   of the SHA-256 of the AVB public key, so both digests are listed for each key.
 */
export const MANUFACTURER_AVB_TEST_KEYS: ReadonlyMap<string, string> = new Map([
  [
    "2c2b2aac2ee0910798fee7b3a95c1ebb3f95c34475c043a676361d282acaaf45",
    "MediaTek lk default key (modulus)",
  ],
  [
    "9af8a28bf1096b58751ab5ef5f696c5df3050124bb9fec51bd9bf190d04c618f",
    "MediaTek SDK sample certificate key 1 (modulus)",
  ],
  [
    "30ff3647a550f8cb83ddaa715e24acbd5e5014090daea0792147b8123b25b2a8",
    "MediaTek lk default key (AVB public key)",
  ],
  [
    "198fa0ddde147c292e431c363da9c18a814a4770544a19894a2d38e2d7b1300d",
    "MediaTek SDK sample certificate key 2 (AVB public key)",
  ],
  [
    "952a0d4b2ce11a057b3da1ba63105da1e4b5e52efab0cb16557ed267370e9506",
    "MediaTek SDK sample certificate key 2 (modulus)",
  ],
  [
    "954506898e657db57921882d53c45baac7d6ebc283f95e3f36c842187e4f207a",
    "MediaTek SDK sample certificate key 1 (AVB public key)",
  ],
  [
    "cf2f0bc143c118fe0075574ae952bac295b99045c2b2557566f176f48644da5f",
    "OnePlus testkey_rsa4096_oneplus.pem",
  ],
  [
    "dbf708886f651c2f87872822862da5557a7b04b2be6e72d4534780279a2f8116",
    "OnePlus testkey_rsa2048_oneplus.pem",
  ],
  [
    "ec2647574df2ea01127ee210f838965daa884e61888c49bbf6a9c59457f46b89",
    "Realtek testkey_rsa4096_realtek.pem",
  ],
  [
    "f2cfc4f17ccc67ac11e6223ca6a2594decf865603aed8895adb68c868e77ee47",
    "NCC Group sign_key.pem",
  ],
]);
