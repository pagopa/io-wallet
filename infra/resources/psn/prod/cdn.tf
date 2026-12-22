locals {
  cdn_uat_environment = merge(local.environment, {
    environment = "u"
  })
}

resource "azurerm_storage_account" "cdn" {
  name = provider::dx::resource_name(merge(
    local.environment,
    {
      name          = "cdn"
      resource_type = "storage_account"
    }
  ))
  resource_group_name = data.azurerm_resource_group.wallet.name
  location            = local.environment.location

  account_replication_type = "ZRS"
  account_tier             = "Standard"
  account_kind             = "StorageV2"

  https_traffic_only_enabled      = true
  allow_nested_items_to_be_public = true
  public_network_access_enabled   = true
  shared_access_key_enabled       = true
  default_to_oauth_authentication = true
  min_tls_version                 = "TLS1_2"

  blob_properties {
    versioning_enabled = true
  }

  tags = local.tags
}

resource "azurerm_storage_account" "cdn_uat" {
  name = provider::dx::resource_name(merge(
    local.cdn_uat_environment,
    {
      name          = "cdn"
      resource_type = "storage_account"
    }
  ))
  resource_group_name = data.azurerm_resource_group.wallet.name
  location            = local.cdn_uat_environment.location

  account_replication_type = "ZRS"
  account_tier             = "Standard"
  account_kind             = "StorageV2"

  https_traffic_only_enabled      = true
  allow_nested_items_to_be_public = true
  public_network_access_enabled   = true
  shared_access_key_enabled       = true
  default_to_oauth_authentication = true
  min_tls_version                 = "TLS1_2"

  blob_properties {
    versioning_enabled = true
  }

  tags = local.tags
}

resource "azurerm_security_center_storage_defender" "cdn" {
  storage_account_id                          = azurerm_storage_account.cdn.id
  override_subscription_settings_enabled      = true
  malware_scanning_on_upload_enabled          = true
  malware_scanning_on_upload_cap_gb_per_month = 10
  sensitive_data_discovery_enabled            = true
}

resource "azurerm_storage_account_static_website" "cdn" {
  storage_account_id = azurerm_storage_account.cdn.id
  index_document     = "index.html"
  error_404_document = "404.html"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "well_known" {
  name                  = "well-known"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet images through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "images" {
  name                  = "images"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "entity_configuration_v1" {
  name                  = "entity-configuration-v1"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "entity_configuration_v1_uat" {
  name                  = "entity-configuration-v1"
  storage_account_id    = azurerm_storage_account.cdn_uat.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "entity_configuration_v2" {
  name                  = "entity-configuration-v2"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "entity_configuration_v2_uat" {
  name                  = "entity-configuration-v2"
  storage_account_id    = azurerm_storage_account.cdn_uat.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "exchange" {
  name                  = "exchange"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "hub_spid_login" {
  name                  = "hub-spid-login"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "pdnd" {
  name                  = "pdnd"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "probes" {
  name                  = "probes"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "root" {
  name                  = "$root"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "status_lists" {
  name                  = "status-lists"
  storage_account_id    = azurerm_storage_account.cdn.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "status_lists_uat" {
  name                  = "status-lists"
  storage_account_id    = azurerm_storage_account.cdn_uat.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet images through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "images_uat" {
  name                  = "images"
  storage_account_id    = azurerm_storage_account.cdn_uat.id
  container_access_type = "container"
}

# This container is intentionally public because it serves public wallet content through the CDN.
#trivy:ignore:AZU-0007 trivy:ignore:AVD-AZU-0007
resource "azurerm_storage_container" "well_known_uat" {
  name                  = "well-known"
  storage_account_id    = azurerm_storage_account.cdn_uat.id
  container_access_type = "container"
}

resource "azurerm_storage_blob" "healthcheck" {
  name                   = "healthcheck.txt"
  storage_account_name   = azurerm_storage_account.cdn.name
  storage_container_name = azurerm_storage_container.probes.name
  type                   = "Block"
  source_content         = "OK"
  content_type           = "text/plain"
}

resource "azurerm_storage_blob" "index" {
  name                   = "index.html"
  storage_account_name   = azurerm_storage_account.cdn.name
  storage_container_name = azurerm_storage_container.root.name
  type                   = "Block"
  source_content         = ""
  content_type           = "text/html"
}

module "cdn" {
  source  = "pagopa-dx/azure-cdn/azurerm"
  version = "~> 0.6"

  environment = merge(
    local.environment,
    {
      app_name  = "cdn",
      env_short = local.environment.environment
    }
  )

  resource_group_name = data.azurerm_resource_group.wallet.name

  origins = {
    primary = {
      host_name = azurerm_storage_account.cdn.primary_blob_host
    }
  }

  origin_health_probe = {
    path = "/probes/healthcheck.txt"
  }

  custom_domains = [
    {
      host_name = "wallet.io.pagopa.it"
    }
  ]

  tags = local.tags
}

module "cdn_uat" {
  source  = "pagopa-dx/azure-cdn/azurerm"
  version = "~> 0.6"

  environment = merge(
    local.cdn_uat_environment,
    {
      app_name  = "cdn",
      env_short = local.cdn_uat_environment.environment
    }
  )

  resource_group_name = data.azurerm_resource_group.wallet.name

  origins = {
    primary = {
      host_name = azurerm_storage_account.cdn_uat.primary_blob_host
    }
  }

  custom_domains = [
    {
      host_name = "pre.wallet.io.pagopa.it"
    }
  ]

  tags = local.tags
}

resource "azurerm_cdn_frontdoor_rule" "well_known_rewrite" {
  name                      = "WellKnownRewrite"
  cdn_frontdoor_rule_set_id = module.cdn.rule_set_id
  order                     = 1
  behavior_on_match         = "Continue"

  conditions {
    url_path_condition {
      operator         = "BeginsWith"
      match_values     = [".well-known"]
      transforms       = []
      negate_condition = false
    }
  }

  actions {
    url_rewrite_action {
      source_pattern          = "/.well-known/"
      destination             = "/well-known/"
      preserve_unmatched_path = true
    }
  }
}

resource "azurerm_cdn_frontdoor_rule" "entity_configuration_v1_rewrite_uat" {
  name                      = "EntityConfigurationV1UatRewrite"
  cdn_frontdoor_rule_set_id = module.cdn_uat.rule_set_id
  order                     = 2
  behavior_on_match         = "Continue"

  conditions {
    url_path_condition {
      operator         = "BeginsWith"
      match_values     = ["v1/.well-known"]
      transforms       = []
      negate_condition = false
    }
  }

  actions {
    url_rewrite_action {
      source_pattern          = "/v1/.well-known/"
      destination             = "/entity-configuration-v1/"
      preserve_unmatched_path = true
    }
  }
}

resource "azurerm_cdn_frontdoor_rule" "entity_configuration_v2_rewrite_uat" {
  name                      = "EntityConfigurationV2UatRewrite"
  cdn_frontdoor_rule_set_id = module.cdn_uat.rule_set_id
  order                     = 3
  behavior_on_match         = "Continue"

  conditions {
    url_path_condition {
      operator         = "BeginsWith"
      match_values     = ["v2/.well-known"]
      transforms       = []
      negate_condition = false
    }
  }

  actions {
    url_rewrite_action {
      source_pattern          = "/v2/.well-known/"
      destination             = "/entity-configuration-v2/"
      preserve_unmatched_path = true
    }
  }
}


resource "azurerm_cdn_frontdoor_rule" "entity_configuration_v2_rewrite" {
  name                      = "EntityConfigurationV2Rewrite"
  cdn_frontdoor_rule_set_id = module.cdn.rule_set_id
  order                     = 2
  behavior_on_match         = "Continue"

  conditions {
    url_path_condition {
      operator         = "BeginsWith"
      match_values     = ["v2/.well-known"]
      transforms       = []
      negate_condition = false
    }
  }

  actions {
    url_rewrite_action {
      source_pattern          = "/v2/.well-known/"
      destination             = "/entity-configuration-v2/"
      preserve_unmatched_path = true
    }
  }
}

resource "azurerm_cdn_frontdoor_rule" "well_known_rewrite_uat" {
  name                      = "WellKnownRewrite"
  cdn_frontdoor_rule_set_id = module.cdn_uat.rule_set_id
  order                     = 1
  behavior_on_match         = "Continue"

  conditions {
    url_path_condition {
      operator         = "BeginsWith"
      match_values     = [".well-known"]
      transforms       = []
      negate_condition = false
    }
  }

  actions {
    url_rewrite_action {
      source_pattern          = "/.well-known/"
      destination             = "/well-known/"
      preserve_unmatched_path = true
    }
  }
}

resource "azurerm_monitor_metric_alert" "storage_account_low_availability" {
  name                = "[${azurerm_storage_account.cdn.name}] Low Availability"
  resource_group_name = data.azurerm_resource_group.wallet.name
  scopes              = [azurerm_storage_account.cdn.id]
  description         = "The average availability is less than 99.8%"
  severity            = 0
  window_size         = "PT5M"
  frequency           = "PT5M"
  auto_mitigate       = false

  # Metric info
  # https://learn.microsoft.com/en-us/azure/azure-monitor/essentials/metrics-supported#microsoftstoragestorageaccounts
  criteria {
    metric_namespace       = "Microsoft.Storage/storageAccounts"
    metric_name            = "Availability"
    aggregation            = "Average"
    operator               = "LessThan"
    threshold              = 99.8
    skip_metric_validation = false
  }

  action {
    action_group_id = module.monitoring.action_group_wallet.id
  }

  action {
    action_group_id = module.monitoring.action_group_wallet.id
  }

  tags = local.tags
}

resource "azurerm_monitor_scheduled_query_rules_alert_v2" "cdn_requests_error_alert" {
  name                    = "[${module.cdn.name}] Request Errors"
  location                = local.environment.location
  resource_group_name     = data.azurerm_resource_group.wallet.name
  severity                = 0
  description             = "Elevated rate of 4xx and 5xx errors from the CDN"
  auto_mitigation_enabled = true
  evaluation_frequency    = "PT5M"
  window_duration         = "PT5M"
  scopes                  = [data.azurerm_log_analytics_workspace.core.id]

  action {
    action_groups = [module.monitoring.action_group_wallet.id]
  }

  criteria {
    query = format(<<-EOT
      AzureDiagnostics
      | where ResourceId == toupper("%s")
      | where Category == "AzureCdnAccessLog"
      | where tobool(column_ifexists("isReceivedFromClient_b", false)) == true
      | where tostring(column_ifexists("requestUri_s", "")) in (
          "https://wallet.io.pagopa.it:443/.well-known/openid-federation",
          "https://wallet.io.pagopa.it:443/v2/.well-known/openid-federation"
        )
      | where toint(column_ifexists("httpStatus_d", 0)) >= 400
      | summarize AggregatedValue = count()
      EOT
    , module.cdn.id)
    time_aggregation_method = "Total"
    metric_measure_column   = "AggregatedValue"
    operator                = "GreaterThanOrEqual"
    threshold               = 1
    failing_periods {
      minimum_failing_periods_to_trigger_alert = 1
      number_of_evaluation_periods             = 1
    }
  }

  tags = local.tags
}

