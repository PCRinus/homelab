# www was declared twice: here (imported by cf-terraforming) and as
# cloudflare_dns_record.www in main.tf, which is kept. Forget this copy without
# deleting anything in Cloudflare, whichever record its state entry points at.
removed {
  from = cloudflare_dns_record.terraform_managed_resource_27b84829b17fbafb6c98ad518331a208_0

  lifecycle {
    destroy = false
  }
}

resource "cloudflare_dns_record" "terraform_managed_resource_8f22cd35e6f3cc9e39ccd94b2a949363_1" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "ha.home-server.me"
  proxied = true
  tags    = []
  ttl     = 1
  type    = "CNAME"
  zone_id = "97c1a5749e2e19a69ae4132f95f633cd"
  settings = {
    flatten_cname = false
  }
}

resource "cloudflare_dns_record" "homepage" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "home-server.me"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Homepage dashboard on root domain"
}

resource "cloudflare_dns_record" "dozzle" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "dozzle"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Dozzle Docker logs viewer"
}

resource "cloudflare_dns_record" "gatus" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "gatus"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Gatus health monitoring"
}

resource "cloudflare_dns_record" "pulsarr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "pulsarr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Pulsarr media watchlist automation"
}

# Both dashboards use the wildcard protected_services Access application.
resource "cloudflare_dns_record" "books" {
  content = "${cloudflare_zero_trust_tunnel_cloudflared.homeserver.id}.cfargotunnel.com"
  name    = "books"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Calibre-Web Automated ebook library"
}

resource "cloudflare_dns_record" "shelfmark" {
  content = "${cloudflare_zero_trust_tunnel_cloudflared.homeserver.id}.cfargotunnel.com"
  name    = "shelfmark"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Shelfmark ebook discovery and requests"
}

resource "cloudflare_dns_record" "tautulli" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "tautulli"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Tautulli Plex statistics and monitoring"
}

resource "cloudflare_dns_record" "sonarr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "sonarr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Sonarr TV series management"
}

resource "cloudflare_dns_record" "sonarr_anime" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "sonarr-anime"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Sonarr Anime series management"
}

resource "cloudflare_dns_record" "radarr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "radarr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Radarr movie management"
}

resource "cloudflare_dns_record" "prowlarr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "prowlarr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Prowlarr indexer manager"
}

resource "cloudflare_dns_record" "qbittorrent" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "qbittorrent"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "qBittorrent torrent client (with built-in VPN)"
}

resource "cloudflare_dns_record" "bazarr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "bazarr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Bazarr subtitle management"
}


resource "cloudflare_dns_record" "checkrr" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "checkrr"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "Checkrr media file integrity checker"
}

# =============================================================================
# Pangolin VPS - Direct streaming (bypasses Cloudflare Tunnel for high-bandwidth)
# =============================================================================

resource "cloudflare_dns_record" "pangolin" {
  content = "194.102.107.75"
  name    = "pangolin"
  proxied = false # DNS-only — Pangolin handles TLS via Let's Encrypt
  ttl     = 300
  type    = "A"
  zone_id = var.zone_id
  comment = "Pangolin VPS dashboard"
}

resource "cloudflare_dns_record" "stream" {
  content = "194.102.107.75"
  name    = "stream"
  proxied = false # DNS-only — Pangolin handles TLS via Let's Encrypt
  ttl     = 300
  type    = "A"
  zone_id = var.zone_id
  comment = "Plex direct streaming via Pangolin VPS (bypasses CGNAT)"
}


resource "cloudflare_dns_record" "pangolin_api" {
  content = "194.102.107.75"
  name    = "api.pangolin"
  proxied = false # DNS-only — Pangolin handles TLS via Let's Encrypt
  ttl     = 300
  type    = "A"
  zone_id = var.zone_id
  comment = "Pangolin Integration API for Homepage widget"
}

resource "cloudflare_dns_record" "adguard" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "adguard"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "AdGuard Home DNS ad blocker dashboard"
}

resource "cloudflare_dns_record" "legislation_relay" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "legislation-relay"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "legislatie.just.ro relay for the ssm-usor Worker"
}

resource "cloudflare_dns_record" "mmuncii_relay" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "mmuncii-relay"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "mmuncii.gov.ro relay (ssm-usor service tokens)"
}

resource "cloudflare_dns_record" "cdep_relay" {
  content = "0ba69785-f553-4e75-ae68-1f3f990e573d.cfargotunnel.com"
  name    = "cdep-relay"
  proxied = true
  ttl     = 1
  type    = "CNAME"
  zone_id = var.zone_id
  comment = "www.cdep.ro relay (ssm-usor service tokens)"
}
