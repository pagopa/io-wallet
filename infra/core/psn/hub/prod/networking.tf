moved {
  from = azurerm_private_dns_zone_virtual_network_link.hub["azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.hub["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.hub["management.azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.hub["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/management.azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.hub["scm.azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.hub["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/scm.azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.hub["internal.wallet.io.pagopa.it"]
  to   = azurerm_private_dns_zone_virtual_network_link.hub["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/internal.wallet.io.pagopa.it"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.vaultcore.azure.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.vaultcore.azure.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.managedhsm.azure.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.managedhsm.azure.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.documents.azure.com"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.documents.azure.com"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.azurewebsites.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.azurewebsites.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.blob.core.windows.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.blob.core.windows.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.queue.core.windows.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.queue.core.windows.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.table.core.windows.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.table.core.windows.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.italynorth.azurecontainerapps.io"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.italynorth.azurecontainerapps.io"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.azurecr.io"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.azurecr.io"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.monitor.azure.com"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.monitor.azure.com"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.oms.opinsights.azure.com"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.oms.opinsights.azure.com"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.ods.opinsights.azure.com"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.ods.opinsights.azure.com"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["privatelink.agentsvc.azure-automation.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/privatelink.agentsvc.azure-automation.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["management.azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/management.azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["scm.azure-api.net"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/scm.azure-api.net"]
}

moved {
  from = azurerm_private_dns_zone_virtual_network_link.spoke["internal.wallet.io.pagopa.it"]
  to   = azurerm_private_dns_zone_virtual_network_link.spoke["/subscriptions/f3c27dbc-5c86-4c14-b43f-9faed77e5e19/resourceGroups/pagopa-rg-hub-network-italynorth/providers/Microsoft.Network/privateDnsZones/internal.wallet.io.pagopa.it"]
}

resource "azurerm_virtual_network_peering" "hub_to_spoke" {
  provider = azurerm.hub

  name                      = "peer-to-pagopa-Prod-ITWallet-spoke-italynorth"
  resource_group_name       = data.azurerm_virtual_network.hub.resource_group_name
  virtual_network_name      = data.azurerm_virtual_network.hub.name
  remote_virtual_network_id = local.spoke_vnet_id

  allow_virtual_network_access = true
  allow_forwarded_traffic      = true
  allow_gateway_transit        = true
}

resource "azurerm_private_dns_zone_virtual_network_link" "hub" {
  provider = azurerm.hub

  for_each = { for zone in local.private_dns_zones_hub_links : zone.name => zone.id }

  name                = data.azurerm_virtual_network.hub.name
  private_dns_zone_id = each.value
  virtual_network_id  = data.azurerm_virtual_network.hub.id

  tags = local.tags
}

resource "azurerm_private_dns_zone_virtual_network_link" "spoke" {
  provider = azurerm.hub

  for_each = { for zone in local.private_dns_zones_spoke_links : zone.name => zone.id }

  name                = local.spoke_vnet_name
  private_dns_zone_id = each.value
  virtual_network_id  = local.spoke_vnet_id

  tags = local.tags
}

resource "azurerm_subnet" "private_links" {
  name                 = "AzurePl"
  resource_group_name  = data.azurerm_virtual_network.hub.resource_group_name
  virtual_network_name = data.azurerm_virtual_network.hub.name

  address_prefixes = ["10.251.1.64/27"]

  private_link_service_network_policies_enabled = false
}
