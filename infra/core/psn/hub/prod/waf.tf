resource "azurerm_web_application_firewall_policy" "apim" {
  provider = azurerm.hub

  name                = "${local.environment.prefix}-${local.environment.environment}-itn-appgw-apim-waf-${local.environment.instance_number}"
  resource_group_name = azurerm_resource_group.network.name
  location            = local.environment.location

  managed_rules {
    managed_rule_set {
      type    = "OWASP"
      version = "3.2"
    }
    managed_rule_set {
      type    = "Microsoft_BotManagerRuleSet"
      version = "1.1"
    }
  }

  custom_rules {
    name      = "BlockPhpSessionUploadProgress"
    priority  = 90
    rule_type = "MatchRule"
    action    = "Log"
    enabled   = true

    match_conditions {
      match_values       = ["multipart/form-data"]
      operator           = "Contains"
      negation_condition = false
      transforms         = ["Lowercase"]

      match_variables {
        variable_name = "RequestHeaders"
        selector      = "Content-Type"
      }
    }

    match_conditions {
      match_values       = ["php_session_upload_progress"]
      operator           = "Contains"
      negation_condition = false
      transforms         = ["Lowercase"]

      match_variables {
        variable_name = "PostArgs"
      }
    }
  }

  custom_rules {
    name      = "Java4ShellB64BodyField"
    priority  = 91
    rule_type = "MatchRule"
    action    = "Log"
    enabled   = true

    match_conditions {
      match_values       = ["\\A(?:[A-Za-z0-9+/]{64})+(?:[A-Za-z0-9+/]{0,2}=|[A-Za-z0-9+/]?==)\\z"]
      operator           = "Regex"
      negation_condition = false
      transforms         = ["Trim"]

      match_variables {
        variable_name = "PostArgs"
      }
    }
  }

  custom_rules {
    name      = "Java4ShellB64Query"
    priority  = 92
    rule_type = "MatchRule"
    action    = "Log"
    enabled   = true

    match_conditions {
      match_values       = ["(?:\\A|&)[^&=]*=(?:[A-Za-z0-9+/]{64})+(?:[A-Za-z0-9+/]{0,2}=|[A-Za-z0-9+/]?==)(?:&|\\z)"]
      operator           = "Regex"
      negation_condition = false
      transforms         = ["Trim", "UrlDecode"]

      match_variables {
        variable_name = "QueryString"
      }
    }
  }

  custom_rules {
    name      = "Java4ShellB64Header"
    priority  = 93
    rule_type = "MatchRule"
    action    = "Log"
    enabled   = true

    match_conditions {
      match_values = [
        "\\A(?:(?i:Bearer|Basic)\\s+)?(?:(?:[A-Za-z0-9+\\/]{64})+(?:[A-Za-z0-9+\\/]{0,2}=|[A-Za-z0-9+\\/]?==)|(?:[A-Za-z0-9_-]+=*\\.)?(?:[A-Za-z0-9_-]+=*\\.)?(?:[A-Za-z0-9_-]{64})+(?:[A-Za-z0-9_-]{0,2}=|[A-Za-z0-9_-]?==)(?:\\.[A-Za-z0-9_-]+=*){0,2})\\z",
        "(?:\\A|[^A-Za-z0-9+/])(?:[A-Za-z0-9+/]{64})+(?:[A-Za-z0-9+/]{0,2}=|[A-Za-z0-9+/]?==)(?:\\z|[^A-Za-z0-9+/=])",
      ]
      operator           = "Regex"
      negation_condition = false
      transforms         = []

      match_variables {
        variable_name = "RequestHeaders"
      }
    }
  }

  policy_settings {
    request_body_check      = true
    file_upload_enforcement = true
    mode                    = "Detection"
  }

  tags = local.tags
}
