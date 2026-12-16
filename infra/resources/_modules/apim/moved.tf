moved {
  from = module.apim_v2_web_wallet_api.azurerm_api_management_api.this
  to   = azurerm_api_management_api.wallet_web
}

moved {
  from = module.apim_v2_web_wallet_api.azurerm_api_management_api_policy.this[0]
  to   = azurerm_api_management_api_policy.wallet_web
}

moved {
  from = module.apim_v2_web_wallet_api.azurerm_api_management_product_api.this
  to   = azurerm_api_management_product_api.wallet_web
}

moved {
  from = module.apim_v2_wallet_support_api.azurerm_api_management_api.this
  to   = azurerm_api_management_api.wallet_support
}

moved {
  from = module.apim_v2_wallet_support_api.azurerm_api_management_product_api.this
  to   = azurerm_api_management_product_api.wallet_support
}

moved {
  from = module.apim_v2_wallet_support_product.azurerm_api_management_product.this
  to   = azurerm_api_management_product.wallet_support
}

moved {
  from = module.apim_v2_wallet_pdnd_product.azurerm_api_management_product.this
  to   = azurerm_api_management_product.wallet_pdnd
}
