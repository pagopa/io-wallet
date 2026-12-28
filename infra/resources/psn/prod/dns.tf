resource "azurerm_private_dns_a_record" "api_internal_wallet_io_pagopa_it" {
  provider = azurerm.hub

  name                = "api"
  private_dns_zone_id = data.azurerm_private_dns_zone.internal_wallet_io_pagopa_it.id
  records             = [data.azurerm_application_gateway.hub.frontend_ip_configuration[1].private_ip_address]
  ttl                 = 3600
}

resource "azurerm_private_dns_a_record" "apim_internal_wallet_io_pagopa_it" {
  provider = azurerm.hub

  name                = local.apim_record_name
  private_dns_zone_id = data.azurerm_private_dns_zone.internal_wallet_io_pagopa_it.id
  records             = [azurerm_api_management.apim.private_ip_addresses[0]]
  ttl                 = 3600
}
