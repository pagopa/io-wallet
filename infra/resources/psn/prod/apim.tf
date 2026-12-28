resource "dx_available_subnet_cidr" "apim_apps" {
  prefix_length      = 25
  virtual_network_id = data.azurerm_virtual_network.spoke.id
}

resource "azurerm_subnet" "apim" {
  name = provider::dx::resource_name(merge(local.apim_naming, { resource_type = "apim_subnet" }))

  resource_group_name  = data.azurerm_virtual_network.spoke.resource_group_name
  virtual_network_name = data.azurerm_virtual_network.spoke.name

  address_prefixes = [dx_available_subnet_cidr.apim_apps.cidr_block]

  service_endpoint {
    service = "Microsoft.Storage"
  }

  service_endpoint {
    service = "Microsoft.Sql"
  }

  service_endpoint {
    service = "Microsoft.KeyVault"
  }

  service_endpoint {
    service = "Microsoft.Web"
  }

  service_endpoint {
    service = "Microsoft.AzureActiveDirectory"
  }

  service_endpoint {
    service = "Microsoft.EventHub"
  }

  service_endpoint {
    service = "Microsoft.ServiceBus"
  }
}

resource "azurerm_subnet_route_table_association" "apim_apps" {
  route_table_id = data.azurerm_route_table.spoke.id
  subnet_id      = azurerm_subnet.apim.id
}

resource "azurerm_private_dns_a_record" "apim_azure_api_net" {
  provider = azurerm.hub

  name                = azurerm_api_management.apim.name
  private_dns_zone_id = data.azurerm_private_dns_zone.azure_api_net.id
  ttl                 = 3600
  records             = azurerm_api_management.apim.private_ip_addresses
  tags                = local.tags
}

resource "azurerm_private_dns_a_record" "apim_management_azure_api_net" {
  provider = azurerm.hub

  name                = azurerm_api_management.apim.name
  private_dns_zone_id = data.azurerm_private_dns_zone.management_azure_api_net.id
  ttl                 = 3600
  records             = azurerm_api_management.apim.private_ip_addresses
  tags                = local.tags
}

resource "azurerm_private_dns_a_record" "apim_scm_azure_api_net" {
  provider = azurerm.hub

  name                = azurerm_api_management.apim.name
  private_dns_zone_id = data.azurerm_private_dns_zone.scm_azure_api_net.id
  ttl                 = 3600
  records             = azurerm_api_management.apim.private_ip_addresses
  tags                = local.tags
}

resource "azurerm_api_management" "apim" {
  name                          = local.apim_name
  resource_group_name           = data.azurerm_resource_group.wallet.name
  location                      = data.azurerm_resource_group.wallet.location
  publisher_email               = data.azurerm_key_vault_secret.wallet_email.value
  publisher_name                = "Wallet Tech Team"
  sku_name                      = "Premium_2"
  zones                         = ["1", "2"]
  public_network_access_enabled = true
  min_api_version               = "2021-08-01"
  virtual_network_type          = "Internal"

  identity {
    type = "SystemAssigned"
  }

  virtual_network_configuration {
    subnet_id = azurerm_subnet.apim.id
  }

  hostname_configuration {
    proxy {
      host_name           = "${local.apim_name}.${data.azurerm_private_dns_zone.azure_api_net.name}"
      default_ssl_binding = false
    }

    proxy {
      host_name                = "${local.apim_record_name}.${data.azurerm_private_dns_zone.internal_wallet_io_pagopa_it.name}"
      default_ssl_binding      = true
      key_vault_certificate_id = trimsuffix(data.azurerm_key_vault_certificate.apim.secret_id, "/${data.azurerm_key_vault_certificate.apim.version}")
    }
  }

  tags = local.tags

  lifecycle {
    ignore_changes = [sku_name]
  }

  depends_on = [azurerm_subnet_network_security_group_association.apim]
}

resource "azurerm_network_security_group" "apim" {
  name                = provider::dx::resource_name(merge(local.apim_naming, { resource_type = "apim_network_security_group" }))
  resource_group_name = data.azurerm_virtual_network.spoke.resource_group_name
  location            = data.azurerm_virtual_network.spoke.location

  security_rule {
    name                       = "apim-management"
    priority                   = 200
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "3443"
    source_address_prefix      = "ApiManagement"
    destination_address_prefix = "VirtualNetwork"
    description                = "Management endpoint for Azure portal and PowerShell"
  }

  security_rule {
    name                       = "azure-load-balancer"
    priority                   = 201
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "6390"
    source_address_prefix      = "AzureLoadBalancer"
    destination_address_prefix = "VirtualNetwork"
    description                = "Azure Infrastructure Load Balancer"
  }

  security_rule {
    name                       = "storage"
    priority                   = 200
    direction                  = "Outbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443"
    source_address_prefix      = "VirtualNetwork"
    destination_address_prefix = "Storage"
    description                = "Dependency on Azure Storage for core service functionality"
  }

  security_rule {
    name                       = "sql"
    priority                   = 201
    direction                  = "Outbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "1433"
    source_address_prefix      = "VirtualNetwork"
    destination_address_prefix = "SQL"
    description                = "Access to Azure SQL endpoints for core service functionality"
  }

  security_rule {
    name                       = "azure-keyvault"
    priority                   = 202
    direction                  = "Outbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443"
    source_address_prefix      = "VirtualNetwork"
    destination_address_prefix = "AzureKeyVault"
    description                = "Access to Azure Key Vault for core service functionality"
  }

  security_rule {
    name                       = "azure-monitor"
    priority                   = 203
    direction                  = "Outbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_ranges    = ["1886", "443"]
    source_address_prefix      = "VirtualNetwork"
    destination_address_prefix = "AzureMonitor"
    description                = "Publish Diagnostics Logs and Metrics, Resource Health, and Application Insights"
  }

  tags = local.tags
}

resource "azurerm_subnet_network_security_group_association" "apim" {
  subnet_id                 = azurerm_subnet.apim.id
  network_security_group_id = azurerm_network_security_group.apim.id
}

resource "azurerm_api_management_logger" "apim" {
  name                = "${local.apim_name}-logger"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  resource_id         = data.azurerm_application_insights.core.id

  application_insights {
    connection_string = data.azurerm_application_insights.core.connection_string
  }
}

resource "azurerm_api_management_diagnostic" "apim" {
  identifier               = "applicationinsights"
  api_management_name      = azurerm_api_management.apim.name
  resource_group_name      = azurerm_api_management.apim.resource_group_name
  api_management_logger_id = azurerm_api_management_logger.apim.id

  always_log_errors         = true
  http_correlation_protocol = "W3C"
  verbosity                 = "information"
  sampling_percentage       = 100
}

resource "azurerm_monitor_autoscale_setting" "apim" {
  name                = provider::dx::resource_name(merge(local.apim_naming, { resource_type = "api_management_autoscale" }))
  resource_group_name = azurerm_api_management.apim.resource_group_name
  location            = azurerm_api_management.apim.location
  target_resource_id  = azurerm_api_management.apim.id

  profile {
    name = "default"

    capacity {
      default = 4
      minimum = 4
      maximum = 12
    }

    rule {
      metric_trigger {
        metric_name              = "Capacity"
        metric_resource_id       = azurerm_api_management.apim.id
        metric_namespace         = "microsoft.apimanagement/service"
        time_grain               = "PT1M"
        statistic                = "Average"
        time_window              = "PT3M"
        time_aggregation         = "Average"
        operator                 = "GreaterThan"
        threshold                = 40
        divide_by_instance_count = false
      }

      scale_action {
        direction = "Increase"
        type      = "ChangeCount"
        value     = "2"
        cooldown  = "PT5M"
      }
    }

    rule {
      metric_trigger {
        metric_name              = "Capacity"
        metric_resource_id       = azurerm_api_management.apim.id
        metric_namespace         = "microsoft.apimanagement/service"
        time_grain               = "PT1M"
        statistic                = "Average"
        time_window              = "PT5M"
        time_aggregation         = "Average"
        operator                 = "LessThan"
        threshold                = 30
        divide_by_instance_count = false
      }

      scale_action {
        direction = "Decrease"
        type      = "ChangeCount"
        value     = "2"
        cooldown  = "PT5M"
      }
    }
  }
}

module "apim_roles" {
  source  = "pagopa-dx/azure-role-assignments/azurerm"
  version = "~> 5.0"

  principal_id    = azurerm_api_management.apim.identity[0].principal_id
  subscription_id = data.azurerm_subscription.current.subscription_id

  key_vault = [{
    name                = module.key_vault_app["01"].key_vault_wallet.name
    resource_group_name = module.key_vault_app["01"].key_vault_wallet.resource_group_name
    description         = "Allow ${azurerm_api_management.apim.name} to read secrets on ${module.key_vault_app["01"].key_vault_wallet.name}"
    has_rbac_support    = true
    roles = {
      secrets = "reader"
    }
  }]
}
