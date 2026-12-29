moved {
  from = github_actions_environment_secret.automation_prod_cd["ARM_CLIENT_ID"]
  to   = module.repo.github_actions_environment_secret.automation_cd["ARM_CLIENT_ID"]
}

moved {
  from = github_actions_environment_secret.automation_prod_cd["ARM_SUBSCRIPTION_ID"]
  to   = module.repo.github_actions_environment_secret.automation_cd["ARM_SUBSCRIPTION_ID"]
}

moved {
  from = azurerm_federated_identity_credential.github_automation_prod_cd
  to   = module.repo.azurerm_federated_identity_credential.github_automation_cd
}
