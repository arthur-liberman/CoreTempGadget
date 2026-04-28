from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET


def main() -> None:
    root = Path.cwd()
    dist = root / "dist"
    dist.mkdir(exist_ok=True)

    version = ET.parse(root / "gadget.xml").getroot().findtext("version")
    if not version:
        raise SystemExit("Unable to read gadget version from gadget.xml")

    gadget_name = f"CoreTempGadget{version}.gadget"
    gadget_path = dist / gadget_name

    package_files = {
        "COPYING",
        "COPYING.LESSER",
        "CoreTempReader.dll",
        "GetCoreTempInfoNET.dll",
        "LICENSE",
        "License.txt",
        "README.md",
        "SECURITY.md",
        "SystemInfo.dll",
        "THIRD_PARTY_NOTICES.md",
        "Version history.txt",
        "flyout.css",
        "flyout.html",
        "gadget.css",
        "gadget.html",
        "gadget.xml",
        "settings.css",
        "settings.html",
        "tabs.css",
    }
    package_dirs = {"images", "scripts"}

    def should_package(path: Path) -> bool:
        relative = path.relative_to(root)
        if len(relative.parts) == 1:
            return relative.as_posix() in package_files
        return relative.parts[0] in package_dirs

    files_to_package = sorted(
        path for path in root.rglob("*")
        if path.is_file() and should_package(path)
    )

    with ZipFile(gadget_path, "w", ZIP_DEFLATED) as gadget_zip:
        for path in files_to_package:
            gadget_zip.write(path, path.relative_to(root).as_posix())

    print(f"Created {gadget_path}")
    print(f"Packaged {len(files_to_package)} files")


if __name__ == "__main__":
    main()
