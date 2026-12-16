
# temp

resource "azurerm_cosmosdb_sql_container" "leases" {
  account_name  = "io-p-itn-wallet-cosno-02"
  database_name = "db"
  name          = "leases-revoke-wallet-instance"
  partition_key_paths = [
    "/id",
  ]
  resource_group_name = "io-p-itn-wallet-rg-01"
  autoscale_settings {
    max_throughput = 1000
  }
}
