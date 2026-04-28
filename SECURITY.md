# Security Policy

Core Temp Gadget is legacy Windows Sidebar Gadget software. Windows Sidebar
Gadgets run with high trust, and this gadget uses ActiveX, COM registration,
registry writes, local file access, process launching, and network update/news
checks.

## Supported Use

Use this project only in a trusted legacy Sidebar-compatible environment. For
testing or development, prefer an isolated virtual machine.

## Reporting Issues

Report security-sensitive issues privately to the project maintainer before
public disclosure by emailing `arthur_liberman@hotmail.com` with the subject
`Core Temp Gadget Security`. For non-sensitive bugs, use the public issue
tracker or Core Temp support forum.

## Update And News Feeds

The gadget reads update and news XML from ALCPU-hosted HTTPS endpoints and uses
that data inside the gadget UI. Because the Sidebar host is full-trust, those
feeds must be treated as trusted maintainer-controlled input. A compromised feed
or compromised maintainer host could affect users who enable update/news checks.

Forks that cannot control or trust those feeds should disable update/news checks
or point them at infrastructure they control.
