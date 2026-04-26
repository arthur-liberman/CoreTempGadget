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

    excluded_dirs = {".git", ".github", ".gitea", "docs", "dist"}
    excluded_files = {".gitignore"}

    def should_package(path: Path) -> bool:
        relative = path.relative_to(root)
        if path.name in excluded_files:
            return False
        return not any(part in excluded_dirs for part in relative.parts)

    package_files = sorted(
        path for path in root.rglob("*")
        if path.is_file() and should_package(path)
    )

    with ZipFile(gadget_path, "w", ZIP_DEFLATED) as gadget_zip:
        for path in package_files:
            gadget_zip.write(path, path.relative_to(root).as_posix())

    print(f"Created {gadget_path}")
    print(f"Packaged {len(package_files)} files")


if __name__ == "__main__":
    main()
