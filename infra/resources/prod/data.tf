data "azurerm_subscription" "current" {}

data "azurerm_client_config" "current" {}

data "azurerm_resource_group" "weu_common" {
  name = "${local.project_legacy}-rg-common"
}

data "azurerm_virtual_network" "vnet_common_itn" {
  name                = "${local.project}-common-vnet-01"
  resource_group_name = "${local.project}-common-rg-01"
}

data "azuread_group" "wallet_admins" {
  display_name = format("%s-%s-adgroup-wallet-admins", local.environment.prefix, local.environment.env_short)
}

data "azuread_group" "eng_admins" {
  display_name = format("%s-%s-adgroup-admin", local.environment.prefix, local.environment.env_short)
}

data "azurerm_application_insights" "common" {
  name                = "${local.project_legacy}-ai-common"
  resource_group_name = data.azurerm_resource_group.weu_common.name
}

data "azurerm_key_vault_secret" "notification_slack" {
  name         = "slack-wallet-channel-email"
  key_vault_id = module.key_vaults.key_vault_wallet.id
}

data "azurerm_key_vault_secret" "notification_email" {
  name         = "email-wallet"
  key_vault_id = module.key_vaults.key_vault_wallet.id
}

data "azurerm_user_assigned_identity" "infra_cd_id" {
  name                = "${local.project}-${local.environment.domain}-infra-github-cd-id-01"
  resource_group_name = data.azurerm_resource_group.wallet.name
}

data "azurerm_dns_zone" "io_pagopa_it" {
  name                = "io.pagopa.it"
  resource_group_name = "io-p-rg-external"
}

data "azurerm_dns_zone" "wallet_io_pagopa_it" {
  name                = local.wallet_dns_zone.name
  resource_group_name = local.wallet_dns_zone.resource_group_name
}

data "azurerm_api_management" "apim" {
  name                = "${local.project}-apim-01"
  resource_group_name = "${local.project}-common-rg-01"
}

data "azurerm_api_management" "platform_api_gateway" {
  name                = "${local.project}-platform-api-gateway-apim-01"
  resource_group_name = "${local.project}-common-rg-01"
}
