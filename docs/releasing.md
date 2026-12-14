# Releasing

Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed. It builds installers for Linux (AppImage, .deb), Windows (.msi, .exe) and macOS (Apple silicon and Intel .dmg), signs the update bundles, and attaches everything plus `latest.json` to a **draft** GitHub release. Publishing the draft is what makes the in-app updater see it.

## One-time setup

1. **Generate the update signing key** (keep the private key safe: losing it means existing installs can't verify future updates):

   ```bash
   npx tauri signer generate -w ~/.tauri/graphien.key
   ```

   It asks for a password and prints the public key (also saved as `~/.tauri/graphien.key.pub`).

2. **Add to the GitHub repository** (Settings → Secrets and variables → Actions):
   - Variable `UPDATER_PUBKEY`: the contents of `graphien.key.pub`.
   - Secret `TAURI_SIGNING_PRIVATE_KEY`: the contents of `graphien.key`.
   - Secret `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: its password.

   The public key is injected at build time, so `tauri.conf.json` keeps an empty `pubkey`. Local builds therefore can't install updates, which is intended.

3. **macOS signing and notarization** (optional; unsigned builds work but macOS warns on first open). Needs an Apple Developer account ($99/year). Add secrets `APPLE_CERTIFICATE` (base64 of a "Developer ID Application" .p12), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD` (an app-specific password) and `APPLE_TEAM_ID`. See https://v2.tauri.app/distribute/sign/macos/.

4. **Windows code signing** (optional; unsigned installers trigger SmartScreen warnings). Needs a code-signing certificate or Azure Trusted Signing, configured under `bundle.windows` per https://v2.tauri.app/distribute/sign/windows/. Not set up yet.

## Each release

1. Bump `version` in `package.json` and `src-tauri/tauri.conf.json` (they must match) and commit.
2. Tag and push: `git tag v0.2.0 && git push origin v0.2.0`.
3. When the workflow finishes, edit the draft release notes and publish it.

Users who turned on "Check for updates when Graphien starts" get a notification; anyone can use Settings → Desktop → Check now. Updates install only if their signature matches the public key built into the app. On Linux, in-app updates work for the AppImage; .deb installs update through the package.
