resource "azurerm_api_management_product" "wallet_support" {
  product_id   = format("%s-wallet-support-api", var.project_legacy)
  display_name = "IO WALLET SUPPORT API"
  description  = "Product containing APIs for Wallet Support Assistance"

  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name

  published             = true
  subscription_required = true
  approval_required     = false
}

resource "azurerm_api_management_product" "wallet_pdnd" {
  product_id   = format("%s-wallet-pdnd-api", var.project_legacy)
  display_name = "IO WALLET PDND TOKEN-PROTECTED APIs"
  description  = "Product containing APIs that must be called using the PDND token for authentication"

  api_management_name = var.apim.name
  resource_group_name = var.apim.resource_group_name

  published             = true
  subscription_required = false
  approval_required     = false
}
