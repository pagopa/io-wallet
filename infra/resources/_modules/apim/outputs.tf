output "apim_v2_web_wallet_api" {
  value = {
    id   = azurerm_api_management_api.wallet_web.id
    name = azurerm_api_management_api.wallet_web.name
  }
}
