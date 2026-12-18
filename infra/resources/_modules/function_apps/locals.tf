locals {
  user_function_apps = {
    "01" = module.function_app_user.function_app
    "02" = module.function_app_user_02.function_app
  }

  # app settings shared across both the user-uat and user-prod Function Apps
  function_app_user_envs_shared_app_settings = merge({
    NODE_ENV = "production"

    // Keepalive fields are all optionals
    FETCH_KEEPALIVE_ENABLED             = "true"
    FETCH_KEEPALIVE_SOCKET_ACTIVE_TTL   = "110000"
    FETCH_KEEPALIVE_MAX_SOCKETS         = "40"
    FETCH_KEEPALIVE_MAX_FREE_SOCKETS    = "10"
    FETCH_KEEPALIVE_FREE_SOCKET_TIMEOUT = "30000"
    FETCH_KEEPALIVE_TIMEOUT             = "60000"

    EntityConfigurationStorageAccountName           = var.storage_account_cdn_name
    EntityConfigurationV1StorageContainerName       = "well-known"
    EntityConfigurationV2StorageContainerName       = "entity-configuration-v2"
    EntityConfigurationV1SigningKeyName             = "fake-wallet-provider-signing-key"
    EntityConfigurationV2SigningKeyName             = "fake-wallet-provider-signing-key"
    StatusListCapacityBits                          = "1048576"
    StatusListPageCount                             = "256"
    StatusListStorageContainerName                  = var.status_list_storage_container_name
    StatusListsIndexReservationSize                 = "128"
    StatusListsMinimumAllocationConflictsForScaleUp = "30"
    StatusListsMinimumRemainingTotalCapacity        = "1000000"

    EntityConfigurationV1FederationEntityContacts         = "pagopaspa@pec.pagopa.it"
    EntityConfigurationV1FederationEntityHomepageUri      = "https://io.italia.it"
    EntityConfigurationV1FederationEntityLogoUri          = "https://io.italia.it/assets/img/io-it-logo-blue.svg"
    EntityConfigurationV1FederationEntityPolicyUri        = "https://io.italia.it/privacy-policy"
    EntityConfigurationV1FederationEntityTosUri           = "https://io.italia.it/privacy-policy"
    EntityConfigurationV1FederationEntityOrganizationName = "PagoPA S.p.A."

    EntityConfigurationV2FederationEntityContacts                      = "pagopaspa@pec.pagopa.it"
    EntityConfigurationV2FederationEntityOrganizationName              = "PagoPA S.p.A."
    EntityConfigurationV2FederationEntityHomepageUri                   = "https://io.italia.it"
    EntityConfigurationV2FederationEntityLogoUri                       = "https://wallet.io.pagopa.it/images/logo-pagopa.svg"
    EntityConfigurationV2FederationEntityPolicyUri                     = "https://io.italia.it/privacy-policy"
    EntityConfigurationV2FederationEntityTosUri                        = "https://io.italia.it/privacy-policy"
    EntityConfigurationV2WalletSolutionLogoUri                         = "https://io.italia.it/assets/img/io-it-logo-blue.svg"
    EntityConfigurationV2WalletSolutionMetadataAuthorizationEndpoint   = "https://continua.io.pagopa.it/itw/auth"
    EntityConfigurationV2WalletSolutionMetadataCredentialOfferEndpoint = "https://continua.io.pagopa.it/itw/credential-offer"
    EntityConfigurationV2WalletSolutionMetadataWalletName              = "App IO"

    IosBundleIdentifiers            = "it.pagopa.app.io,it.pagopa.app.io.poc.itwallet"
    IosTeamIdentifier               = "M2X5YQ4BJ7"
    AndroidBundleIdentifiers        = "it.pagopa.io.app,it.pagopa.app.io.poc.itwallet,UnknownPackage,it.pagopa.io.app.canary"
    AndroidCrlUrl                   = "https://android.googleapis.com/attestation/status"
    AndroidPlayIntegrityUrl         = "https://www.googleapis.com/auth/playintegrity"
    AndroidPlayStoreCertificateHash = "feT-Pqrgg__NiwcDAehlAtPx6tHdZqwUK618VEdVT4I"
    AppleRootCertificate            = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUNJVENDQWFlZ0F3SUJBZ0lRQy9PK0R2SE4wdUQ3akc1eUgySVhtREFLQmdncWhrak9QUVFEQXpCU01TWXdKQVlEVlFRRERCMUJjSEJzWlNCQmNIQWdRWFIwWlhOMFlYUnBiMjRnVW05dmRDQkRRVEVUTUJFR0ExVUVDZ3dLUVhCd2JHVWdTVzVqTGpFVE1CRUdBMVVFQ0F3S1EyRnNhV1p2Y201cFlUQWVGdzB5TURBek1UZ3hPRE15TlROYUZ3MDBOVEF6TVRVd01EQXdNREJhTUZJeEpqQWtCZ05WQkFNTUhVRndjR3hsSUVGd2NDQkJkSFJsYzNSaGRHbHZiaUJTYjI5MElFTkJNUk13RVFZRFZRUUtEQXBCY0hCc1pTQkpibU11TVJNd0VRWURWUVFJREFwRFlXeHBabTl5Ym1saE1IWXdFQVlIS29aSXpqMENBUVlGSzRFRUFDSURZZ0FFUlRIaG1MVzA3QVRhRlFJRVZ3VHRUNGR5Y3RkaE5iSmhGcy9JaTJGZENnQUhHYnBwaFkzK2Q4cWp1RG5nSU4zV1ZoUVVCSEFvTWVRL2NMaVAxc09VdGdqcUs5YXVZZW4xbU1FdlJxOVNrM0ptNVg4VTYySCt4VEQzRkU5VGdTNDFvMEl3UURBUEJnTlZIUk1CQWY4RUJUQURBUUgvTUIwR0ExVWREZ1FXQkJTc2tSQlRNNzIrYUVIL3B3eXA1ZnJxNWVXS29UQU9CZ05WSFE4QkFmOEVCQU1DQVFZd0NnWUlLb1pJemowRUF3TURhQUF3WlFJd1FnRkduQnl2c2lWYnBUS3dTZ2Ewa1AwZThFZURTNCtzUW1UdmI3dm41M081K0ZSWGdlTGhwSjA2eXNDNVByT3lBakVBcDVVNHhEZ0VnbGxGN0VuM1ZjRTNpZXhaWnRLZVlucHF0aWpWb3lGcmFXVkl5ZC9kZ2FubXJkdUMxYm1UQkd3RAotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0t"
    GooglePublicKeys                = "LS0tLS1CRUdJTiBQVUJMSUMgS0VZLS0tLS0KTUlJQ0lqQU5CZ2txaGtpRzl3MEJBUUVGQUFPQ0FnOEFNSUlDQ2dLQ0FnRUFyN2JIZ2l1eHB3SHNLN1F1aTh4VQpGbU9yNzVndk1zZC9kVEVEREpkU1N4dGY2QW43eHlxcFJSOTBQTDJhYnhNMWRFcWxYbmYydHF3MU5lNFh3bDVqCmxSZmRuSkxtTjBwVHkvNGxqNC83dHYwU2szaWlLa3lwbkVVdFI2V2ZNZ0gwUVpmS0hNMStkaSt5OVRGUnR2NnkKLy8wcmIrVCtXOGE5bnNOTC9nZ2puYXI4NjQ2MXFPMHJPczJjWGpwM2tPRzFGRUo1TVZtRm1CR3RucktwYTczWApwWHlUcVJ4Qi9NMG4xbi9XOW5HcUM0RlNZYTA0VDZONVJJWkdCTjJ6Mk1UNUlLR2JGbGJDOFVyVzBEeFc3QVlJCm1RUWNIdEdsL20wMFFMVld1dEhRb1ZKWW5GUGxYVGNIWXZBU0x1K1JoaHNiRG14TWdKSjBtY0RwdnNDNFBqdkIKK1R4eXdFbGdTNzB2RTBYbUxEK09KdHZzQnNsSFp2UEJLQ09kVDBNUyt0Z1NPSWZnYSt6MVoxZzcrRFZhZ2Y3cQp1dm1hZzhqZlBpb3lLdnhuSy9FZ3NUVVZpMmdoenE4d20yN3VkL21JTTdBWTJxRU9SUjhHbzNUVkI0SHpXUWdwClpydDNpNU1JbENhWTUwNEx6U1JpaWdIQ3pBUGxId3MrVzByQjVOK2VyNS8ycEpLbmZCU0RpQ2lGQVZ0Q0xPWjcKZ0xpTW0wamhPMkI2dFVYSEkvK01SUGp5MDJpNTlsSU5NUlJldjU2R0t0Y2Q5cU8vMGtVSldkWlRkQTJYb1M4MgppeFB2WnRYUXBVcHVMMTJhYis5RWFESzhaNFJISllZZkNUM1E1dk5BWGFpV1ErOFBUV20yUWdCUi9ia3dTV2MrCk5wVUZnTlBOOVB2UWk4V0VnNVVtQUdNQ0F3RUFBUT09Ci0tLS0tRU5EIFBVQkxJQyBLRVktLS0tLQ==,LS0tLS1CRUdJTiBQVUJMSUMgS0VZLS0tLS0KTUhZd0VBWUhLb1pJemowQ0FRWUZLNEVFQUNJRFlnQUVJOW9qY1U3ZlBsc0ZDanh5NklScXpnZU9vSzBiK1lzVgo5RlBReXdpeXc4RVFSVGtKOXUzcXdmbkk0REdvU0xsQnFDbFRYSmZnZkNjWnZzNjBGaWtOTUhudTRma1J6T2JmCmdEa1UyS05YZXpUOS9SUStYdk5zbHhQSHJIQ293aEdyCi0tLS0tRU5EIFBVQkxJQyBLRVktLS0tLQ=="
    HardwarePublicTestKey           = "LS0tLS1CRUdJTiBQVUJMSUMgS0VZLS0tLS0KTUZrd0V3WUhLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFMDFtMHhmNXVqUTVnMjJGdloyemJGcnZ5THg5YgpnTjJBaUxWRnRjYTJCVUh0a2dwV3Y5WUpDRElzNmxQS3hWU3NFb25QVXZPTTJVcmNNUGdwMDRZZU9nPT0KLS0tLS1FTkQgUFVCTElDIEtFWS0tLS0t"

    # Hex encoded SHA-256 digests of the trusted app signing certificates, comma separated. They are required
    # to accept devices running GrapheneOS and any hardware key attestation sent as integrity assertion proof.
    # Only the official public releases distributed on Google Play Store and GitHub are authorized for now:
    # - it.pagopa.io.app (same certificate of AndroidPlayStoreCertificateHash)
    # - it.pagopa.io.app.canary
    # The other packages listed in AndroidBundleIdentifiers (e.g. the POC builds) are not authorized yet.
    AndroidSigningCertificateDigests = "7de4fe3eaae083ffcd8b070301e86502d3f1ead1dd66ac142bad7c5447554f82,681fba07171e4a0b09ddde905e74fd559a8f401ec371c7cd76af16090cf8e18f"

    WalletInstanceCreationEmailQueueName                 = var.wallet_instance_creation_email_queue_name
    WalletInstanceRevocationEmailQueueName               = var.wallet_instance_revocation_email_queue_name
    StatusListPublicationQueueName                       = var.status_list_publication_queue_name
    "AzureWebJobs.statusListPublicationMonitor.Disabled" = 1

    MailSender = "IO - l'app dei servizi pubblici <no-reply@io.italia.it>"

    AuthProfileApiBaseURL = "https://io-p-itn-auth-profile-func-02.azurewebsites.net"

    WalletAttestationWalletName = "IT Wallet"

    WalletAttestationOauthClientSub = "https://ioapp.it"

    FrontDoorProfileName  = var.front_door_profile_name
    FrontDoorEndpointName = var.front_door_endpoint_name

    AzureResourceGroupName = var.resource_group_name
    AzureSubscriptionId    = var.subscription_id

    NODE_OPTIONS = "--import @pagopa/azure-tracing"

    ApplicationInsightsResourceId = var.application_insights_resource_id
    },
  )

  # user prod app settings
  function_app_user_common_app_settings = merge(
    local.function_apps.common_app_settings,
    local.function_app_user_envs_shared_app_settings,
    {
      KeyVaultUrl                  = format("https://%s.vault.azure.net/", var.key_vault_wallet_name)
      StatusListStorageAccountName = var.storage_account_cdn_name
      StatusListBaseUrl = format(
        "https://wallet.io.pagopa.it/%s/",
        var.status_list_storage_container_name,
      )
      EntityConfigurationV1FederationEntityId               = "https://wallet.io.pagopa.it"
      EntityConfigurationV2FederationEntityId               = "https://wallet.io.pagopa.it/v2"
      EntityConfigurationV1FederationEntityJwksKeyNames     = "intermediate-key-v1-prod"
      EntityConfigurationV1SigningKeyName                   = "intermediate-key-v1-prod"
      EntityConfigurationV1WalletProviderJwksKeyNames       = "wa-key-v1-prod"
      EntityConfigurationV2FederationEntityJwksKeyNames     = "intermediate-key-v2-prod"
      EntityConfigurationV2SigningKeyName                   = "intermediate-key-v2-prod"
      EntityConfigurationV2WalletSolutionJwksKeyNames       = "leaf-key-v2-prod,leaf-key-v2"
      FederationEntityV2LogoUri                             = "https://wallet.io.pagopa.it/images/logo-pagopa.svg"
      KeyOperationsApiBaseUrl                               = "https://apim.internal.wallet.io.pagopa.it/api/wallet/keys/v1"
      TokenStatusListSigningKeyName                         = "leaf-key-v2-prod"
      WalletAttestationSigningKeyName                       = "wa-key-v1-prod"
      WalletInstanceAttestationSigningKeyName               = "leaf-key-v2-prod"
      KeyAttestationSigningKeyName                          = "leaf-key-v2-prod"
      PidIssuerApiBaseURL                                   = "https://util.wallet.ipzs.it"
      PidIssuerApiClientCertificate                         = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUM4RENDQWRpZ0F3SUJBZ0lVRnhWVkZnNFYzOTA3VWY0ZHVXZExURWFIQTVJd0RRWUpLb1pJaHZjTkFRRUwKQlFBd0R6RU5NQXNHQTFVRUF3d0VjbTl2ZERBZUZ3MHlOREEzTWpNeE1EQTBNREphRncwek5EQTNNakV4TURBMApNREphTUJFeER6QU5CZ05WQkFNTUJtTnNhV1Z1ZERDQ0FTSXdEUVlKS29aSWh2Y05BUUVCQlFBRGdnRVBBRENDCkFRb0NnZ0VCQUxsUHd2TTBxbTVvNGpoVHQ4cGRxYkhTR1pPbmpoejJSZG1iaVpkbmZqdm5UbCtwcVcwY1BRNHcKVk0xQkQrYllDKzVjbTVNRmRkNkt3SWM1SjBaRzJTcy9adEZpRTJKMnEvM084VDlkY0tQNHRBY0ZMcnVaTEtRbQpWZk5vZng4ZzN1cktBL01lTUhxZTR3U1RQU25iUGNPd0tYMmdsQlE2bU0vODdUdHdvd2RrWE9La1RkRGRDZlZMCjNyODhEVGNYR0ZDM2VsZlU1bSs4ZlUvVFVKMzMzMkR2MjNqRGY2ZEVPaUEwaDRBNTZob3FNLzlYQkU0OVZBNjMKakMzdlRKL0pObGFDMnlRYSs5Zno3TFRMV09WUFdNdFFhTm1XNGN4TnVJM01WZi8rWkFnOFNibWVkUG5rRjV5RApJeWlmM0pVb3F2elJjQ2JMaFg4Z0t5UU02UUxKVWI4Q0F3RUFBYU5DTUVBd0hRWURWUjBPQkJZRUZPZTJWTUE5Cll2eDBIWDYvdE1xeUkxNysxS05ZTUI4R0ExVWRJd1FZTUJhQUZGZFFmeGRsUUsvTEhzMjE4V2txQmp0c1daSWYKTUEwR0NTcUdTSWIzRFFFQkN3VUFBNElCQVFBb1lZL2tsQW1OVDA5TFZVU0JhZ3Fla0hwVnhJMjZCSVZUUHRuagpKdExsTXd0RHgxZHA5VGNXN3A4ZHFNaVVyWm4vVm10Vm9IUU95c3IrQlNuNHRqTG1taGtJQ2Zacm05SXQxTVA5ClIzWUdOVS96dzZSTlVpSGVCRnY2Snk0emI3dk1Nck1TM2h3eXdaMk0xaUlhZVdHeitFOHdNSDk1UVkxQU8rZjYKaERNa3p1dkJIVDhOQ1lRTTNOSlFNWFh1Nkx5VHBBQU93a3VlNHhmMjBmSXpYc1g1VGFTYXJZOXZ2VHJueW43awpBRkNQREkycTZ6MUNPcHNOcVlNMld2c014Y1ZNRU4zZEFZYWVMUlAzODNyVk9Ua1pnckN0SVlPYlVUNzVTSi81CkxMOVd1Zm1XY2xMY1BLR3UzRTBaZnIxM1daR1E5eW5EaEIwb01wUnpOdWFmN2hJMAotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0tCg=="
      PidIssuerApiRootCACertificate                         = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUZmRENDQTJTZ0F3SUJBZ0lSQUlSRFdKQ0RiMmM1UVlMTG5KcGR5Wjh3RFFZSktvWklodmNOQVFFTEJRQXcKUmpFTE1Ba0dBMVVFQmhNQ1FrVXhHVEFYQmdOVkJBb1RFRWRzYjJKaGJGTnBaMjRnYm5ZdGMyRXhIREFhQmdOVgpCQU1URTBkc2IySmhiRk5wWjI0Z1VtOXZkQ0JTTkRZd0hoY05NalV3T1RFM01ESTFOVFUyV2hjTk1qa3dOakl6Ck1EQXdNREF3V2pCVU1Rc3dDUVlEVlFRR0V3SkNSVEVaTUJjR0ExVUVDaE1RUjJ4dlltRnNVMmxuYmlCdWRpMXoKWVRFcU1DZ0dBMVVFQXhNaFIyeHZZbUZzVTJsbmJpQkhRME1nVWpRMklFOVdJRlJNVXlCRFFTQXlNREkxTUlJQgpJakFOQmdrcWhraUc5dzBCQVFFRkFBT0NBUThBTUlJQkNnS0NBUUVBMUp5ckdpdisyMTBMdzRMVHA5cXh4OVdDCm82dzhIbnhjVEtyNVh3UjZXd3RLaWRHWHJpTHFHWHRCSU5HVGk0SFVaMVZsM0ZVSXZzY0x3TmNxMkRSTHdqV3MKY1lGTkNsVm51U3c0Q3R3QWNmYTdJbHR6KzBGbUZlaC9LT1d2NUJmZ0N4QW85RmFlWFJHNzI1YjJlZWRvLzdmYgowekJjNk0vWGNmUVJFVnRlWjZHb3ZuTEU5NitUOFJ6UkltdlgzOFk4dlpvdWxwL1hXdjNwMDlDMXBncC81MysxCml0RGw3eGJyTTRzZ2xHTmtlSjVMQk4yZE9SMXNxV0NNWi9WNGE0Y1BRd29wQnRaaXMxdlZoNy9rNFM2WXNnazAKQ1RpNXZlaTBSU0VJaHhvRms0OEJIU1h6VEE0Rkp4cWpmYXVZQ1o0TTV0bVovUjVWZ1hPWjRDay9QaWZuWFFJRApBUUFCbzRJQlZUQ0NBVkV3RGdZRFZSMFBBUUgvQkFRREFnR0dNQk1HQTFVZEpRUU1NQW9HQ0NzR0FRVUZCd01CCk1CSUdBMVVkRXdFQi93UUlNQVlCQWY4Q0FRQXdIUVlEVlIwT0JCWUVGR2wwUHEvRFd3R1ZTZTRVUVZxVCtyRXcKbU5xaU1COEdBMVVkSXdRWU1CYUFGQU5jcTNPQmg2ak1zS2JWbE9JMmxrbi9CWmtzTUhzR0NDc0dBUVVGQndFQgpCRzh3YlRBdUJnZ3JCZ0VGQlFjd0FZWWlhSFIwY0RvdkwyOWpjM0F1WjJ4dlltRnNjMmxuYmk1amIyMHZjbTl2CmRISTBOakE3QmdnckJnRUZCUWN3QW9ZdmFIUjBjRG92TDNObFkzVnlaUzVuYkc5aVlXeHphV2R1TG1OdmJTOWoKWVdObGNuUXZjbTl2ZEhJME5pNWpjblF3TmdZRFZSMGZCQzh3TFRBcm9DbWdKNFlsYUhSMGNEb3ZMMk55YkM1bgpiRzlpWVd4emFXZHVMbU52YlM5eWIyOTBjalEyTG1OeWJEQWhCZ05WSFNBRUdqQVlNQWdHQm1lQkRBRUNBakFNCkJnb3JCZ0VFQWFBeUNnRUNNQTBHQ1NxR1NJYjNEUUVCQ3dVQUE0SUNBUUJFVVRpS3hlNWpFaW50QVJVdkxCbTkKcVdadEdpT1NWOUUrM2JudGJGRkJEQkFyb3F3QjZDajUzWnAvVzA4SHdneGFQWGRrVmFSTllIQi9lQWF0RXRTbQoxbGR0b29yZlBjK21WbHpid0N3ZmJwSXMydXFXNXJGNzhuZTM3cXkybytpVm5KcHRxOUF6UG5sQzAzK3poaEI5Ckp3bWpVWFZ0UHVxUVo5NnRGbDBmQVQ3N3hHU0x6Q084eWZFRHJ4Q3FkV3oyd25lU2hTYkNDc0MxNUpCMDdPZ08KU3RFK01zVkJrd2U1K1BOekFsQXI4Tlo2ZjhtemVZL0Z6YUJ6bGhZdzUrYzF5eXpYSnFwK2dqUlhXckxwRDNIbwpoR092SVhJdkNCbnlWcllJL0hQZTZEUjV3N290ZXVpOVJ0MHhmVVV1ZGFUa3QwaXo3ZmMyM2VHYm9aK2JwdmdUCmdiZC9rWUs2Sk9yeGF3TXlmQll4clI1ekRISUpYME13czk5RE5nQUNLQlVmRmFkS0Fmd0Z3MCswYWlyWTVXQUkKWHM4eWhDYjVYR3d5elZwY0IzMEJyUWJXdHFkSTBQb0U5dXNOdk5iSDNZRkdmdVM4b1JtQUpFZ1VVUW53T29HSwpqTVd0SGFjdzBuOFFFU2RSTTI3NExKdkxkOW53YXdZVTRzdkpwZjA2RnRLUHFHSDNuWGVmTDc0MU5POUt6REFHClBNMTFZU2N5SlZmWWRCRFhGTTg2SFUxZkJHVEtsa0xjRy9xTUp4T3FwcFk0d3lkUkkza29TSDZBNzhuTzJRYUoKeXFqVE9ReUNOSGFTbG1HamRpT3ZoSjh5MVBpYXpIbnV2V0J4NnorN0pKRjJ1a3FxZmpsU0FSd3lma2ZuUlVJWQpsYTdaWUVxY2M1NmVvUEFpRWxodnJnPT0KLS0tLS1FTkQgQ0VSVElGSUNBVEUtLS0tLQotLS0tLUJFR0lOIENFUlRJRklDQVRFLS0tLS0KTUlJRlJEQ0NCQ3lnQXdJQkFnSVFkYWk2MkhqNHJ6QmZjdDBjRVVEZk9qQU5CZ2txaGtpRzl3MEJBUXdGQURCTQpNU0F3SGdZRFZRUUxFeGRIYkc5aVlXeFRhV2R1SUZKdmIzUWdRMEVnTFNCU016RVRNQkVHQTFVRUNoTUtSMnh2ClltRnNVMmxuYmpFVE1CRUdBMVVFQXhNS1IyeHZZbUZzVTJsbmJqQWVGdzB4T1RFeE1qQXdNREF3TURCYUZ3MHkKT1RBek1UZ3dNREF3TURCYU1FWXhDekFKQmdOVkJBWVRBa0pGTVJrd0Z3WURWUVFLRXhCSGJHOWlZV3hUYVdkdQpJRzUyTFhOaE1Sd3dHZ1lEVlFRREV4TkhiRzlpWVd4VGFXZHVJRkp2YjNRZ1VqUTJNSUlDSWpBTkJna3Foa2lHCjl3MEJBUUVGQUFPQ0FnOEFNSUlDQ2dLQ0FnRUFyS3gwTXVpelplVzY3VU1tSGFhSkRVVzZLWWl5cEIxajNkUEIKTEFsWGlUbWhWZWxuTkhjTWJ1UlZIVklsMGhOclh1RWRxYmQ5aVRKZkRaNmZMSHBqWUVBZnByQzJlSStaVkpZSQpXSzdrQnJ4aUJRSVd2NitvSXdPMmxBKzhibXpDeTlXbXV3enA5c0VDK3lIZVp0MFhxM1JDNy9CMEx5WDA2bXRWClc1RGJuZDllaHdwQSs2MFphL3YzeW1DSTN0ckJqOWF1MVgvVVBJUHUxeFpNZzBVemF5ZlFodEFjTFd2enEzM3gKaGFuMUtOS3Q3L09FU3h5SC9CT2pPbktpV2hFcjFpZHhKKzJCTFcxbWdaS0h0QnRZZXN3L0N2cEdUMDE0WFBncgpTT01FaE10ZDlyUnFzMlg4UXA1UkppTWd5ejBVK1lIdFpSWUFUeHBrbDJZSXo0eDc0eXZBbmZrVThodnhWbW9XCnZ5eUZoYzE0T0pyclFtb0NOQmlERjA2VVZ2aTJnclh6bHQwOTg3NS9JSGMrZXhramF5elVjbk5EVjMzZytOZHAKVHhjMkJQbkFrR0EzUmQ3bUROaDBqYTZjb20xMFhVSytCdlhaWkc0Q0VLeUpzRXc3QjAxQWZpVEZpcGlDZVk2awpwNElnalNQNkozSEozOFpCZEtCTjlwRVczRWFNWHlsak1WbHhETmh2d3JZeWZmdm1YVk9tZmhYOHUzVjhYZXo0CjloY2M3TWRyR2N2emUvQXJCNlhaYkhsVWRteWRIS1p1RHVsNURLZ2phcVBmR3pBeG43RlVlLzVxeTJhcTNHWFEKb3A1S21nY2hhNEdQMjhSWit0NGl3QVNjNDZwYk5wUG9QYjE2b1owTGRyRUx4NTM5ejVpb0JzTDRLcU9oZzZDMwpKWEtsQXVNQ0F3RUFBYU9DQVNZd2dnRWlNQTRHQTFVZER3RUIvd1FFQXdJQmhqQVBCZ05WSFJNQkFmOEVCVEFECkFRSC9NQjBHQTFVZERnUVdCQlFEWEt0emdZZW96TENtMVpUaU5wWkovd1daTERBZkJnTlZIU01FR0RBV2dCU1AKOEV0L3FDNUZKSzVOVVBwam1vdmU0dDBidkRBK0JnZ3JCZ0VGQlFjQkFRUXlNREF3TGdZSUt3WUJCUVVITUFHRwpJbWgwZEhBNkx5OXZZM053TWk1bmJHOWlZV3h6YVdkdUxtTnZiUzl5YjI5MGNqTXdOZ1lEVlIwZkJDOHdMVEFyCm9DbWdKNFlsYUhSMGNEb3ZMMk55YkM1bmJHOWlZV3h6YVdkdUxtTnZiUzl5YjI5MExYSXpMbU55YkRCSEJnTlYKSFNBRVFEQStNRHdHQkZVZElBQXdOREF5QmdnckJnRUZCUWNDQVJZbWFIUjBjSE02THk5M2QzY3VaMnh2WW1GcwpjMmxuYmk1amIyMHZjbVZ3YjNOcGRHOXllUzh3RFFZSktvWklodmNOQVFFTUJRQURnZ0VCQUdCRDljSkxWUDJ2CmdQU2xvbXN0SFUzOGd1S1RlNEVMRUZPbk05T251eksySGx6bWdWU1BkZjRHbzdyOEZadDQrZDhsVnM3SlB0MnoKVEhZSy9jQTFmL0RZVDU2Y2xXWk85NzJHYnZqT3dtSG9wNExxQWU5MDJtUkJ4RW85NjZFRnNhQnF3azh6emV4VwpuUFoyOUNYSGMzZG9VMHdYaElQemNoNWQxOE1wNHkxUlJqeWJPT0RjODlRSlNCYXRhTVU5cklITlRGNnJlUHh3CmdMNC9rL3pyR2lDUkNSSitpYmxUTC9XSWhtMEVOZk5KTVR4bGJNSHhQWUg0YWlIYXJWQlhwWFBraVovODVrbkQKWE5jblRVVFpLRXRZNnhKRXhpQys1SUhEamRuV3ovVjJkOE1rUXgrbzdUUGJ3Z0YvU1ZjWWNwMEdQSkc2UmtMRApya056N1duOWdjaz0KLS0tLS1FTkQgQ0VSVElGSUNBVEUtLS0tLQotLS0tLUJFR0lOIENFUlRJRklDQVRFLS0tLS0KTUlJRFh6Q0NBa2VnQXdJQkFnSUxCQUFBQUFBQklWaFRDS0l3RFFZSktvWklodmNOQVFFTEJRQXdUREVnTUI0CkdBMVVFQ3hNWFIyeHZZbUZzVTJsbmJpQlNiMjkwSUVOQklDMGdVak14RXpBUkJnTlZCQW9UQ2tkc2IySmhiRgpOcFoyNHhFekFSQmdOVkJBTVRDa2RzYjJKaGJGTnBaMjR3SGhjTk1Ea3dNekU0TVRBd01EQXdXaGNOTWprd00KekU0TVRBd01EQXdXakJNTVNBd0hnWURWUVFMRXhkSGJHOWlZV3hUYVdkdUlGSnZiM1FnUTBFZ0xTQlNNekVUCk1CRUdBMVVFQ2hNS1IyeHZZbUZzVTJsbmJqRVRNQkVHQTFVRUF4TUtSMnh2WW1Gc1UybG5iakNDQVNJd0RRWQpKS29aSWh2Y05BUUVCQlFBRGdnRVBBRENDQVFvQ2dnRUJBTXdsZHBCNUJuZ2lGdlhBZzdhRXlpaWUvUVYyRWMKV3RpSEw4UmdKRHg3S0tuUVJmSk1zdVMrRmdna2JoVXFzTWdVZHdiTjFrMGV2MUxLTVBnajBNSzY2WDE3WVVoCmhCNXV6c1RnSGVNQ09GSjBtcGlMeDllK3BabzM0a25sVGlmQnRjK3ljc21XUTF6M3JESTZTWU9neFhHNzF1TAowZ1JneWttbUtQWnBPL2JMeUNpUjVaMktZVmMzckhRVTNIVGdPdTV5THk2Yys5Qzd2L1U5QU9FR00raUNLNjUKVHBqb1djNHpkUVE0Z09zQzBwNkhwc2srUUxqSmc2VmZMdVFTU2FHamxPQ1pnZGJLZmQvK1JGTyt1SUVuOHJVCkFWU05FQ01XRVpYcmlYNzYxM3QyU2Flcjlmd1JQdm0yTDdEV3pnVkdrV3FRUGFidW1EazNGMnhtbUZnaGNDQQp3RUFBYU5DTUVBd0RnWURWUjBQQVFIL0JBUURBZ0VHTUE4R0ExVWRFd0VCL3dRRk1BTUJBZjh3SFFZRFZSME8KQkJZRUZJL3dTMytvTGtVa3JrMVErbU9haTk3aTNSdThNQTBHQ1NxR1NJYjNEUUVCQ3dVQUE0SUJBUUJMUU52CkFVS3IreUF6djk1WlVSVW03bGdBSlFheXpFNGFHS0Fjenltdm1kTG02QUMydXBBclQ5Zkh4RDRxL2MyZEtnOApkRWUzamdyMjVzYndNcGpqTTVSY09PNUxsWGJLcjhFcGJzVThZdDVDUnN1WlJqKzl4VGFHZFdQb080enpVaHcKOGxvL3M3YXdsT3F6SkNLNmZCZFJveVYzWHBZS0JvdkhkN05BRGRCaisxRWJkZFRLSmQrODJjRUhoWFhpcGEwCjA5NU1KNlJNRzNOemR2UVhtY0lmZWc3akxRaXRDaHdzL3p5clZRNFBrWDQyNjhOWFNiN2hMaTE4WUl2RFFWRQpUSTUzTzl6SnJsQUdvbWVjc014ODZPeVhTaGtET095eUdlTWxoTHhTNjd0dFZiOStFN2dVSlRiMG8ySExPMDIKSlFaUjdya3BlRE1kbXp0Y3BIV0Q5ZgotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0t"
      WalletAttestationWalletLink                           = "https://wallet.io.pagopa.it"
      TrustAnchorUrl                                        = "https://ta.wallet.ipzs.it",
      WalletInstanceStorageAccountUrl                       = var.wallet_instance_storage_account_url
      WalletInstanceStorageAccount__accountName             = var.wallet_instance_storage_account_name
      StatusListPublicationQueueStorageAccount__accountName = var.wallet_instance_storage_account_name
    },
    {
      for s in var.user_func.app_settings :
      s.name => s.key_vault_secret_name != null ? "@Microsoft.KeyVault(VaultName=${var.key_vault_wallet_name};SecretName=${s.key_vault_secret_name})" : s.value
    }
  )

  function_app_user_slot_disabled = [
    "generateEntityConfiguration",
    "generateEntityConfigurationV2",
    "statusListManager",
    "statusListPublicationDispatcher",
    "statusListPublication",
    "revokeWalletInstances",
    "sendEmailOnWalletInstanceCreation",
    "sendEmailOnWalletInstanceRevocation",
  ]

  function_app_user_02_disabled = concat(
    local.function_app_user_slot_disabled,
    ["statusListPublicationMonitor"],
  )

  function_app_user_02_app_settings = merge(
    local.function_app_user_common_app_settings,
    {
      for to_disable in local.function_app_user_02_disabled :
      format("AzureWebJobs.%s.Disabled", to_disable) => 1
    }
  )

  function_app_user_uat_both_slots_disabled = [
    "sendEmailOnWalletInstanceCreation",
    "sendEmailOnWalletInstanceRevocation",
  ]

  function_app_user = {
    app_settings = merge(local.function_app_user_common_app_settings,
      {
        for to_disable in local.function_app_user_slot_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 0
      }
    )
    slot_app_settings = merge(local.function_app_user_common_app_settings,
      {
        for to_disable in local.function_app_user_slot_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 1
      }
    )
  }

  function_app_user_uat_common_app_settings = merge(
    local.function_app_user_envs_shared_app_settings,
    {
      EntityConfigurationStorageAccountName             = var.storage_account_cdn_name_uat
      EntityConfigurationV1StorageContainerName         = "entity-configuration-v1"
      KeyVaultUrl                                       = format("https://%s.vault.azure.net/", var.key_vault_wallet_name)
      AndroidBundleIdentifiers                          = "it.pagopa.io.app,it.pagopa.app.io.poc.itwallet,UnknownPackage,it.pagopa.io.app.canary"
      EntityConfigurationV1FederationEntityId           = "https://pre.wallet.io.pagopa.it/v1/"
      EntityConfigurationV2FederationEntityId           = "https://iwuitntrustst01.blob.core.windows.net/wallet-provider"
      EntityConfigurationV1SigningKeyName               = "intermediate-key-v1-pre"
      EntityConfigurationV1FederationEntityJwksKeyNames = "intermediate-key-v1-pre"
      EntityConfigurationV1WalletProviderJwksKeyNames   = "leaf-key-v1-pre"
      EntityConfigurationV2SigningKeyName               = "intermediate-key-pre"
      EntityConfigurationV2FederationEntityJwksKeyNames = "intermediate-key-pre"
      EntityConfigurationV2WalletSolutionJwksKeyNames   = "leaf-key-pre"
      KeyOperationsApiBaseUrl                           = "https://apim.internal.wallet.io.pagopa.it/api/wallet/keys/uat/v1"
      FrontDoorEndpointName                             = var.front_door_endpoint_name_uat
      FrontDoorProfileName                              = var.front_door_profile_name_uat
      PidIssuerApiBaseURL                               = "https://pre.util.wallet.ipzs.it"
      StatusListBaseUrl = format(
        "https://%s.blob.core.windows.net/%s/",
        var.status_list_storage_account_name_uat,
        var.status_list_storage_container_name_uat,
      )
      StatusListStorageAccountName                          = var.status_list_storage_account_name_uat
      PidIssuerApiClientCertificate                         = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUVCekNDQXUrZ0F3SUJBZ0lVWUxoRXhVMUVHcEZabkFjTXZqTVNXbkozeHU0d0RRWUpLb1pJaHZjTkFRRUwKQlFBd2daSXhDekFKQmdOVkJBWVRBa2xVTVE0d0RBWURWUVFJREFWTVlYcHBiekVOTUFzR0ExVUVCd3dFVW05dApZVEVXTUJRR0ExVUVDZ3dOVUdGbmIxQkJJRk11Y0M1QkxqRWtNQ0lHQTFVRUF3d2JabTl2TVRFdVlteHZZaTVqCmIzSmxMbmRwYm1SdmQzTXVibVYwTVNZd0pBWUpLb1pJaHZjTkFRa0JGaGR3WVdkdmNHRnpjR0ZBY0dWakxuQmgKWjI5d1lTNXBkREFlRncweU5UQTNNVGd3TmpNMU1EVmFGdzB6TlRBM01UWXdOak0xTURWYU1JR1NNUXN3Q1FZRApWUVFHRXdKSlZERU9NQXdHQTFVRUNBd0ZUR0Y2YVc4eERUQUxCZ05WQkFjTUJGSnZiV0V4RmpBVUJnTlZCQW9NCkRWQmhaMjlRUVNCVExuQXVRUzR4SkRBaUJnTlZCQU1NRzJadmJ6RXhMbUpzYjJJdVkyOXlaUzUzYVc1a2IzZHoKTG01bGRERW1NQ1FHQ1NxR1NJYjNEUUVKQVJZWGNHRm5iM0JoYzNCaFFIQmxZeTV3WVdkdmNHRXVhWFF3Z2dFaQpNQTBHQ1NxR1NJYjNEUUVCQVFVQUE0SUJEd0F3Z2dFS0FvSUJBUURMbXFhd21NSzRRcFA5UVduU24xMmtoRlNCCnVpL2JjdXVtd3JPVkVNSHZSUVdnZmtUc2UyN0QwaHdlZ0Q0eXA4cFBDZGFURkpubWRIalFxVFFpdG5xQkdtbFcKdW1UYjd0N05xUFNyYmpaMU9XM3NsczU3VndQWjJjSHU0MU9YT0ZzYTlHdWptRjBTYXBWZVFLMVBLSTJLOXNTRApjVGdqKzl2QUNKS2tHcXVQeXlUL2JVazhWbzM4UC9wTlJiQ2ZqWXJJWTRGYkVuZllTWm9nSnZEbVpjL0xydytHClVyYTUxT3MvekdrckVRQ3ZZRGk2RnB4OHllVkNIclBqS3Nwa3FUY05veURXejQ3VjBGaS9yZ3lxSVlGQ1psZjUKWDI0Tk1sczBWZm1uZE8zdGN6cERqb2pBUXJ6TGt5bjlTblNhTFFQYTl2K3o0TEV1TWhiTXlUQkVnblV2QWdNQgpBQUdqVXpCUk1CMEdBMVVkRGdRV0JCUmFCSEpYdGRHMS9idVVYVFZ6WER5ZlJteS9FekFmQmdOVkhTTUVHREFXCmdCUmFCSEpYdGRHMS9idVVYVFZ6WER5ZlJteS9FekFQQmdOVkhSTUJBZjhFQlRBREFRSC9NQTBHQ1NxR1NJYjMKRFFFQkN3VUFBNElCQVFBdlhiS0FhT015akF5VGN2N3Q3dWVxRG5BSTJXRmJwektyb2QyOW5JSG81Nlp2SUpNKwpMTWFEcDdvSEVXdUlPNEhwTTBRN2pOUU9HRjJtUzhGSHd4dlp3em4yS2RPc0RoMFhZYjJBc0ZGZ2pUVWgxOXRSClVaNXFmSHVBS2xPUFArbStKTXIrdUxUblNtSC81WEo1ZENYOEtVMldmUWJMby8raFhhMEJCMDFpWDRVU2ZOZEQKSk1QYUh0N3l6NHVSTzMrTlE5V2tza2VhU3YzZVlWYk51K2VNcUFPVjV4MHpaaHZ4ekVBRkJoaFNQb1oza1phTQorUXFWczBEMFRJMm9za3VRL3Y5cURrMkJ3NlNMV0xsSldjL1hSS3NGRkFqdGc2TWtJNGF0YXFJNFJ4L0xMTWlaCjE4bTdPTVdUeHcxZTIxMmRxS3JNZkRQcVdMLytTRmJVK2ZzcwotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0tCg=="
      IosBundleIdentifiers                                  = "it.pagopa.app.io,it.pagopa.app.io.poc.itwallet,it.pagopa.app.io.canary"
      PidIssuerApiRootCACertificate                         = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUhkVENDQlYyZ0F3SUJBZ0lRWERzL042MzhLUDRQejlPcitEK0ZVVEFOQmdrcWhraUc5dzBCQVFzRkFEQnIKTVFzd0NRWURWUVFHRXdKSlZERU9NQXdHQTFVRUJ3d0ZUV2xzWVc0eEl6QWhCZ05WQkFvTUdrRmpkR0ZzYVhNZwpVeTV3TGtFdUx6QXpNelU0TlRJd09UWTNNU2N3SlFZRFZRUUREQjVCWTNSaGJHbHpJRUYxZEdobGJuUnBZMkYwCmFXOXVJRkp2YjNRZ1EwRXdIaGNOTWpBd056QTJNRGN5TURVMVdoY05NekF3T1RJeU1URXlNakF5V2pDQmlURUwKTUFrR0ExVUVCaE1DU1ZReEVEQU9CZ05WQkFnTUIwSmxjbWRoYlc4eEdUQVhCZ05WQkFjTUVGQnZiblJsSUZOaApiaUJRYVdWMGNtOHhGekFWQmdOVkJBb01Ea0ZqZEdGc2FYTWdVeTV3TGtFdU1UUXdNZ1lEVlFRRERDdEJZM1JoCmJHbHpJRTl5WjJGdWFYcGhkR2x2YmlCV1lXeHBaR0YwWldRZ1UyVnlkbVZ5SUVOQklFY3pNSUlDSWpBTkJna3EKaGtpRzl3MEJBUUVGQUFPQ0FnOEFNSUlDQ2dLQ0FnRUFzNzNDaCt0Mm93bTNheVRreXF5ME9QdUNUaXlieFR5Uwo0Y1U0eTB0MlJHU3dDTmpMaC9yY3V0TzB5b3JpWnhWdFByTk1jSVJRNTQ0QlFoSEZ0L3lwVzdlK3Q4d1dLckhhCnIzQmtLd1NVYnFOd3BEV1AxYlhzN0lKVFZoSFhXR0FtN0FrMUZocnJCbXRYazhRdGR6VHpERHV4ZkZCSzdzQ0wKTjBKZHFvcWIxVjF6M3dzV3FBdnI0S2xTQ0ZXMDVOaDRiYVdtL2tYT21iOFUrWFI2a1VtdW9WdmlhM2lCaG90UgpUekFIVE85U1dXa2dqVGNpci9uaEJ2eUwyUm9xa2dZeVAvazUwYnpuYVZPR0ZuRld6ZmwwWG5yTS9zYWxmQ0JoCk8wLzF2TmFvVThlbFI2QXRiZENGQXVwZ1F5OTVHdUZJUlZTOG4vY0YwUXVwZlBqVWwra0dTTHp2R0FjKzZvTkUKYWxwQWhLSVMvK1AwdU9EelJyUzlFcTBXWDFpU2o2S0h0UU1OTjRaS3NTNG5zdXZZQ2FobkFjMFF3UXlvZHVBVwppVS95bmhVOVdUSUVlMVZJb0VERTc5TlBPSTIvODBScWJacWRwQUtVYWYwRnZ1cVZYaEVjamlKSnUrZDB3OVlOCmI3Z3VyZDZ4a2FTWGVtVy9mUDRpZEJpTmtkOGFDVkFkc2hHUVluNnloK25hMEx1NUlHODhaMmtTSUZjWER0d3kKempjeGtXODZwd2tPNkdla0VvbVZCTktjdjBDZXkyU21mOHVocFprMTVUU0NleUZEclpCV0g5T3NEc3QvVG5oegpwTjE1Nkh1dzNNM1JSZEVlZ3QzM2ZjeVB5a2d0MEhUaHhyRXY5RHdPemhzNmxDUTVSTlFKTzdadlpGMVppcWdUCkZPSjZ2czF4TXFFQ0F3RUFBYU9DQWZRd2dnSHdNQThHQTFVZEV3RUIvd1FGTUFNQkFmOHdId1lEVlIwakJCZ3cKRm9BVVV0aUlPc2lmZUdidGlmTjdPSENVeVFJQ050QXdRUVlJS3dZQkJRVUhBUUVFTlRBek1ERUdDQ3NHQVFVRgpCekFCaGlWb2RIUndPaTh2YjJOemNEQTFMbUZqZEdGc2FYTXVhWFF2VmtFdlFWVlVTQzFTVDA5VU1FVUdBMVVkCklBUStNRHd3T2dZRVZSMGdBREF5TURBR0NDc0dBUVVGQndJQkZpUm9kSFJ3Y3pvdkwzZDNkeTVoWTNSaGJHbHoKTG1sMEwyRnlaV0V0Wkc5M2JteHZZV1F3SFFZRFZSMGxCQll3RkFZSUt3WUJCUVVIQXdJR0NDc0dBUVVGQndNQgpNSUhqQmdOVkhSOEVnZHN3Z2Rnd2daYWdnWk9nZ1pDR2dZMXNaR0Z3T2k4dmJHUmhjREExTG1GamRHRnNhWE11CmFYUXZZMjRsTTJSQlkzUmhiR2x6SlRJd1FYVjBhR1Z1ZEdsallYUnBiMjRsTWpCU2IyOTBKVEl3UTBFc2J5VXoKWkVGamRHRnNhWE1sTWpCVExuQXVRUzRsTW1Zd016TTFPRFV5TURrMk55eGpKVE5rU1ZRL1kyVnlkR2xtYVdOaApkR1ZTWlhadlkyRjBhVzl1VEdsemREdGlhVzVoY25rd1BhQTdvRG1HTjJoMGRIQTZMeTlqY213d05TNWhZM1JoCmJHbHpMbWwwTDFKbGNHOXphWFJ2Y25rdlFWVlVTQzFTVDA5VUwyZGxkRXhoYzNSRFVrd3dIUVlEVlIwT0JCWUUKRkorS3NiWHhzZDZDOUNkOHZvak4zcWxEZ2FOTE1BNEdBMVVkRHdFQi93UUVBd0lCQmpBTkJna3Foa2lHOXcwQgpBUXNGQUFPQ0FnRUFKYnlnTW5LSjVNNmJ5cjVFY3RxMDVPRHF3Tk10a3k4VEVGM081NWc2UkhoeGJsZjZPZWdaCjR1aTQrRWxITk9JWGp5Y2JldVVHdUZBNExTY0NDOWZuSTFSbm44VEkyUTdPUDVZV2lmRWZucmRwOTl0L3RKelEKaGZkaTdaVGRSUlpaR1Y5eCtncmZSL1J0alQyQzNMdDlYNGxjYnVTeFRlYTNQSEF3d2kwQTNiWVJSMUw1Y2lQbQplQW5ZdEc5a3BhdDgvUnVDMjJveGlaWjVGZGpVNndyUldrQVNSTGlJd05jRklZZnZwVWJNV0VsYUNVaHFhQjJ5Cll2V0Y4bzAycG5hWWI0YnZUQ2c0Y1ZhYlZub2pVdXVYSDgxTGVRaGhzU1hMd2Nkd1NkZXcwTkw0ekNpTkNuMlEKaURacHoyYmlDV0RnZ2libVd4c1VVRjZBYnFNSG53c2RTOHZzS1hpRlFKSGVBZE5BaEEra3dwcVlBZGhVaUNkagpSVFVkdFJOVXVjTHZaRU4xT0F2Vll5b2c5eFlDZmh0a3FnWFFST01BTlArWi8reWFaYWhhUC9WZ2FrL1YwMHNlCkhkaDdGK0I2aDVIVmR3ZGgrMTdFMmpsK2FNVGZ5dkJGY2cySC85UWp5bDRUWThOVy82djBEUEs1MnNWdDhhMzUKSSs3eExHTFBvaEFsNHo2cEVmMk94Z2pNTmZYWENYUzMzc21SZ3oxZExRRm84VXBBYjNyZjg0emtYYXFFSTZRaQoyUCs1cGliVkZRaWdSYm40UmNFK0syYS9ubTJNL28rV1pUU2lvK0UrWVhhY25OazcxVmNPODJiaU9vZitqQktUCmlDM1hpN3JBbHlwbW1lK1FGQnc5RjFKODlpZzNzbVYvSGFOOHRPMGxmVHB2bTdadnpkNVRrTXM9Ci0tLS0tRU5EIENFUlRJRklDQVRFLS0tLS0KLS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUZ1ekNDQTZPZ0F3SUJBZ0lJVndvUmwwTEU0OHd3RFFZSktvWklodmNOQVFFTEJRQXdhekVMTUFrR0ExVUUKQmhNQ1NWUXhEakFNQmdOVkJBY01CVTFwYkdGdU1TTXdJUVlEVlFRS0RCcEJZM1JoYkdseklGTXVjQzVCTGk4dwpNek0xT0RVeU1EazJOekVuTUNVR0ExVUVBd3dlUVdOMFlXeHBjeUJCZFhSb1pXNTBhV05oZEdsdmJpQlNiMjkwCklFTkJNQjRYRFRFeE1Ea3lNakV4TWpJd01sb1hEVE13TURreU1qRXhNakl3TWxvd2F6RUxNQWtHQTFVRUJoTUMKU1ZReERqQU1CZ05WQkFjTUJVMXBiR0Z1TVNNd0lRWURWUVFLREJwQlkzUmhiR2x6SUZNdWNDNUJMaTh3TXpNMQpPRFV5TURrMk56RW5NQ1VHQTFVRUF3d2VRV04wWVd4cGN5QkJkWFJvWlc1MGFXTmhkR2x2YmlCU2IyOTBJRU5CCk1JSUNJakFOQmdrcWhraUc5dzBCQVFFRkFBT0NBZzhBTUlJQ0NnS0NBZ0VBcDhiRXBTbWtMTy9sR01Xd1VLTnYKVVR1ZkNsckp3a2c0Q3NJY29CaC9rYldIdVVBLzNSMW9Id2lEMVMwZWlLRDRqMWFQYlprQ2twQVcxVjhJYkluWAo0YXk4SU1LeDRJTlJpbWxOQUpaYWJ5L0FSSDZqRHVTUnpWanUzUHZISGtWSDNTZTVDQUdmcGlFZDlVRXRMMHo5CktLM2dpcTBpdEZabGpvWlVqNU5ES2Q0NVJuaWpNQ082emZCOUUxZkFYZEtEYTBoTXhLdWZnRnBiT3IzSnB5SS8KZ0Njeld3NjNpZ3hkQnpjSXkyelNla2NpUkRYRnpNd3VqdDBxN2JkOVpnMWZZVkVpVlJ2alJ1UGpQZEExWXByYgpyeFRJVzZITWlSdmhNQ2I4b0pzZmdhZEhId1Ryb3ptU0JwK1owNy9UNms5UW5Cbitsb2NlUEdYMm94Z2tnNFlRCjUxUStxRHAySkUrQkljWGpEd0w0azVSSElMdisxQTdUYUxuZHhIcUVndU5UVkhuZDI1elM4Z2ViTHJhOFB1MkYKYmU4bEVmS1hHa0poOTBxWDZJdXhFQWY2WllHeW9qblA5enovR1B2RzhWcUxXZUlDckh1UzBFNFVUMWxGOWd4ZQpLRit3NkQ5Rno4K3ZtMi83aE5OM1dwVnZySlNFbnU2OHdFcVBTcFA0UkNIaU1VVmhVRTRRMk9NMWZFd1p0TjRGCnY2TUduOGkxemVRZjF4Y0dEWHFWZEZVTmFCcjhFQnRpWkoxdDRKV2d3NVFIVncwVTVyMEYrN2lmNXQrTDRzYm4KZnBiMlU4V0FORkFvV1BBU1VIRVhNTHJtZUdPODlMS3RteXV5L3VFNWpGNjZDeUNVM251RHVQL2pWbzIzRWVrNwpqUEt4d1YyZHBBdE1LOW15R1BXMW4wc0NBd0VBQWFOak1HRXdIUVlEVlIwT0JCWUVGRkxZaURySW4zaG03WW56CmV6aHdsTWtDQWpiUU1BOEdBMVVkRXdFQi93UUZNQU1CQWY4d0h3WURWUjBqQkJnd0ZvQVVVdGlJT3NpZmVHYnQKaWZON09IQ1V5UUlDTnRBd0RnWURWUjBQQVFIL0JBUURBZ0VHTUEwR0NTcUdTSWIzRFFFQkN3VUFBNElDQVFBTAplM0tId0dDbVNVeUlXT1lkaVBjVVpFaW0yRmdLRGs4VE5kODFIZFR0QmpISWdUNXExZDA3R2pMdWtEMFIwaTcwCmpzTmpMaU5tc0dlK2I3YkFFemxncXFJMEpaTjFVdDZubmEwT2g0bFNjV29XUEJrZGcvaWFLV1crOUQrYTJmRHoKV29jaGNZQk55K0E0bXorNyt1QXdUYytHMDJVUUdSalJsd0t4SzNKQ2FLeWd2VTVhMmhpL2E1aUIwUDJhdmw0VgpTTTBSRmJuQUtWeTA2SWozUGphdXQyTDlIbUxlY0hnUUhFaGIycnlrT0xwbjdWVStYbGZmMUFOQVRJR2swazlqCnB3bENDUlQ4QUtuQ2dITlBMc0JBMlJGN1NPcDZBc0RUNnlnQkpsaDB3Y0J6SW0yVGxmMDVmYnNxNC9hQzR5eVgKWDA0ZmtaVDYvaXlqMkhZYXVFMnlPRStiK2gxSVlIa200dlA5cWRDYTZIQ1BTWHJXNWIwS0R0c3Q4NDIvNitPawpmY3ZIbFhIbzJxTjh4Y0w0ZEpJRUc0YXNwQ0pUUUxhcy9reDJ6L3VVTXNBMW4zWS9idVdRYnFDbUpxSzRMTDdSCks0WDlwMmpJdWdFcnNXeDBIYmh6bGVmdXQ4Y2w4QUJNQUxKK3RndUxIUFBBVUo0bHVlQUkzalptL3plbDBidFUKWkN6Sko3VkxrbjVsLzlNdDRibE92SCtrUVNHUVFYZW1PUi9xbnVPZjBHWnZCZXlxZG42L2F4YWc2N1hIL0pKVQpMeXNSSnlVM2VFeFJhckR6ekZoZEZQRnFTQlgvd2dlMnNZMFBqbHhRUnJNOXZ3R1lUN0paVkVjK05IdDRiVmFUCkxuUHFaaWg0elIwVXY2Q1BMeTY0TG83eUZJck02YlY4KzJ5ZERLWGhsZz09Ci0tLS0tRU5EIENFUlRJRklDQVRFLS0tLS0K"
      WalletAttestationWalletLink                           = "https://pre.wallet.io.pagopa.it/v1"
      TrustAnchorUrl                                        = "https://pre.ta.wallet.ipzs.it"
      TokenStatusListSigningKeyName                         = "leaf-key-pre"
      WalletAttestationSigningKeyName                       = "leaf-key-v1-pre"
      WalletInstanceAttestationSigningKeyName               = "leaf-key-pre"
      KeyAttestationSigningKeyName                          = "leaf-key-pre"
      CosmosDbEndpoint__accountEndpoint                     = var.cosmos_db_endpoint
      CosmosDbDatabaseName                                  = var.cosmos_database_name_uat
      CosmosDbRequestTimeout                                = "5000"
      PidIssuerApiRequestTimeout                            = "1000"
      HttpRequestTimeout                                    = "5000"
      WalletInstanceStorageAccountUrl                       = var.wallet_instance_storage_account_uat_url
      WalletInstanceStorageAccount__accountName             = var.wallet_instance_storage_account_uat_name
      StatusListPublicationQueueStorageAccount__accountName = var.wallet_instance_storage_account_uat_name
    },
    {
      for s in var.user_func.app_settings :
      s.name => "foo"
    },
    {
      PidIssuerApiClientPrivateKey = "@Microsoft.KeyVault(VaultName=${var.key_vault_wallet_name};SecretName=PidIssuerApiClientPrivateKeyPre)"
      GoogleAppCredentialsEncoded  = "@Microsoft.KeyVault(VaultName=${var.key_vault_wallet_name};SecretName=GoogleAppCredentialsEncoded)"
      AllowedDeveloperUsers        = "@Microsoft.KeyVault(VaultName=${var.key_vault_wallet_name};SecretName=AllowedDeveloperUsers)"
    }
  )

  # user uat app settings
  function_app_user_uat = {
    app_settings = merge(
      local.function_app_user_uat_common_app_settings,
      {
        for to_disable in local.function_app_user_slot_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 0
      },
      {
        for to_disable in local.function_app_user_uat_both_slots_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 1
      }
    )
    slot_app_settings = merge(
      local.function_app_user_uat_common_app_settings,
      {
        for to_disable in local.function_app_user_slot_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 1
      },
      {
        for to_disable in local.function_app_user_uat_both_slots_disabled :
        format("AzureWebJobs.%s.Disabled", to_disable) => 1
      }
    )
  }

  function_app_whitelist = {
    app_settings = {
      FUNCTIONS_WORKER_PROCESS_COUNT    = "1"
      BatchSize                         = "1000"
      CosmosDbEndpoint__accountEndpoint = var.cosmos_db_endpoint
      CosmosDbDatabaseName              = var.cosmos_database_name
      CosmosDbRequestTimeout            = "5000"
      CosmosContainerName               = "whitelisted-fiscal-codes"
      StorageAccountContainerName       = "whitelisted-fiscal-codes"
      BulkChunkSize                     = "200"
      DelayMs                           = "250"
      QueueName                         = "whitelisted-fiscal-codes"
      StorageAccount__accountName       = var.whitelisted_fiscal_codes_storage_account_name
      StorageAccount__blobServiceUri    = "https://${var.whitelisted_fiscal_codes_storage_account_name}.blob.core.windows.net"
    }
    slot_app_settings = {
      "AzureWebJobs.enqueueWhitelistedFiscalCodes.Disabled" = 1
      "AzureWebJobs.insertWhitelistedFiscalCodes.Disabled"  = 1
    }
  }

  function_app_support = {
    app_settings = merge({
      NODE_ENV = "production"

      // Keepalive fields are all optionals
      FETCH_KEEPALIVE_ENABLED             = "true"
      FETCH_KEEPALIVE_SOCKET_ACTIVE_TTL   = "110000"
      FETCH_KEEPALIVE_MAX_SOCKETS         = "40"
      FETCH_KEEPALIVE_MAX_FREE_SOCKETS    = "10"
      FETCH_KEEPALIVE_FREE_SOCKET_TIMEOUT = "30000"
      FETCH_KEEPALIVE_TIMEOUT             = "60000"
      },
      local.function_apps.common_app_settings
    )
  }

  function_apps = {
    common_app_settings = {
      CosmosDbEndpoint__accountEndpoint = var.cosmos_db_endpoint

      CosmosDbDatabaseName   = var.cosmos_database_name
      CosmosDbRequestTimeout = "5000"

      PidIssuerApiRequestTimeout = "1000"

      HttpRequestTimeout = "5000"
    }
  }
}
