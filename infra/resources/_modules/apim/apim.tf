resource "azurerm_api_management_tag" "wallet" {
  api_management_id = var.apim.id
  name              = "itwallet"
}

// IO WEB API
resource "azurerm_api_management_api" "wallet_web" {
  name                  = format("%s-ioweb-wallet", var.project_legacy)
  api_management_name   = var.apim.name
  resource_group_name   = var.apim.resource_group_name
  api_type              = "http"
  subscription_required = false

  service_url = "https://api.internal.wallet.io.pagopa.it/api/wallet/ioweb/v1"

  description  = "APIs consumed by IO WEB application"
  display_name = "IO Web - Wallet"
  path         = "ioweb/wallet/api/${var.revision}"
  protocols    = ["https"]
  revision     = "2"

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/api/ioweb/swagger.yaml")
  }
}

resource "azurerm_api_management_api_policy" "wallet_web" {
  api_name            = azurerm_api_management_api.wallet_web.name
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
  xml_content         = file("${path.module}/api/ioweb/base_policy.xml")
}

resource "azurerm_api_management_product_api" "wallet_web" {
  for_each = toset([var.product_id])

  product_id          = each.value
  api_name            = azurerm_api_management_api.wallet_web.name
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
}

resource "azurerm_api_management_api_tag" "wallet_web" {
  api_id = azurerm_api_management_api.wallet_web.id
  name   = azurerm_api_management_tag.wallet.name
}

resource "azurerm_api_management_api_operation_policy" "get_current_wallet_instance_status_policy" {
  api_name            = azurerm_api_management_api.wallet_web.name
  operation_id        = "getCurrentWalletInstanceStatus"
  resource_group_name = var.apim.resource_group_name
  api_management_name = var.apim.name

  xml_content = file("${path.module}/api/ioweb/get_current_wallet_instance_status_policy.xml")
}

resource "azurerm_api_management_api_operation_policy" "set_wallet_instance_status_policy" {
  api_name            = azurerm_api_management_api.wallet_web.name
  operation_id        = "setWalletInstanceStatus"
  resource_group_name = var.apim.resource_group_name
  api_management_name = var.apim.name

  xml_content = file("${path.module}/api/ioweb/set_wallet_instance_status_policy.xml")
}

resource "azurerm_api_management_api_operation_policy" "is_fiscal_code_whitelisted_policy" {
  api_name            = azurerm_api_management_api.wallet_web.name
  operation_id        = "isFiscalCodeWhitelisted"
  resource_group_name = var.apim.resource_group_name
  api_management_name = var.apim.name

  xml_content = file("${path.module}/api/ioweb/is_fiscal_code_whitelisted.xml")
}

// SUPPORT API
resource "azurerm_api_management_api" "wallet_support" {
  name                  = format("%s-wallet-support-api", var.project_legacy)
  api_management_name   = var.apim.name
  resource_group_name   = var.apim.resource_group_name
  api_type              = "http"
  subscription_required = true

  service_url = "https://api.internal.wallet.io.pagopa.it/api/wallet/support/v1"

  description  = "API for Wallet Support Assistance"
  display_name = "IO Wallet - Support API"
  path         = "api/v1/wallet/support"
  protocols    = ["https"]
  revision     = "2"

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/api/support/swagger.yaml")
  }
}

resource "azurerm_api_management_product_api" "wallet_support" {
  for_each = toset([azurerm_api_management_product.wallet_support.product_id])

  product_id          = each.value
  api_name            = azurerm_api_management_api.wallet_support.name
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
}

resource "azurerm_api_management_api_tag" "wallet_support" {
  api_id = azurerm_api_management_api.wallet_support.id
  name   = azurerm_api_management_tag.wallet.name
}

// PDND API
resource "azurerm_api_management_api_version_set" "wallet_pdnd" {
  name                = "wallet-user-pdnd-apis"
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
  display_name        = "IO Wallet - PDND"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "wallet_pdnd_uat" {
  name                = "wallet-user-pdnd-uat-apis"
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
  display_name        = "IO Wallet - PDND UAT"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api" "wallet_pdnd_v1" {
  name                  = "io-p-wallet-pdnd-api-v1"
  api_management_name   = var.apim.name
  resource_group_name   = var.apim.resource_group_name
  subscription_required = false

  service_url    = "https://api.internal.wallet.io.pagopa.it/api/wallet/pdnd/v1"
  version_set_id = azurerm_api_management_api_version_set.wallet_pdnd.id
  version        = "v1"
  description    = "API access limited by PDND token authentication"
  display_name   = "IO Wallet - PDND"
  path           = "api/wallet/pdnd"
  protocols      = ["https"]
  revision       = 1

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/api/pdnd/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "wallet_pdnd_uat_v1" {
  name                  = "io-p-wallet-pdnd-uat-api-v1"
  api_management_name   = var.apim.name
  resource_group_name   = var.apim.resource_group_name
  subscription_required = false

  service_url    = "https://api.internal.wallet.io.pagopa.it/api/wallet/pdnd/uat/v1"
  version_set_id = azurerm_api_management_api_version_set.wallet_pdnd_uat.id
  version        = "v1"
  description    = "API access limited by PDND token authentication"
  display_name   = "IO Wallet - PDND UAT"
  path           = "api/wallet/pdnd/uat"
  protocols      = ["https"]
  revision       = 1

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/api/pdnd-uat/swagger.yaml")
  }
}

resource "azurerm_api_management_product_api" "wallet_pdnd_v1" {
  api_name            = azurerm_api_management_api.wallet_pdnd_v1.name
  product_id          = azurerm_api_management_product.wallet_pdnd.product_id
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "wallet_pdnd_uat_v1" {
  api_name            = azurerm_api_management_api.wallet_pdnd_uat_v1.name
  product_id          = azurerm_api_management_product.wallet_pdnd.product_id
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name
}

resource "azurerm_api_management_api_tag" "wallet_pdnd" {
  api_id = azurerm_api_management_api.wallet_pdnd_v1.id
  name   = azurerm_api_management_tag.wallet.name
}

resource "azurerm_api_management_api_tag" "wallet_pdnd_uat" {
  api_id = azurerm_api_management_api.wallet_pdnd_uat_v1.id
  name   = azurerm_api_management_tag.wallet.name
}

resource "azurerm_api_management_api_operation_policy" "pdnd_set_wallet_instances_status_policy" {
  api_name            = azurerm_api_management_api.wallet_pdnd_v1.name
  operation_id        = "setWalletInstancesStatus"
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name

  xml_content = file("${path.module}/api/pdnd/set_wallet_instance_status_policy.xml")
}

resource "azurerm_api_management_api_operation_policy" "pdnd_uat_set_wallet_instances_status_policy" {
  api_name            = azurerm_api_management_api.wallet_pdnd_uat_v1.name
  operation_id        = "setWalletInstancesStatus"
  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name

  xml_content = file("${path.module}/api/pdnd-uat/set_wallet_instance_status_policy.xml")
}