resource "azurerm_api_management_named_value" "func_support_key" {
  name                = "support-func-default-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "SupportDefaultFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.support_fn_default_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_uat_key" {
  name                = "user-uat-func-default-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "UserUatDefaultFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_uat_fn_default_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_ioapp_key" {
  name                = "user-func-ioapp-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "UserIOAppFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_ioapp_fn_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_ioweb_key" {
  name                = "user-func-ioweb-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "UserIOWebFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_ioweb_fn_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_pdnd_key" {
  name                = "user-func-pdnd-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "UserPdndFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_pdnd_fn_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_02_ioapp_key" {
  name                = "user02-func-ioapp-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "User02IOAppFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_02_ioapp_fn_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_02_ioweb_key" {
  name                = "user02-func-ioweb-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "User02IOWebFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_02_ioweb_fn_key.versionless_id
  }
}

resource "azurerm_api_management_named_value" "func_user_02_pdnd_key" {
  name                = "user02-func-pdnd-key"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "User02PdndFunctionKey"
  secret              = true
  value_from_key_vault {
    secret_id = azurerm_key_vault_secret.user_02_pdnd_fn_key.versionless_id
  }
}

resource "azurerm_api_management_backend" "func_support" {
  name                = "function-support-01"
  description         = "Function App Support Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${module.function_apps.function_app_support.default_hostname}${local.backend_paths.support_v1}"

  credentials {
    header = {
      "x-functions-key" = "{{${azurerm_api_management_named_value.func_support_key.name}}}"
    }
  }
}

resource "azurerm_api_management_backend" "func_user" {
  name                = "function-user-01"
  description         = "Function App User Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${module.function_apps.function_app_user.default_hostname}${local.backend_paths.user_v1}"
}

resource "azurerm_api_management_backend" "func_user_ioapp" {
  for_each = local.user_function_apps

  name                = "function-user-ioapp-${each.key}"
  description         = "Function App User ${each.key} IOApp Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${each.value.default_hostname}${local.backend_paths.user_v1}"

  credentials {
    header = {
      "x-functions-key" = each.key == "01" ? "{{${azurerm_api_management_named_value.func_user_ioapp_key.name}}}" : "{{${azurerm_api_management_named_value.func_user_02_ioapp_key.name}}}"
    }
  }
}

resource "azurerm_api_management_backend" "func_user_ioweb" {
  for_each = local.user_function_apps

  name                = "function-user-ioweb-${each.key}"
  description         = "Function App User ${each.key} IOWeb Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${each.value.default_hostname}${local.backend_paths.user_v1}"

  credentials {
    header = {
      "x-functions-key" = each.key == "01" ? "{{${azurerm_api_management_named_value.func_user_ioweb_key.name}}}" : "{{${azurerm_api_management_named_value.func_user_02_ioweb_key.name}}}"
    }
  }
}

resource "azurerm_api_management_backend" "func_user_pdnd" {
  for_each = local.user_function_apps

  name                = "function-user-pdnd-${each.key}"
  description         = "Function App User ${each.key} PDND Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${each.value.default_hostname}${local.backend_paths.user_v1}"

  credentials {
    header = {
      "x-functions-key" = each.key == "01" ? "{{${azurerm_api_management_named_value.func_user_pdnd_key.name}}}" : "{{${azurerm_api_management_named_value.func_user_02_pdnd_key.name}}}"
    }
  }
}

resource "azapi_resource" "func_user_pool" {
  type      = "Microsoft.ApiManagement/service/backends@2024-05-01"
  name      = "function-user-pool"
  parent_id = azurerm_api_management.apim.id

  body = {
    properties = {
      description = "Function App User backend pool"
      type        = "Pool"
      pool = {
        services = [
          {
            id = azurerm_api_management_backend.func_user.id
          }
        ]
      }
    }
  }
}

resource "azapi_resource" "func_user_ioapp_pool" {
  type      = "Microsoft.ApiManagement/service/backends@2024-05-01"
  name      = "function-user-ioapp-pool"
  parent_id = azurerm_api_management.apim.id

  body = {
    properties = {
      description = "Round-robin pool of Function App User IOApp backends"
      type        = "Pool"
      pool = {
        services = [
          for backend in values(azurerm_api_management_backend.func_user_ioapp) : {
            id = backend.id
          }
        ]
      }
    }
  }
}

resource "azapi_resource" "func_user_ioweb_pool" {
  type      = "Microsoft.ApiManagement/service/backends@2024-05-01"
  name      = "function-user-ioweb-pool"
  parent_id = azurerm_api_management.apim.id

  body = {
    properties = {
      description = "Round-robin pool of Function App User IOWeb backends"
      type        = "Pool"
      pool = {
        services = [
          for backend in values(azurerm_api_management_backend.func_user_ioweb) : {
            id = backend.id
          }
        ]
      }
    }
  }
}

resource "azapi_resource" "func_user_pdnd_pool" {
  type      = "Microsoft.ApiManagement/service/backends@2024-05-01"
  name      = "function-user-pdnd-pool"
  parent_id = azurerm_api_management.apim.id

  body = {
    properties = {
      description = "Round-robin pool of Function App User PDND backends"
      type        = "Pool"
      pool = {
        services = [
          for backend in values(azurerm_api_management_backend.func_user_pdnd) : {
            id = backend.id
          }
        ]
      }
    }
  }
}

resource "azurerm_api_management_backend" "func_user_uat" {
  name                = "function-user-uat-01"
  description         = "Function App User (UAT) Backend"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  protocol            = "http"
  url                 = "https://${module.function_apps.function_app_user_uat.default_hostname}${local.backend_paths.user_uat}"

  credentials {
    header = {
      "x-functions-key" = "{{${azurerm_api_management_named_value.func_user_uat_key.name}}}"
    }
  }
}

resource "azurerm_api_management_product" "public" {
  product_id   = "public-wallet"
  display_name = "Public Wallet"
  description  = "Product for IT-Wallet APIs without subscription"

  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name

  published             = true
  subscription_required = false
  approval_required     = false
}

resource "azurerm_api_management_api_version_set" "user_ioapp" {
  name                = "wallet-user-ioapp-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet User - IO App"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "user_ioweb" {
  name                = "wallet-user-ioweb-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet User - IO Web"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "user_pdnd" {
  name                = "wallet-user-pdnd-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet User - PDND"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "user_pdnd_uat" {
  name                = "wallet-user-pdnd-uat-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet User UAT - PDND"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "user_uat_ioapp" {
  name                = "wallet-user-uat-ioapp-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet User UAT - IO App"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api_version_set" "support" {
  name                = "wallet-support-apis"
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  display_name        = "Wallet Customer Support"
  versioning_scheme   = "Segment"
}

resource "azurerm_api_management_api" "user_ioapp_v1" {
  name                  = "user-ioapp-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.user_ioapp.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by IO App"
  display_name = "IT-Wallet User - IO App v1"
  path         = "api/wallet"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/user/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "user_ioweb_v1" {
  name                  = "user-ioweb-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.user_ioweb.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by IO Web"
  display_name = "IT-Wallet User - IO Web v1"
  path         = "api/wallet/ioweb"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/ioweb/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "user_pdnd_v1" {
  name                  = "user-pdnd-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.user_pdnd.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by PDND"
  display_name = "IT-Wallet User - PDND v1"
  path         = "api/wallet/pdnd"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/pdnd/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "user_pdnd_uat_v1" {
  name                  = "user-pdnd-uat-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.user_pdnd_uat.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by PDND in UAT"
  display_name = "IT-Wallet User - PDND UAT v1"
  path         = "api/wallet/pdnd/uat"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/pdnd-uat/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "user_uat_ioapp_v1" {
  name                  = "user-uat-ioapp-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.user_uat_ioapp.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by IO App"
  display_name = "IT-Wallet User UAT - IO App v1"
  path         = "api/wallet/uat"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/user-uat/swagger.yaml")
  }
}

resource "azurerm_api_management_api" "support_v1" {
  name                  = "support-api-v1"
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = azurerm_api_management.apim.resource_group_name
  subscription_required = false

  version_set_id = azurerm_api_management_api_version_set.support.id
  version        = "v1"
  revision       = 1

  description  = "REST APIs consumed by Customer Service Support"
  display_name = "IT-Wallet Customer Support"
  path         = "api/wallet/support"
  protocols    = ["https"]

  import {
    content_format = "openapi"
    content_value  = file("${path.module}/apim/api/support/swagger.yaml")
  }
}

resource "azurerm_api_management_product_api" "user_ioapp" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "user_ioweb" {
  api_name            = azurerm_api_management_api.user_ioweb_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "user_pdnd" {
  api_name            = azurerm_api_management_api.user_pdnd_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "user_pdnd_uat" {
  api_name            = azurerm_api_management_api.user_pdnd_uat_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "user_uat_ioapp" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_product_api" "support" {
  api_name            = azurerm_api_management_api.support_v1.name
  product_id          = azurerm_api_management_product.public.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
}

resource "azurerm_api_management_tag" "support" {
  api_management_id = azurerm_api_management.apim.id
  name              = "customer-support"
}

resource "azurerm_api_management_tag" "user" {
  api_management_id = azurerm_api_management.apim.id
  name              = "user"
}

resource "azurerm_api_management_tag" "uat" {
  api_management_id = azurerm_api_management.apim.id
  name              = "uat"
}

resource "azurerm_api_management_tag" "user_ioapp" {
  api_management_id = azurerm_api_management.apim.id
  name              = "user-ioapp"
}

resource "azurerm_api_management_tag" "user_ioweb" {
  api_management_id = azurerm_api_management.apim.id
  name              = "user-ioweb"
}

resource "azurerm_api_management_api_tag" "support_v1_support" {
  api_id = azurerm_api_management_api.support_v1.id
  name   = azurerm_api_management_tag.support.name
}

resource "azurerm_api_management_api_tag" "user_ioapp_v1_user" {
  api_id = azurerm_api_management_api.user_ioapp_v1.id
  name   = azurerm_api_management_tag.user.name
}

resource "azurerm_api_management_api_tag" "user_uat_ioapp_v1_user" {
  api_id = azurerm_api_management_api.user_uat_ioapp_v1.id
  name   = azurerm_api_management_tag.user.name
}

resource "azurerm_api_management_api_tag" "user_ioweb_v1_user" {
  api_id = azurerm_api_management_api.user_ioweb_v1.id
  name   = azurerm_api_management_tag.user.name
}

resource "azurerm_api_management_api_tag" "user_pdnd_v1_user" {
  api_id = azurerm_api_management_api.user_pdnd_v1.id
  name   = azurerm_api_management_tag.user.name
}

resource "azurerm_api_management_api_tag" "user_pdnd_uat_v1_user" {
  api_id = azurerm_api_management_api.user_pdnd_uat_v1.id
  name   = azurerm_api_management_tag.user.name
}

resource "azurerm_api_management_api_tag" "user_uat_ioapp_v1_uat" {
  api_id = azurerm_api_management_api.user_uat_ioapp_v1.id
  name   = azurerm_api_management_tag.uat.name
}

resource "azurerm_api_management_api_tag" "user_pdnd_uat_v1_uat" {
  api_id = azurerm_api_management_api.user_pdnd_uat_v1.id
  name   = azurerm_api_management_tag.uat.name
}

resource "azurerm_api_management_api_tag" "user_ioapp_v1_ioapp" {
  api_id = azurerm_api_management_api.user_ioapp_v1.id
  name   = azurerm_api_management_tag.user_ioapp.name
}

resource "azurerm_api_management_api_tag" "user_uat_ioapp_v1_ioapp" {
  api_id = azurerm_api_management_api.user_uat_ioapp_v1.id
  name   = azurerm_api_management_tag.user_ioapp.name
}

resource "azurerm_api_management_api_policy" "user_ioapp_v1" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <set-header name="x-functions-key" exists-action="override">
        <value>{{${azurerm_api_management_named_value.func_user_ioapp_key.display_name}}}</value>
      </set-header>
      <choose>
        <when condition="@(!context.Variables.ContainsKey(&quot;skipFiscalCodeFragment&quot;))">
          <include-fragment fragment-id="${azurerm_api_management_policy_fragment.extract_user_fiscal_code.name}" />
        </when>
      </choose>
      <set-backend-service backend-id="${azapi_resource.func_user_pool.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_api_policy" "user_ioweb_v1" {
  api_name            = azurerm_api_management_api.user_ioweb_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <set-header name="x-functions-key" exists-action="override">
        <value>{{${azurerm_api_management_named_value.func_user_ioweb_key.display_name}}}</value>
      </set-header>
      <set-backend-service backend-id="${azurerm_api_management_backend.func_user.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_api_policy" "user_pdnd_v1" {
  api_name            = azurerm_api_management_api.user_pdnd_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <set-header name="x-functions-key" exists-action="override">
        <value>{{${azurerm_api_management_named_value.func_user_pdnd_key.display_name}}}</value>
      </set-header>
      <set-backend-service backend-id="${azurerm_api_management_backend.func_user.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_api_policy" "user_pdnd_uat_v1" {
  api_name            = azurerm_api_management_api.user_pdnd_uat_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <set-backend-service backend-id="${azurerm_api_management_backend.func_user_uat.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_api_policy" "user_uat_ioapp_v1" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <choose>
        <when condition="@(!context.Variables.ContainsKey(&quot;skipFiscalCodeFragment&quot;))">
          <include-fragment fragment-id="${azurerm_api_management_policy_fragment.extract_user_fiscal_code.name}" />
        </when>
      </choose>
      <set-backend-service backend-id="${azurerm_api_management_backend.func_user_uat.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_api_policy" "support" {
  api_name            = azurerm_api_management_api.support_v1.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = azurerm_api_management.apim.resource_group_name
  xml_content         = <<XML
<policies>
  <inbound>
      <base />
      <set-backend-service backend-id="${azurerm_api_management_backend.func_support.name}" />
  </inbound>
</policies>
XML
}

resource "azurerm_api_management_policy_fragment" "extract_user_fiscal_code" {
  name              = "extract-user-fiscal-code"
  description       = "Extract user fiscal code from x-user header"
  api_management_id = azurerm_api_management.apim.id
  format            = "rawxml"
  value             = file("${path.module}/apim/fragments/extract-user-fiscal-code.xml")
}

resource "azurerm_api_management_api_operation_policy" "is_fiscal_code_whitelisted_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "isFiscalCodeWhitelisted"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/is_fiscal_code_whitelisted_operation.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_attestation_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "createWalletAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_instance_attestation_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "createWalletInstanceAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/normalize_attestation_assertion.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_key_attestation_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "createKeyAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/normalize_attestation_assertion.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_instance_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "createWalletInstance"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "set_wallet_instance_status_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "setWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_wallet_instance_status_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "getWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/set_fiscal_code_header.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_current_wallet_instance_status_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "getCurrentWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/set_fiscal_code_header.xml")
}

resource "azurerm_api_management_api_operation_policy" "is_fiscal_code_whitelisted_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "isFiscalCodeWhitelisted"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/is_fiscal_code_whitelisted_operation.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_attestation_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "createWalletAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_instance_attestation_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "createWalletInstanceAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/normalize_attestation_assertion.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_key_attestation_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "createKeyAttestation"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/normalize_attestation_assertion.xml")
}

resource "azurerm_api_management_api_operation_policy" "create_wallet_instance_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "createWalletInstance"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "set_wallet_instance_status_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "setWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/inject_fiscal_code_into_body.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_wallet_instance_status_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "getWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/set_fiscal_code_header.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_current_wallet_instance_status_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "getCurrentWalletInstanceStatus"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/set_fiscal_code_header.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_nonce_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "getNonce"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/skip_extract_fiscal_code_fragment_operation.xml")
}

resource "azurerm_api_management_api_operation_policy" "get_nonce_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "getNonce"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/skip_extract_fiscal_code_fragment_operation.xml")
}

resource "azurerm_api_management_api_operation_policy" "health_check_policy" {
  api_name            = azurerm_api_management_api.user_ioapp_v1.name
  operation_id        = "healthCheck"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/skip_extract_fiscal_code_fragment_operation.xml")
}

resource "azurerm_api_management_api_operation_policy" "health_check_uat_policy" {
  api_name            = azurerm_api_management_api.user_uat_ioapp_v1.name
  operation_id        = "healthCheck"
  resource_group_name = azurerm_api_management.apim.resource_group_name
  api_management_name = azurerm_api_management.apim.name

  xml_content = file("${path.module}/apim/policies/skip_extract_fiscal_code_fragment_operation.xml")
}
