# Core Temp Gadget

Core Temp Gadget is a legacy Windows Sidebar Gadget that shows live CPU and memory telemetry from [Core Temp](https://www.alcpu.com/CoreTemp/). It displays processor name, clock speed, VID, TjMax, RAM usage, TDP, package power, per-core temperature, per-core load, load bars, and optional graphs.

This project targets the Windows Sidebar Gadget platform from the Windows Vista/Windows 7 era. It is not a modern browser widget, web app, or desktop framework app.

## For Users

### Requirements

- Windows Sidebar/Gadget support, such as Windows Vista, Windows 7, or a compatible third-party Sidebar host.
- The latest available Core Temp application installed and running.
- A trusted environment. Windows Sidebar Gadgets are discontinued by Microsoft and should be treated as legacy software.

### Security Note

Windows Sidebar Gadgets run with high trust and this gadget uses ActiveX, COM registration, local registry writes, and network update checks. Install and run it only from a source you trust. For testing, prefer an isolated virtual machine.

### Install From A Release

1. Download the latest `CoreTempGadget*.gadget` file from the project releases.
2. Make sure Core Temp is installed.
3. Open the `.gadget` file with your Sidebar/Gadget host.
4. Start Core Temp before or after adding the gadget.
5. If the gadget reports that Core Temp is not running, start Core Temp and wait for the next refresh.

### Build And Install From Source

From the repository root:

```powershell
python .github/scripts/package-gadget.py
```

The package is written to:

```text
dist/CoreTempGadget2.9.gadget
```

Open that `.gadget` file with your Sidebar/Gadget host.

### Using The Gadget

- The main gadget refreshes telemetry once per second.
- Open the settings panel from the Sidebar gadget controls.
- Use settings to change zoom, visible fields, bar visibility, graph visibility, graph mode, colors, background, and update/news notifications.
- Double-click the gadget to open Windows Task Manager.
- Click the update/news message, when shown, to open the flyout with details.

### Troubleshooting

- **Gadget says Core Temp is off or not running:** Start Core Temp and wait for the next refresh.
- **Gadget cannot load data:** Install .NET Framework 4.6 or newer, then check whether the Sidebar host allows ActiveX and COM usage.
- **COM or registry errors:** Run in a less restricted account or test environment. The gadget registers `CoreTempReader.dll` dynamically.
- **No graphs or broken layout:** Use a Sidebar-compatible host. The UI depends on Internet Explorer-era DOM behavior and VML.
- **Network update checks fail:** Modern networks or Sidebar-compatible hosts may block the HTTPS update endpoints.

## For Developers

### Project Layout

- `gadget.xml` declares the Sidebar gadget, version, metadata, permissions, and `gadget.html` entry point.
- `gadget.html` is the main gadget UI.
- `settings.html` is the settings dialog.
- `flyout.html` displays update and news details.
- `scripts/gadget.js` is the main runtime controller and telemetry renderer.
- `scripts/libhelper.js` registers and loads `CoreTempReader.dll` through ActiveX/COM.
- `scripts/settings.js` controls the settings dialog and persisted gadget settings.
- `scripts/update.js` checks update/news XML endpoints and populates the flyout.
- `gadget.css`, `settings.css`, `flyout.css`, and `tabs.css` style the gadget surfaces.
- `images/` contains backgrounds, bars, icons, and CPU vendor logos.
- `.github/scripts/package-gadget.py` builds the `.gadget` archive.
- `.github/scripts/publish-release.py` creates or updates a GitHub/Gitea release asset.
- `docs/PRD.md` documents architecture, behavior, limitations, and modernization ideas.
- `SECURITY.md` documents the supported security posture for this legacy full-trust gadget.

### Development Environment

There is no npm, bundler, transpiler, module system, or automated test framework. Most changes are plain HTML, CSS, JavaScript, XML, images, and Python release tooling.

Recommended tools:

- Python 3 for packaging and release scripts.
- A Windows VM with a Sidebar-compatible gadget host for runtime testing.
- Core Temp installed in the same test environment.
- A text editor that can preserve legacy markup and script formatting.

### Package Locally

```powershell
python .github/scripts/package-gadget.py
```

The package script:

- Reads the version from `gadget.xml`.
- Creates `dist/CoreTempGadget<version>.gadget`.
- Packages only the runtime files needed by the gadget, plus the license and
  notice files that should ship with releases.
- Stores paths in ZIP format, because `.gadget` files are ZIP archives with a different extension.

### CI

`Package Gadget` runs on push, pull request, and manual dispatch. It builds the gadget package and uploads `dist/CoreTempGadget*.gadget` as an artifact.

`Release Gadget` runs for pushed tags. It builds the package, creates or finds the release for the tag, removes an existing asset with the same name, and uploads the new `.gadget` file.

The workflows support GitHub and Gitea-style runners. Self-hosted Gitea users
should review the configured artifact upload action and release API behavior
before enabling release automation.

### Release Checklist

1. Update `<version>` in `gadget.xml`.
2. Update `Version history.txt` with an entry for the same version.
3. Build locally with `python .github/scripts/package-gadget.py`.
4. Test the package in a Windows Sidebar-compatible environment.
5. Push a tag matching the gadget version, such as `v2.9` for `<version>2.9</version>`.
6. Confirm the release workflow uploaded one `.gadget` asset.

### Contribution Guidelines

- Preserve compatibility with the Windows Sidebar host and Internet Explorer-era behavior.
- Avoid modern browser APIs unless they are known to work in the target Sidebar host.
- Be careful with whitespace and child node structure in `gadget.html`; some runtime code depends on old DOM behavior and element order.
- Keep VML graph support intact unless replacing the entire rendering path.
- Keep user settings names stable unless a migration is intentionally added.
- Test startup, shutdown, settings save/apply, docking/undocking, flyout updates, Task Manager launch, and Core Temp unavailable states.
- Do not commit generated `dist/` artifacts unless a release process explicitly requires them.
- Treat the bundled ALCPU runtime DLLs and COM registration behavior as part of the runtime contract.

### Known Legacy Constraints

- Sidebar Gadgets are discontinued and unsupported on modern Windows.
- The gadget requires full trust.
- `CoreTempReader.dll` is registered dynamically through registry writes.
- Update/news checks use HTTPS and synchronous requests.
- Graphs use VML, not Canvas or SVG.
- Layout uses fixed pixels and IE-specific properties.

### License

Most project source files are licensed under `GPL-3.0-or-later`. `LICENSE`
points to the canonical project license summary in `License.txt`, and the full
GPL text is included in `COPYING`. The bundled ALCPU runtime DLLs, CPU vendor
logo assets, Facebook assets, and third-party libraries have separate terms.
See `License.txt` and `THIRD_PARTY_NOTICES.md` before redistributing modified
packages.

This project was relicensed for open-source distribution in the public release
history. Earlier history may contain the previous proprietary EULA.

See `docs/PRD.md` for deeper architecture notes and possible modernization directions.
