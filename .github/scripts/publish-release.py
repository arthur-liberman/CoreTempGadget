from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Dict, Optional, Set, Tuple
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen


def request(method: str, url: str, token: str, *, data: Optional[bytes] = None, headers: Optional[Dict[str, str]] = None) -> Tuple[int, bytes]:
    request_headers = {
        "Accept": "application/json",
        "Authorization": f"token {token}",
    }
    if headers:
        request_headers.update(headers)

    try:
        with urlopen(Request(url, data=data, headers=request_headers, method=method)) as response:
            return response.status, response.read()
    except HTTPError as error:
        return error.code, error.read()


def json_request(method: str, url: str, token: str, *, payload: Optional[dict] = None, expected: Optional[Set[int]] = None) -> dict:
    data = None
    headers = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers = {"Content-Type": "application/json"}

    status, body = request(method, url, token, data=data, headers=headers)
    if expected is None:
        expected = {200, 201}
    if status not in expected:
        message = body.decode("utf-8", errors="replace")
        raise SystemExit(f"{method} {url} failed with {status}: {message}")
    if not body:
        return {}
    return json.loads(body.decode("utf-8"))


def api_url() -> str:
    configured_api_url = os.environ.get("GITHUB_API_URL")
    if configured_api_url:
        return configured_api_url.rstrip("/")

    server_url = os.environ.get("GITHUB_SERVER_URL", "https://github.com").rstrip("/")
    if server_url == "https://github.com":
        return "https://api.github.com"
    return f"{server_url}/api/v1"


def current_tag() -> str:
    ref_name = os.environ.get("GITHUB_REF_NAME")
    if ref_name:
        return ref_name

    ref = os.environ.get("GITHUB_REF", "")
    prefix = "refs/tags/"
    if ref.startswith(prefix):
        return ref[len(prefix):]
    raise SystemExit("Unable to determine tag name")


def version_from_tag(tag: str) -> str:
    match = re.search(r"\d+(?:\.\d+)+", tag)
    if match:
        return match.group(0)
    return tag.lstrip("vV")


def version_history_entry(version: str) -> Optional[str]:
    history_path = Path("Version history.txt")
    if not history_path.exists():
        return None

    version_header = re.compile(r"^Version\s+(.+?)\s+-\s+.+$")
    lines = history_path.read_text(encoding="utf-8").splitlines()
    start = None
    end = len(lines)

    for index, line in enumerate(lines):
        match = version_header.match(line)
        if not match:
            continue
        if start is None and match.group(1) == version:
            start = index
            continue
        if start is not None:
            end = index
            break

    if start is None:
        return None

    return "\n".join(lines[start:end]).strip()


def release_body(tag: str) -> str:
    history_entry = version_history_entry(version_from_tag(tag))
    if history_entry:
        return history_entry
    return ""


def release_by_tag(base_url: str, repo: str, tag: str, token: str) -> dict:
    encoded_tag = quote(tag, safe="")
    return json_request("GET", f"{base_url}/repos/{repo}/releases/tags/{encoded_tag}", token)


def update_release_body(base_url: str, repo: str, release: dict, body: str, token: str) -> dict:
    if release.get("body") == body:
        return release

    release_id = release["id"]
    return json_request(
        "PATCH",
        f"{base_url}/repos/{repo}/releases/{release_id}",
        token,
        payload={"body": body},
    )


def create_or_get_release(base_url: str, repo: str, tag: str, body: str, token: str) -> dict:
    payload = {
        "tag_name": tag,
        "name": f"Core Temp Gadget {tag}",
        "body": body,
        "draft": False,
        "prerelease": False,
    }

    status, body = request(
        "POST",
        f"{base_url}/repos/{repo}/releases",
        token,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    if status == 201:
        return json.loads(body.decode("utf-8"))
    if status in {409, 422}:
        print(f"Release {tag} already exists; updating asset")
        release = release_by_tag(base_url, repo, tag, token)
        return update_release_body(base_url, repo, release, payload["body"], token)

    message = body.decode("utf-8", errors="replace")
    raise SystemExit(f"POST {base_url}/repos/{repo}/releases failed with {status}: {message}")


def delete_existing_asset(base_url: str, repo: str, release: dict, asset_name: str, token: str) -> None:
    release_id = release["id"]
    assets = json_request("GET", f"{base_url}/repos/{repo}/releases/{release_id}/assets", token)
    for asset in assets:
        if asset.get("name") == asset_name:
            asset_id = asset["id"]
            status, body = request("DELETE", f"{base_url}/repos/{repo}/releases/assets/{asset_id}", token)
            if status not in {200, 202, 204}:
                message = body.decode("utf-8", errors="replace")
                raise SystemExit(f"DELETE release asset failed with {status}: {message}")
            print(f"Deleted existing asset {asset_name}")


def multipart_body(asset_path: Path, boundary: str) -> bytes:
    return b"".join(
        [
            f"--{boundary}\r\n".encode("utf-8"),
            f'Content-Disposition: form-data; name="attachment"; filename="{asset_path.name}"\r\n'.encode("utf-8"),
            b"Content-Type: application/octet-stream\r\n\r\n",
            asset_path.read_bytes(),
            f"\r\n--{boundary}--\r\n".encode("utf-8"),
        ]
    )


def upload_asset(base_url: str, repo: str, release: dict, asset_path: Path, token: str) -> None:
    upload_url = release.get("upload_url")
    if upload_url:
        upload_url = upload_url.split("{", 1)[0]
        data = asset_path.read_bytes()
        headers = {"Content-Type": "application/octet-stream"}
    else:
        upload_url = f"{base_url}/repos/{repo}/releases/{release['id']}/assets"
        boundary = "core-temp-gadget-release-asset"
        data = multipart_body(asset_path, boundary)
        headers = {"Content-Type": f"multipart/form-data; boundary={boundary}"}

    upload_url = f"{upload_url}?name={quote(asset_path.name)}"
    status, body = request(
        "POST",
        upload_url,
        token,
        data=data,
        headers=headers,
    )
    if status not in {200, 201}:
        message = body.decode("utf-8", errors="replace")
        raise SystemExit(f"POST release asset failed with {status}: {message}")
    print(f"Uploaded {asset_path}")


def main() -> None:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        raise SystemExit("GITHUB_TOKEN or GH_TOKEN is required")

    repo = os.environ.get("GITHUB_REPOSITORY")
    if not repo:
        raise SystemExit("GITHUB_REPOSITORY is required")

    artifacts = sorted(Path("dist").glob("CoreTempGadget*.gadget"))
    if len(artifacts) != 1:
        raise SystemExit(f"Expected one gadget artifact, found {len(artifacts)}")

    base_url = api_url()
    tag = current_tag()
    body = release_body(tag)
    release = create_or_get_release(base_url, repo, tag, body, token)
    delete_existing_asset(base_url, repo, release, artifacts[0].name, token)
    upload_asset(base_url, repo, release, artifacts[0], token)


if __name__ == "__main__":
    main()
