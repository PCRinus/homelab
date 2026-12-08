# =============================================================================
# Cloudflare Zero Trust Access Configuration
# =============================================================================
# This file configures authentication for homelab services using Cloudflare
# Access with Google as the identity provider.
#
# Protected services require Google login (SSO across all *.home-server.me)
# Homepage (apex home-server.me) requires the same Google login
# Bypassed services: Home Assistant (uses its own auth)
# Service tokens only: legislation-relay, mmuncii-relay and cdep-relay (ssm-usor,
# both environments)
# =============================================================================

# -----------------------------------------------------------------------------
# Google Identity Provider
# -----------------------------------------------------------------------------
resource "cloudflare_zero_trust_access_identity_provider" "google" {
  account_id = var.account_id
  name       = "Google"
  type       = "google"

  config = {
    client_id     = var.google_oauth_client_id
    client_secret = var.google_oauth_client_secret
  }
}

# -----------------------------------------------------------------------------
# Access Group - Authorized Users
# -----------------------------------------------------------------------------
# Defines who can access protected services. Add more emails here as needed.
resource "cloudflare_zero_trust_access_group" "authorized_users" {
  account_id = var.account_id
  name       = "Homelab Authorized Users"

  include = [{
    email = {
      email = "mircea.casapu@gmail.com"
    }
  }]
}

# -----------------------------------------------------------------------------
# Access Application - Protected Services (Wildcard)
# -----------------------------------------------------------------------------
# Protects all *.home-server.me subdomains by default
resource "cloudflare_zero_trust_access_application" "protected_services" {
  account_id       = var.account_id
  name             = "Homelab Protected Services"
  domain           = "*.home-server.me"
  type             = "self_hosted"
  session_duration = "168h" # 7 days

  # Require identity (no bypass by default)
  allow_authenticate_via_warp = false
  app_launcher_visible        = true

  # Inline policy - allow authorized users
  policies = [{
    name       = "Allow Authorized Users"
    decision   = "allow"
    precedence = 1
    include = [{
      group = {
        id = cloudflare_zero_trust_access_group.authorized_users.id
      }
    }]
  }]
}

# -----------------------------------------------------------------------------
# Access Application - Homepage (apex, login required)
# -----------------------------------------------------------------------------
# Homepage - Dashboard on the apex, which the wildcard above does not cover.
# Not a bypass: Homepage has no login of its own, and its widget proxy
# (/api/services/proxy) returns Tautulli activity, AdGuard stats and the Sonarr
# queue, so it needs the same Google login as the protected services.
resource "cloudflare_zero_trust_access_application" "homepage" {
  account_id       = var.account_id
  name             = "Homepage"
  domain           = "home-server.me"
  type             = "self_hosted"
  session_duration = "168h" # 7 days, same as the protected services

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  policies = [{
    name       = "Allow Authorized Users"
    decision   = "allow"
    precedence = 1
    include = [{
      group = {
        id = cloudflare_zero_trust_access_group.authorized_users.id
      }
    }]
  }]
}

# Was a bypass-everyone application; update it in place rather than recreate.
moved {
  from = cloudflare_zero_trust_access_application.homepage_bypass
  to   = cloudflare_zero_trust_access_application.homepage
}

# -----------------------------------------------------------------------------
# Bypass Applications - No Authentication Required
# -----------------------------------------------------------------------------

# Home Assistant - Uses its own authentication (needed for mobile app)
resource "cloudflare_zero_trust_access_application" "ha_bypass" {
  account_id       = var.account_id
  name             = "Home Assistant (Bypass)"
  domain           = "ha.home-server.me"
  type             = "self_hosted"
  session_duration = "24h"

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  policies = [{
    name       = "Bypass - Allow Everyone"
    decision   = "bypass"
    precedence = 1
    include = [{
      everyone = {}
    }]
  }]
}

# -----------------------------------------------------------------------------
# Legislation Relay - Service Token Only
# -----------------------------------------------------------------------------
# The ssm-usor Workers of both environments (production and non-production)
# fetch legislatie.just.ro through this host, from another Cloudflare account.
# Each environment has its own service token so either can be revoked alone;
# no one logs in.
resource "cloudflare_zero_trust_access_service_token" "ssm_usor_legislation" {
  account_id = var.account_id
  name       = "ssm-usor-legislation"
  duration   = "8760h"

  lifecycle {
    create_before_destroy = true
  }
}

resource "cloudflare_zero_trust_access_service_token" "ssm_usor_legislation_non_prod" {
  account_id = var.account_id
  name       = "ssm-usor-legislation-non-prod"
  duration   = "8760h"

  lifecycle {
    create_before_destroy = true
  }
}

resource "cloudflare_zero_trust_access_application" "legislation_relay" {
  account_id       = var.account_id
  name             = "Legislation Relay (Service Token)"
  domain           = "legislation-relay.home-server.me"
  type             = "self_hosted"
  session_duration = "24h"

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  # The caller treats the portal's 302s as meaningful; a redirect to the login
  # page on a bad token would look like one of them.
  service_auth_401_redirect = true

  policies = [{
    name       = "Service Auth - ssm-usor Workers"
    decision   = "non_identity"
    precedence = 1
    include    = local.ssm_usor_service_tokens
  }]
}

locals {
  # Every relay accepts the same two tokens, so ssm-usor keeps one pair of
  # secrets per environment for all of them.
  ssm_usor_service_tokens = [
    {
      service_token = {
        token_id = cloudflare_zero_trust_access_service_token.ssm_usor_legislation.id
      }
    },
    {
      service_token = {
        token_id = cloudflare_zero_trust_access_service_token.ssm_usor_legislation_non_prod.id
      }
    },
  ]
}

# -----------------------------------------------------------------------------
# mmuncii.gov.ro and www.cdep.ro Relays - Service Token Only
# -----------------------------------------------------------------------------
# ssm-usor's GitHub Actions read the Ministry of Labour's and the Chamber of
# Deputies' sites through these hosts; both sites refuse the runners' datacenter
# addresses. Same tokens and settings as the legislation relay.
resource "cloudflare_zero_trust_access_application" "mmuncii_relay" {
  account_id       = var.account_id
  name             = "mmuncii.gov.ro Relay (Service Token)"
  domain           = "mmuncii-relay.home-server.me"
  type             = "self_hosted"
  session_duration = "24h"

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  # A bad token gets a 401, not a redirect to the login page.
  service_auth_401_redirect = true

  policies = [{
    name       = "Service Auth - ssm-usor"
    decision   = "non_identity"
    precedence = 1
    include    = local.ssm_usor_service_tokens
  }]
}

resource "cloudflare_zero_trust_access_application" "cdep_relay" {
  account_id       = var.account_id
  name             = "www.cdep.ro Relay (Service Token)"
  domain           = "cdep-relay.home-server.me"
  type             = "self_hosted"
  session_duration = "24h"

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  # A bad token gets a 401, not a redirect to the login page.
  service_auth_401_redirect = true

  policies = [{
    name       = "Service Auth - ssm-usor"
    decision   = "non_identity"
    precedence = 1
    include    = local.ssm_usor_service_tokens
  }]
}

output "legislation_relay_client_id" {
  value = cloudflare_zero_trust_access_service_token.ssm_usor_legislation.client_id
}

output "legislation_relay_client_secret" {
  value     = cloudflare_zero_trust_access_service_token.ssm_usor_legislation.client_secret
  sensitive = true
}

output "legislation_relay_non_prod_client_id" {
  value = cloudflare_zero_trust_access_service_token.ssm_usor_legislation_non_prod.client_id
}

output "legislation_relay_non_prod_client_secret" {
  value     = cloudflare_zero_trust_access_service_token.ssm_usor_legislation_non_prod.client_secret
  sensitive = true
}
