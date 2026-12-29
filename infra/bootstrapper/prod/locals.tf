locals {
  prefix          = "io"
  env_short       = "p"
  location        = "italynorth"
  domain          = "wallet"
  instance_number = "01"

  adgroups = {
    admins_name = "io-p-adgroup-wallet-admins"
    devs_name   = "io-p-adgroup-wallet-developers"
  }

  runner = {
    cae_name                = "${local.prefix}-${local.env_short}-itn-github-runner-cae-01"
    cae_resource_group_name = "${local.prefix}-${local.env_short}-itn-github-runner-rg-01"
    secret = {
      kv_name                = "${local.prefix}-${local.env_short}-kv-common"
      kv_resource_group_name = "${local.prefix}-${local.env_short}-rg-common"
    }
  }

  dns_zones = {
    resource_group_name = "${local.prefix}-${local.env_short}-rg-common"
  }

  tf_storage_account = {
    name                = "iopitntfst001"
    resource_group_name = "terraform-state-rg"
  }

  repository = {
    name = "io-wallet"
  }

  tags = {
    CreatedBy      = "Terraform"
    Environment    = "Prod"
    BusinessUnit   = "IT Wallet"
    ManagementTeam = "IO Wallet"
    Source         = "https://github.com/pagopa/io-wallet/blob/main/infra/bootstrapper/prod"
    CostCenter     = "TS000 - Tecnologia e Servizi"
  }
}
