locals {
  uat_environment = merge(var.environment, { environment = "u" })
  uat_pep_name    = provider::dx::resource_name(merge(local.uat_environment, { resource_type = "cosmos_private_endpoint" }))
}

resource "azurerm_cosmosdb_account" "uat" {
  name = provider::dx::resource_name(merge(local.uat_environment, { resource_type = "cosmos_db_nosql" }))

  resource_group_name = var.resource_group_name
  location            = var.environment.location
  offer_type          = "Standard"

  key_vault_key_id             = "https://pagopa-managedhsm.managedhsm.azure.net/keys/mdb001prod"
  default_identity_type        = local.identity_type
  local_authentication_enabled = false
  automatic_failover_enabled   = true

  identity {
    type         = "UserAssigned"
    identity_ids = [var.user_assigned_managed_identity_id]
  }

  consistency_policy {
    consistency_level = "Session"
  }

  geo_location {
    location          = var.environment.location
    failover_priority = 0
    zone_redundant    = true
  }

  public_network_access_enabled     = false
  is_virtual_network_filter_enabled = false

  backup {
    type = "Continuous"
  }

  tags = var.tags
}

resource "azurerm_cosmosdb_sql_database" "uat" {
  name                = "db"
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.uat.name
}

resource "azurerm_cosmosdb_sql_container" "uat" {
  for_each = { for c in local.wallet_cosmosdb_uat_containers : c.name => c }

  name                = each.value.name
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.uat.name
  database_name       = azurerm_cosmosdb_sql_database.uat.name
  partition_key_paths = [each.value.partition_key_path]
  default_ttl         = each.value.default_ttl

  autoscale_settings {
    max_throughput = 1000
  }
}

resource "azurerm_private_endpoint" "uat" {
  name                = local.uat_pep_name
  location            = var.environment.location
  resource_group_name = var.resource_group_name
  subnet_id           = var.private_endpoint_subnet_id

  private_service_connection {
    name                           = local.uat_pep_name
    private_connection_resource_id = azurerm_cosmosdb_account.uat.id
    is_manual_connection           = false
    subresource_names              = ["Sql"]
  }

  private_dns_zone_group {
    name                 = "private-dns-zone-group"
    private_dns_zone_ids = [var.private_link_documents_id]
  }

  tags = var.tags
}
