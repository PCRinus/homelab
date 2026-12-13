# Romanian ebooks

**Calibre-Web Automated (CWA) owns the library.** Shelfmark Lite searches Open Library, records requests and reads the Calibre catalogue. A curator checks the source, translation and text before submitting a copy. CWA handles indexing and wireless delivery. The reader needs only a downloaded book.

## Start and secure the Stack

The [Server setup](../README.md#quick-start) provides Docker, `DOCKER_DATA` and the SOPS wrapper. Use local storage and Python 3.11+ for the import command. Run as the homelab user whose numeric IDs match `PUID` and `PGID` in the encrypted environment. No new secret is required for basic use.

Merging to `main` deploys this Stack through [GitHub Actions](../.github/workflows/deploy-ebooks.yml). For manual setup on the Server, run the following from the repository root in Bash with the path variables loaded.

```bash
./ebooks/start.sh
cd ebooks
source ../scripts/lib/compose-env.sh
homelab_compose ps
```

Startup creates private directories under `$DOCKER_DATA/ebooks`, pulls both pinned images and waits for their health checks. The usual start/stop scripts include this Stack. Reconcile uses cached images after first setup. Start this Stack before the Cloudflare Stack on a fresh Server. Only cloudflared joins the `ebooks_default` bridge from outside the Stack. Direct ports stay on loopback. Neither ebook service joins `media-net`.

## Browser access

Open [Homepage](https://home-server.me) and choose **Ebooks**. Both links use HTTPS and the existing [Cloudflare Access wildcard policy](../cloudflare-tunnel/access.tf). Sign in with an authorised Google account, then use the CWA account for either app. Browser access requires no SSH forwarding.

1. Open [CWA](https://books.home-server.me) immediately and change the [initial admin password](https://github.com/crocodilestick/Calibre-Web-Automated/blob/v4.0.8/README.md#default-admin-login) in the profile. Keep anonymous browsing and public registration off. The factory login works for **both** services until changed.
2. Add a dedicated reader in **Admin → Add New User**. Grant download and viewer permissions, enable Recent Books, and leave administration, uploads, edits and deletion off. Give the reader access only to the curated library.
3. In CWA Settings keep automatic metadata fetching, automatic duplicate resolution and auto-send off. Disable the Kindle EPUB Fixer to avoid unnecessary changes. Keep originals separately. Use the duplicate manager to compare translations and ISBNs before merging.
4. Sign in to [Shelfmark](https://shelfmark.home-server.me) with your CWA admin account. Run **Settings → General → Test Calibre library**. [CWA authentication](https://github.com/calibrain/shelfmark/blob/v1.8.0/docs/users-and-requests.md) shares accounts and admin roles. Shelfmark reads the entire CWA config directory including its encryption key so it can see SQLite's live journal files. Treat both services as equally trusted. Restart Shelfmark after credential changes and verify the old login fails.

## Find and request a translation

- Search by Romanian title (also try without diacritics), author, original title or ISBN. A normal user chooses **Request**, an admin can use **Get → Add to requests**. Record the Romanian title, translator, publisher, year, desired EPUB ISBN and a permitted source in the note. Pending requests in **Activity → Requests** are the local watchlist.
- **In library** means Shelfmark matched an identifier, ISBN or title and author. A missing badge is a candidate to check in CWA. [Library Check](https://github.com/calibrain/shelfmark/blob/v1.8.0/docs/library-check.md) can cache results or miss a match when the database is unavailable. Neither a badge nor a fulfilled request proves ownership of a specific edition.
- **Romanian is a search preference.** The [Open Library adapter](https://github.com/calibrain/shelfmark/blob/v1.8.0/shelfmark/metadata_providers/openlibrary.py) passes a language preference and can return work-level data. Cross-check [Open Library editions](https://openlibrary.org/search?q=title%3A%22M%C3%A2ndrie+%C8%99i+prejudecat%C4%83%22+language%3Arum). For example, [Mândrie și prejudecată](https://openlibrary.org/books/OL61365152M) is the Litera 2024 translation by Florenția Simion. ISBN 9786303196381 identifies a **hardcover**. Look for an independently confirmed Romanian EPUB and leave the request pending if none is available.

### Optional Hardcover watchlist

In [Settings → Hardcover Sync](https://github.com/calibrain/shelfmark/blob/v1.8.0/docs/hardcover-sync.md), supply a [personal token](https://hardcover.app/account/api) in the private UI. Choose **Want to Read** and **Ebooks** (set in Compose because upstream defaults to audio). Try **Sync now** with a small shelf, inspect Requests, then enable scheduled sync if wanted. The default interval is six hours. The sync reads a reading status shelf, creates pending requests under the first admin, and skips existing requests and library matches. Review translation gaps manually. Arbitrary custom lists and exact-edition matching are outside this workflow.

Automatic downloads stay off. Shelfmark's matching rules consider title, author and format without guaranteeing Romanian text or source permissions. No token, approved ebook indexer or purchase API was supplied. No paid integration is required.

## Import and deliver

1. Obtain a completed DRM-free EPUB you have permission to use, for example a purchase or a locally permitted [Project Gutenberg Romanian edition](https://www.gutenberg.org/browse/languages/ro). Check the title page, translator and a chapter for Romanian prose, diacritics and reflow at large font sizes. Respect the source terms and local rights. Use the vendor's supported app for protected books or ACSM licences.
2. Transfer the reviewed file over SSH to your home directory on the Server, outside Git. From the repository root run the following command.

   ```bash
   ./ebooks/import_epub.py "$HOME/Nuvele.epub"
   ```

   The helper checks each ZIP entry for corruption and limits the uncompressed book to 512 MiB. Use a filename without a leading dot. The package metadata must specify only `ro`, `ro-RO`, `ro-MD`, `ron` or `rum`. The helper rejects ambiguous, missing or English language tags, recognised fixed-layout markers and encryption (including some font obfuscation). It cannot verify the prose or detect every scanned book. Never relabel an English edition to pass the check.
3. The helper atomically moves a copy into `ingest/`. **CWA consumes and deletes inbox files.** Keep downloads, originals and unfinished transfers out of it. Raw uploads and direct inbox writes bypass the checks. The SHA-256 receipts under `submitted/` prevent resubmitting identical bytes even after renaming. They track submissions, not successful imports. On failure check `homelab_compose logs --tail 100 cwa`, `cwa/processed_books/failed/` and the catalogue before using `--retry`.
4. Verify the author, language, title and EPUB in CWA. Correct metadata manually. Add the book to a small reader shelf, e.g. **De citit**. For a manually obtained book use **Manually Mark as Approved** in the request review after verification. CWA imports do not close Shelfmark requests automatically.
5. Download the EPUB from [CWA](https://books.home-server.me) in a browser, or use [private OPDS](#private-opds) to browse Recent Books and download it. Disconnect, open the local copy, increase font size, and check page turns and return to the last page.

## Private OPDS

Cloudflare Access also protects `/opds`, Kobo and API paths. Clients that cannot complete the Google login need a private route. For OPDS, add `http://127.0.0.1:8083/opds` with the reader credentials on the computer running this SSH forward. Keep Basic authentication inside the encrypted connection. The forward also provides local dashboard access during a Cloudflare outage.

From your computer on Tailscale, forward the ports over SSH. Substitute the Server's tailnet name and SSH user if needed.

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8083:127.0.0.1:8083 -L 127.0.0.1:8084:127.0.0.1:8084 mircea@homeserver
```

## Why these two services

Both projects publish releases. [CWA](https://github.com/crocodilestick/Calibre-Web-Automated/releases/tag/v4.0.8) provides a watched inbox, editable embedded and online metadata, duplicate review, OPDS, email and Kobo sync in one container with a standard Calibre library. Keeping SQLite and the watcher on local disk also avoids NAS locking and file notification issues. [Grimmory](https://grimmory.org/docs/getting-started/) has rich metadata, [duplicate lookup](https://grimmory.org/api/), OPDS and Kobo too. Its [Bookdrop](https://grimmory.org/docs/bookdrop/) queues files for review and its [standard setup](https://grimmory.org/docs/installation/) adds MariaDB. Shelfmark can upload to Grimmory, but its ebook ownership check reads Calibre. CWA gives us automatic ingestion after a single review and an ownership check without another database service. There is no need for a Readarr replacement or Audiobookshelf here.

[Shelfmark's Prowlarr and qBittorrent support](https://github.com/calibrain/shelfmark/blob/v1.8.0/docs/configuration.md) is deliberately disconnected. If a source permits both downloading and redistribution via BitTorrent, first arrange a dedicated category and access credentials. A future configuration would join only Shelfmark to `media-net`, use `http://prowlarr:9696` and `http://qbittorrent:8080`, select only approved book indexers (an empty selection searches all), and map just the completed category, e.g. `${MEDIA_PATH}/torrents/books:/data/torrents/books:ro`. Match the actual client path, handle NAS recovery in Reconcile and use copy mode so seeding files stay untouched. Keep the output at `/books` (`review/`) and use the same review and import procedure. Never point it straight at CWA.

## A future e-reader

The SSH forward works on the computer running it. A stock reader on another Wi-Fi network cannot reach the Server's loopback address. The public dashboard still requires an interactive Access login.

| Option | What to set up later |
| --- | --- |
| [Kobo native sync through CWA](https://github.com/janeczku/calibre-web/wiki/Kobo-Integration) | Arrange a private HTTPS route reachable from the reader's Wi-Fi, e.g. through a site VPN. Enable Kobo sync, select only the reader's curated shelves, mark them for sync, then generate a [per-user token](https://github.com/crocodilestick/Calibre-Web-Automated/discussions/276) using the reachable hostname. Back up the Kobo configuration and set its `api_endpoint` to the generated URL. Keep that URL secret. Check firmware and store behaviour first with one book. |
| [Send-to-PocketBook](https://pocketbook.ch/en-ch/faq) | Confirm model and region support, register the reader's service address, approve the sender, then configure CWA SMTP and the recipient or send one EPUB manually. Sync over Wi-Fi. Email avoids an inbound route and sends the file through third parties. Check licence terms. It delivers files without mirroring the CWA shelf. |

Before buying, try both with the reader's preferred text size, bold font, contrast, line spacing and margins. Check Romanian **ă â î ș ț**, menu legibility, easy page turns, and resuming offline after sleep. Prefer the device she can operate without navigating a catalogue. Preload a few titles and test in airplane mode.

## Backup, restore and upgrades

Back up all of `$DOCKER_DATA/ebooks` together, including `cwa/` (accounts, key, settings, processed books), `library/` (EPUBs and metadata.db), `shelfmark/` (requests, sessions and any provider credentials), `submitted/`, `review/` and `ingest/`. Keep separate originals. The Pulsarr backup job does not include this Stack.

Pause submissions and wait for an empty inbox. Run in Bash from `ebooks/` with the backup NAS mounted, using your backed-up age identity. This stops only the ebook services and restarts them on exit.

```bash
(
  set -euo pipefail
  source ../scripts/lib/compose-env.sh
  dest=/mnt/unas/container-backups
  findmnt -rn -T "$dest" -t nfs,nfs4,cifs,smb3 >/dev/null
  key=${SOPS_AGE_KEY_FILE:-$HOME/.config/sops/age/keys.txt}
  archive="$dest/ebooks-$(date -u +%Y%m%dT%H%M%SZ).tar.age"
  recipient=$(age-keygen -y "$key")
  trap 'homelab_compose up -d --pull never --wait' EXIT
  homelab_compose stop
  tar -C "$DOCKER_DATA" -cf - ebooks | age -r "$recipient" -o "$archive"
  age -d -i "$key" "$archive" | tar -tf - >/dev/null
)
```

For recovery, stop the Stack and extract into an **empty local directory** using `age -d -i "$key" "$archive" | tar -C "$restore_dir" -xf -` with the same variables set. Preserve the existing tree for rollback. Check ownership and any pending inbox files before starting with `DOCKER_DATA="$restore_dir" ./start.sh`. Verify logins, request history, library count and a reader download. Stop the test Stack before moving the verified tree into its usual location. Restore with the original versions first. Back up before accepting Renovate updates and repeat these checks after each upgrade.

## Verification

Run the following offline checks from the repository root.

```bash
DOCKER_DATA=/tmp docker compose --env-file .env.example -f ebooks/compose.yml config -q
python3 -B -m unittest discover -s ebooks -v
```

On 2026-12-13 an isolated Compose run with CWA v4.0.8 and Shelfmark Lite v1.8.0 imported [Nuvele](https://www.gutenberg.org/ebooks/64597) and [Țara mea](https://www.gutenberg.org/ebooks/65565) (Nicolae Iorga translation). A non-admin account browsed Recent Books and downloaded both via OPDS. Both archives opened with Romanian metadata. Anonymous access returned 401. Shelfmark returned an owned match for Nuvele, accepted a reader request, denied reader access to the admin queue, and supported manual fulfilment. An encrypted cold restore retained both books, accounts and request history. CWA's default repeated import created a duplicate, and the final helper rejected a renamed copy. Check author display after import, especially long names from Gutenberg.

The first production deployment passed its Docker health checks. Hardcover sync, third-party acquisition, physical reading, Kobo and email remain untested. Keep them separate from the verified OPDS path.
