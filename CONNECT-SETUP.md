# ChanuKKuTu shared-server package

Release: 2026-11-18. The existing ChanuKKuTu lobby, room, game, invitation and result UI is preserved. The login landing page follows the original purple main-page style.

## Connection

- Main page: select the shared-server button, or open `/connect/play`.
- No KkutuGame account login is required. A server-issued guest session is stored in an HttpOnly browser cookie; its upstream token remains in PostgreSQL on the Chanu server.
- On the first guest visit, complete the game terms/privacy consent and age confirmation. The adapter then opens the original Chanu game client.
- Existing KkutuGame default rooms are shared; no second authority lobby or game process is started.
- Korean word-chain is currently supported. Use **Invite → AI invite** to add an authority-controlled practice bot. Other original modes are not implemented by the authority and cannot be enabled merely by selecting them.
- Guest progression remains level 1 / XP 0 / Ping 0. Item purchases and equipment require an authorized member connection.
- Catalog, ownership and equipment are partitioned by approved client ID. Cross-client outfits are hidden. The partner catalog starts empty; KkutuGame's shop products are not copied.

## Deploy to an existing Chanu host

1. Back up the existing installation. Preserve its `Server/lib/sub/global.json`, `auth.json`, database, credentials and asset files.
2. Install Node.js 18+ and PostgreSQL. From `Server/lib`, run `npm ci`, `npm run build:server`, and `npm run build`.
3. For a fresh installation, copy `global.example.json` to `global.json` and enter the host's own database and session settings. Copy `auth.example.json` to `auth.json` if no original social login providers are configured. Do not replace a working host's private configuration with these templates.
4. Deploy the authority guest-only changes and set `PARTNER_GUEST_CONNECTION_CODE_HASH` to the supplied code hash. Copy `central.example.json` to `central.json` and set the same private code in `connectionCode`. Neither Client ID nor client secret is needed for guest access. The central server provisions an internal guest identity automatically; do not expose the code in browser files.
5. The Chanu web server needs outbound HTTPS access to `https://kkutugame.kr`. Its database role needs permission to create/use `central_browser_sessions`. Apply the normal site's TLS/reverse-proxy configuration.
6. Restart both central and Chanu web processes, then check `/connect/status`, `/connect/public-config`, and `/connect/play`. The public-config endpoint must not expose the shared code or any Client ID.

The independent original game server may remain available via `/?server=0`; it is distinct from the shared entry. Follow the original `README.md` for a fresh legacy-server database installation.

## What is excluded

Actual database passwords, OAuth/server secrets, local runtime databases, user records, logs, and `node_modules` are excluded. Built client bundles and server JavaScript are included along with editable sources. The provided source archive did not contain game audio files or a complete production dictionary; reuse the original host's assets for its independent server. Shared-server word validation uses the authority's dictionary.

## Validation

- TypeScript server checks and webpack build pass.
- Isolated integration tests cover PKCE/code replay, scope isolation, consent enforcement, guest issuance without login, shared native/partner room membership, chat filtering, bot addition, game start, idempotent purchase, partitioned inventory/equipment and token revocation.
- Browser fixtures using the original client cover lobby, rooms, the actual AI-invite button, game phases, word display and results without page errors.
- The real PC guest entry reaches the local consent page through the authority without visiting a login screen. Automated checks do not accept production legal terms on behalf of the user.
- This package has not been published to the partner's public hosting account.
