# Core Temp Gadget PRD

## Project Overview

Core Temp Gadget is a legacy Windows Sidebar Gadget for Windows Vista/7-era Sidebar hosts. Its purpose is to display live processor and memory telemetry from the companion Core Temp application inside a desktop gadget surface.

The gadget is declared as "Core Temp" version 2.9 in `gadget.xml` and loads `gadget.html` as its main Sidebar host page. The manifest description states that it requires the latest version of Core Temp and monitors "processor information such as processor brand and model, temperature, load per core, frequency and VID" plus memory utilization and graphs.

Primary user-facing features:

- Live CPU name, clock speed, VID, TjMax, RAM usage, TDP, package power, per-core temperature, and per-core load display.
- Per-core load bars plus optional RAM and power bars.
- VML-based graphs for per-core loads or temperatures, average load, highest temperature, RAM, and power.
- Settings UI for layout, visibility, zoom, colors, graph options, update/news notifications, and background selection.
- Flyout panel for update/news details.
- CPU vendor logo switching for Intel, AMD, VIA, or default CPU logo.
- Double-click shortcut to launch Windows Task Manager.
- Weekly update/news checks against ALCPU-hosted XML endpoints.

This is not a modern browser application. It depends on Windows Sidebar Gadget APIs, ActiveX, IE-era DOM behavior, VML, and a Core Temp reader COM/.NET DLL.

## Architecture & File Structure

### Repository Files

- `.gitignore`: Visual Studio and Visual Studio Code ignore rules. No runtime impact.
- `gadget.xml`: Sidebar gadget manifest. Defines name, namespace, version, author metadata, permissions, icon/default images, and `gadget.html` as the HTML entry point.
- `gadget.html`: Main gadget UI. Loads `scripts/libhelper.js`, `scripts/gadget.js`, `scripts/update.js`, and `gadget.css`. Declares all visible gadget DOM elements: background, CPU logo/title/text fields, core bar template, VML graph template, update/news label, and the double-click Task Manager handler.
- `gadget.css`: Main gadget body sizing and link/update notification styling.
- `settings.html`: Settings dialog markup. Loads tabber, jscolor, libhelper, `scripts/settings.js`, `scripts/update.js`, `tabs.css`, and `settings.css`. Contains the Options, Colors, Graphs, and About tabs.
- `settings.css`: Settings dialog typography, link styles, informational/error boxes, and form element styling.
- `tabs.css`: Styles for the third-party Tabber tabs used by `settings.html`.
- `flyout.html`: Flyout markup used for update/news details. Loads `scripts/libhelper.js`, `scripts/update.js`, and `flyout.css`.
- `flyout.css`: Flyout dimensions, table layout, and download/close link styling.
- `scripts/gadget.js`: Main runtime controller. Creates dynamic core bar and graph elements, polls Core Temp once per second, loads settings, updates DOM fields, handles docking, handles settings close, handles zoom, chooses logos, and launches Task Manager.
- `scripts/libhelper.js`: ActiveX/.NET COM loader for `CoreTempReader.dll`. Registers and unregisters the COM class under HKCU or HKLM using `WScript.Shell`, creates `CoreTempReader.Reader`, exposes `GetLibrary()` and `FreeLibrary()`, and provides optional debug logging.
- `scripts/settings.js`: Settings dialog controller. Initializes settings state, populates controls, validates numeric fields, writes `System.Gadget.Settings` values, coordinates color picker changes, and exposes handlers used by `settings.html`.
- `scripts/update.js`: Update/news subsystem. Fetches ALCPU XML endpoints with synchronous `XMLHttpRequest`, compares versions against `System.Gadget.version`, displays update/news notifications, populates the flyout, and stores dismissed news IDs in gadget settings.
- `scripts/tabber.js`: Third-party Tabber library by Patrick Fitzgerald, used to convert `settings.html` tab panels into a tabbed UI.
- `scripts/jscolor/jscolor.js`: Third-party jscolor 1.3.1 color picker by Jan Odvarko, used by settings color inputs.
- `scripts/jscolor/hs.png`, `hv.png`, `cross.gif`, `arrow.gif`: Image resources used by the jscolor picker.
- `CoreTempReader.dll`: Binary COM/.NET bridge loaded through `scripts/libhelper.js` to read Core Temp telemetry.
- `GetCoreTempInfoNET.dll`: Bundled ALCPU .NET runtime DLL.
- `SystemInfo.dll`: Bundled ALCPU .NET runtime DLL.
- `images/backgrounds/*.png`: Selectable gadget background images. Verified examples include `Navy Blue.png` and `Carbon Fiber.png`.
- `images/bar.png` and `images/barback.png`: Load bar foreground and background images.
- `images/logos/cpu*.png`: Default CPU logo PNGs at multiple sizes.
- `images/logos/intel*.png`, `amd*.png`, `via*.png`: Vendor logo PNGs at multiple sizes.
- `images/logos/intel.svg`: Intel vector logo source asset.
- `images/logos/amd.svg`: AMD vector logo source asset.
- `images/logos/via.svg`: VIA vector logo source asset.
- `images/fbLikeOff.png`, `images/fbLikeOn.png`: About/settings panel social images.
- `License.txt`: Project license summary for GPL-covered source, bundled ALCPU runtime DLL exceptions, and trademarked assets.
- `COPYING`: Full GNU GPL version 3 license text.
- `COPYING.LESSER`: Full GNU LGPL version 3 license text for LGPL-covered third-party code.
- `SECURITY.md`: Security policy and legacy full-trust gadget risk notes.
- `THIRD_PARTY_NOTICES.md`: Third-party library, binary, and trademark notices.
- `Version history.txt`: Release history from version 2.0 through 2.9.

### Data And Event Flow

Startup flow:

1. Windows Sidebar reads `gadget.xml`.
2. The Sidebar host loads `gadget.html`.
3. `gadget.html` loads `libhelper.js`, `gadget.js`, and `update.js`.
4. When `document.readyState == "complete"`, `gadget.js` calls `GetLibrary()` to create the Core Temp COM object.
5. The gadget registers settings and flyout pages:

```js
System.Gadget.settingsUI = "settings.html";
System.Gadget.Flyout.file = "flyout.html";
System.Gadget.onSettingsClosed = settingsClosed;
System.Gadget.onDock = dockStateChanged;
System.Gadget.onUndock = dockStateChanged;
```

6. `createCoreInfoElements()` clones the core bar and graph template elements based on `CoreTemp.CoreCount * CoreTemp.CPUCount`.
7. `buildGUI(true)` applies user settings and lays out the gadget.
8. `setInterval("onTimer()", 1000)` begins polling Core Temp once per second.
9. `enableUpdateNotifications()` schedules update/news checks.

Telemetry flow:

1. `onTimer()` calls `CoreTemp.Refresh()`.
2. `refreshDisplay(dataValid)` reads CPU, RAM, temperature, load, TDP, and power fields from the COM object.
3. Text fields, bars, and graph history arrays are updated.
4. `drawGraph(index, offset)` rewrites each VML shape path to render the latest graph line.

Settings flow:

1. `gadget.js` assigns `settings.html` to `System.Gadget.settingsUI`.
2. The settings page UI contains controls for all persisted settings.
3. `scripts/settings.js` implements handlers such as `ghzClockChanged`, `hideCpuLogoChanged`, `colorSelected`, `showGraphChanged`, `checkUpdates`, and `validateNumber`.
4. When the settings dialog closes with OK, `settingsClosed(event)` calls `buildGUI(CoreTempActive)`, `refreshDisplay(true)`, and `enableUpdateNotifications()`.

Flyout/update flow:

1. `update.js` checks `https://updates.alcpu.com/gadget/gadgetver.xml` and `https://updates.alcpu.com/gadget/gadgetnews.xml`.
2. If an update or unread news item exists, `gadgetVersion` becomes visible.
3. Clicking the label calls `openUpdateInfo()`, which shows `flyout.html`.
4. `loadInfo(xml)` writes title, version, date, notes, changes, and download URL into the flyout document.
5. Closing a news flyout can mark the news ID as read in `System.Gadget.Settings`.

Shutdown flow:

- `gadget.html` calls `FreeLibrary()` on `body onunload`, which attempts to unregister the Core Temp COM class from HKCU or HKLM.

## Key Components & Behaviors

### Manifest And Host Permissions

`gadget.xml` declares a Sidebar HTML gadget with full trust:

```xml
<base type="HTML" apiVersion="1.0.0.0" src="gadget.html" />
<permissions>Full</permissions>
```

Full permissions are required because the gadget uses ActiveX, registry writes/deletes, COM activation, local file paths, and process launching.

The manifest also disables DPI autoscaling:

```xml
<!-- DO NOT ENABLE --><autoscaleDPI>false</autoscaleDPI>
```

The gadget implements its own pixel scaling in `zoom(percent)` using IE-specific `style.pixelWidth`, `style.pixelHeight`, `style.pixelTop`, and `style.pixelLeft`.

### Core Temp Interop

`scripts/libhelper.js` bridges the HTML gadget to the Core Temp reader DLL. It defines:

```js
var dllCLSID = "{083f5ae0-2b0a-11dd-bd0b-0800200c9a66}";
var Classname = "CoreTempReader.Reader";
var LibPath = "file:///" + System.Gadget.path.replace(new RegExp("\\\\", "g"), "/") + "/CoreTempReader.dll";
```

`RegisterLibrary(regRoot)` writes COM registration keys manually, points `InprocServer32` to `mscoree.dll`, sets `.NET RuntimeVersion` to `v4.0.30319`, and uses `CodeBase` to load `CoreTempReader.dll` from the gadget folder. It then attempts:

```js
object = new ActiveXObject(Classname);
```

The expected COM interface is documented in comments at the top of `scripts/gadget.js`, including methods/properties such as `Refresh()`, `GetLoad(index)`, `GetTemp(index)`, `CoreCount`, `CPUCount`, `CPUName`, `RAMUsed`, `RAMLoad`, `GetTdp(index)`, and `GetPower(index)`.

### Main Gadget Rendering

`gadget.html` contains one static template for a core row (`Core0`) and one static VML shape for a graph (`Core0Graph`). `createCoreInfoElements()` clones these templates at runtime for:

- Each logical core across all CPUs.
- One power row/graph.
- One RAM row/graph.
- One average CPU load graph.
- One highest temperature graph.

The layout is heavily dependent on child-node indexes such as `barSections[i].childNodes[4]`, table cell positions, and IE-specific DOM behavior. Small whitespace or markup changes can break row updates.

### Polling And Display Updates

`onTimer()` runs once per second:

```js
CoreTemp.Refresh();
refreshDisplay(dataValid);
```

`refreshDisplay()` updates:

- CPU name, with vendor prefix removed when a vendor logo is shown.
- Clock display in MHz or GHz.
- VID and TjMax text.
- TDP text.
- Per-core temperature and load labels.
- Per-core load bar widths.
- Power and RAM bars.
- Graph history arrays and VML paths.

If Core Temp is not running or the COM object fails, the gadget hides live telemetry and displays "Core Temp is off.", "Core Temp is not running.", or a load-library error.

### Graphs

Graphs are VML shapes declared under an IE VML namespace:

```html
<html xmlns:v="urn:schemas-microsoft-com:vml">
<style>v\:* { behavior: url(#default#VML); position:absolute; }</style>
```

`drawGraph()` builds a VML path string from each history array:

```js
var path = "m " + maxCount + "," + makeRange(maxValue + offset - array[0], 0, maxValue) + " l ";
```

Temperature graphs can use automatic ranges based on TjMax or manual min/max settings. Load graphs use a 0-100 range. Power graphs use TDP as their graph range.

### Settings Panel

`settings.html` defines a tabbed settings surface with:

- Options tab: zoom, GHz/MHz clock mode, background selection, display toggles, bar selection, update/news notification toggles.
- Colors tab: automatic per-core colors, manual per-core colors, single color mode, and label colors.
- Graphs tab: show/hide graphs, load vs temperature graphing, automatic/manual temperature range, line width, graph selection.
- About tab: author, contact links, credits, and version display.

The UI expects many JavaScript handlers:

```html
<input id="chkGhzClock" type="checkbox" onclick="ghzClockChanged(this.checked);"/>
<select id="multiColorSelect" onchange="colorSelected(this);" >
<input id="chkGraph" type="checkbox" onclick="showGraphChanged(this.checked);"/>
```

Those handlers are provided by `scripts/settings.js`, which also mirrors the setting names used by `scripts/gadget.js`.

### Docking And Undocking

`dockStateChanged()` responds to Sidebar dock state changes. After the first initial event, it uses Sidebar transitions and toggles graph visibility:

```js
if (System.Gadget.docked) {
    System.Gadget.Settings.write("showGraph", false);
}
else {
    System.Gadget.Settings.write("showGraph", true);
}
System.Gadget.endTransition(System.Gadget.TransitionType.morph, timeTransition);
```

This means docking disables graphs and undocking enables them, overwriting the persisted `showGraph` setting.

### Update And News Notifications

`scripts/update.js` creates a singleton-like `Updater` object. It checks:

- `https://updates.alcpu.com/gadget/gadgetver.xml`
- `https://updates.alcpu.com/gadget/gadgetnews.xml`

The request is synchronous:

```js
oRequest.open("GET", sURL, false);
oRequest.timeout = 5000;
oRequest.send(null);
```

The next automatic check is scheduled weekly:

```js
updateTimerId = setTimeout("onTimerCheckUpdates(false)", 86400000 * 7);
```

Update/news details are displayed in `flyout.html` through `System.Gadget.Flyout.document`.

### Windows Interop

The gadget uses several Windows-only APIs:

- `System.Gadget`: Sidebar lifecycle, settings, version, paths, docking, flyouts, transitions.
- `System.Gadget.Settings`: persisted key/value storage.
- `System.Gadget.Flyout`: flyout window display and document access.
- `System.Debug.outputString`: debug output.
- `ActiveXObject("WScript.Shell")`: registry writes/deletes and Task Manager launch.
- `ActiveXObject("Scripting.FileSystemObject")`: optional debug file writing.
- `ActiveXObject("CoreTempReader.Reader")`: Core Temp COM bridge.

Double-clicking the gadget launches Task Manager:

```js
var oShell = new ActiveXObject("WScript.Shell");
oShell.Run("%WINDIR%\\System32\\taskmgr.exe", 1, false);
```

## Technologies & Dependencies

- Windows Sidebar Gadget platform, likely targeting Windows Vista/7 Sidebar with `apiVersion="1.0.0.0"`.
- HTML rendered by the Sidebar host's Internet Explorer engine.
- Legacy JavaScript with global variables, inline event handlers, string-based `setInterval`/`setTimeout`, and IE-specific DOM APIs.
- CSS using IE-era assumptions and fixed pixel dimensions.
- VML for graph rendering, not Canvas or SVG.
- ActiveX and COM/.NET registration through registry keys.
- `.NET Framework 4.x` COM-visible DLL expected at `CoreTempReader.dll`. Version history notes that version 2.9 upgraded DLLs to .NET Framework 4.6.1 for Windows 10 support, while `libhelper.js` registers runtime `v4.0.30319`.
- Third-party Tabber 1.9 for settings tabs.
- Third-party jscolor 1.3.1 for color picking.
- ALCPU HTTPS XML endpoints for updates and news.

No modern frameworks, module systems, package managers, build tooling, or test frameworks are present in this repository.

## Known Limitations/Quirks

- Windows Sidebar Gadgets are discontinued and disabled on supported modern Windows versions due to security risk. Running this gadget requires an unsupported Sidebar/Gadget environment or third-party compatibility layer.
- The gadget requires full trust and performs registry writes/deletes to register a COM class. This can fail under locked-down user accounts, UAC restrictions, antivirus controls, or modern Windows policy.
- `CoreTempReader.dll` is registered dynamically by writing COM registry keys rather than through a normal installer. Failed cleanup can leave stale registry entries.
- `FreeLibrary()` unregisters the COM class on unload, so crashes or forced Sidebar termination may skip cleanup.
- The update/news requests use HTTPS, but legacy Sidebar-compatible hosts or network policy may still block them.
- Update checks are synchronous XHR calls. A slow or blocked network request can freeze the gadget UI during the request.
- The graph layer depends on VML, which is obsolete and IE-specific.
- The layout depends on `style.pixel*` properties and child-node indexes, both fragile outside old IE/Sidebar hosts.
- The docking handler overwrites `showGraph` whenever the gadget is docked or undocked, which can surprise users who explicitly configured graph visibility.
- Vendor logo selection only checks whether `CoreTemp.CPUName` contains `Intel`, `AMD`, or `VIA`.
- SVG vendor assets exist, but `setCpuLogo()` comments out SVG usage and loads PNG files instead.

## Potential Modernization Ideas

- Preserve the current gadget as a legacy Windows Sidebar Gadget for now: keep compatibility with the Sidebar host and verify behavior in a controlled Windows 7/Sidebar-compatible environment.
- Replace the ActiveX/COM bridge with a small local service or native helper that exposes Core Temp-compatible telemetry over localhost, named pipes, or a documented IPC channel.
- Rebuild the UI as a modern web app using standard HTML/CSS/JavaScript with Canvas or SVG graphs instead of VML.
- Create a lightweight desktop wrapper with Electron, Tauri, .NET MAUI, WPF, WinUI 3, or a tray/overlay utility depending on target Windows versions.
- Move settings into structured JSON or platform-native settings storage instead of `System.Gadget.Settings`.
- Use asynchronous fetches for updates/news, or remove built-in network calls and rely on release pages.
- Replace dynamic COM registration with a proper installer if native interop remains necessary.
- Add a minimal automated validation workflow for static files: link/reference checks, missing asset detection, linting of JavaScript/CSS/HTML, and package manifest validation.
- Separate core telemetry, settings, rendering, and update concerns into smaller modules if the code is ported.

## Next Steps

1. Test the current gadget in an isolated VM only, because it uses full trust, ActiveX, registry writes, and network update checks.
2. Verify runtime behavior, especially startup, settings, flyout updates, docking/undocking, TDP/power display, and Task Manager launch.
3. Keep maintenance focused on the legacy gadget rather than a modernization port for now.
4. If modernization is revisited later, define the telemetry API boundary before rewriting the UI.

