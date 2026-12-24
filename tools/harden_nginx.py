#!/usr/bin/env python3
"""Harden a single active parsa-apps.ir TLS virtual host; fail closed on ambiguity.

Runs as root on Ferdowsi. Dry-run by default; --apply changes only the
identified virtual host, backs it up and runs nginx -t before reload.
No secrets are printed. Supabase/account-specific headers are preserved.
"""
import argparse
import datetime
import os
import pathlib
import re
import stat
import subprocess
import tempfile

DOMAIN = "parsa-apps.ir"
MARKER = "# PARSA_APPS_SECURITY_V1"
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: https://trustseal.enamad.ir; connect-src 'self'; "
       "font-src 'self'; media-src 'self'; worker-src 'self'; "
       "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
HEADERS = {
    "Strict-Transport-Security": "max-age=31536000",
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), usb=()",
}
# Header names safe outside static HTML too. Never replace existing
# per-location CSP or Referrer-Policy (account path uses stricter values).
COMMON = tuple(k for k in HEADERS if k not in ("Content-Security-Policy", "Referrer-Policy"))
DENY = [
    "= /assets/gmailmyket.pdf", "= /assets/indeeeewx.txt",
    "= /icons/Screenshot_20260814_055820_com.vivaldi.browser_edit_234120441805219.jpg",
    "^~ /tools/", "= /.git", "^~ /.git/", "= /.env", "= /.env.backup",
]

# Nginx token scanner preserving source offsets, ignoring comments. It treats
# quoted strings (including regex braces) as a single token.
TOK = re.compile(r"""(?P<skip>\s+|\#[^\n]*)|(?P<quoted>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?P<pun>[{};])|(?P<bare>(?:\\.|\$\{[^}]+\}|[^\s{};#"'\\])+)""")

def tokens(s):
    out = []
    pos = 0
    while pos < len(s):
        m = TOK.match(s, pos)
        if not m:
            raise ValueError(f"Unrecognized nginx syntax at offset {pos}")
        if m.lastgroup != "skip":
            out.append((m.group(), m.start(), m.end()))
        pos = m.end()
    return out

def unquote(s):
    return s[1:-1] if len(s) >= 2 and s[0] in "\"'" and s[-1] == s[0] else s

class Block:
    def __init__(self, names=(), opening=None, closing=None):
        self.names = tuple(names)
        self.opening = opening
        self.closing = closing
        self.directives = []
        self.children = []

def parse(s):
    top = Block()
    stack = [top]
    pending = []
    for value, start, end in tokens(s):
        if value == "{":
            if not pending:
                raise ValueError("Unnamed block")
            child = Block(pending, end)
            stack[-1].children.append(child)
            stack.append(child)
            pending = []
        elif value == "}":
            if pending or len(stack) == 1:
                raise ValueError("Unbalanced nginx block")
            stack[-1].closing = start
            stack.pop()
        elif value == ";":
            if not pending:
                raise ValueError("Empty directive")
            stack[-1].directives.append(tuple(pending))
            pending = []
        else:
            pending.append(unquote(value))
    if pending or len(stack) != 1:
        raise ValueError("Incomplete nginx directive")
    return top

def servers(block):
    for child in block.children:
        if child.names == ("server",):
            yield child
        yield from servers(child)

def exact_host(block):
    return any(d[0] == "server_name" and DOMAIN in d[1:] for d in block.directives)

def tls(block):
    return any(d[0] == "listen" and any(re.search(r"(?:^|:)443$", x) for x in d[1:]) for d in block.directives)

def command(*args, check=True):
    return subprocess.run(args, text=True, capture_output=True, check=check)

def locate():
    # nginx -T contains sensitive config; inspect in memory and never print it.
    dump = command("nginx", "-T").stdout
    filenames = re.findall(r"^# configuration file (.+):$", dump, re.M)
    candidates = []
    skipped = 0
    for name in set(filenames):
        p = pathlib.Path(name).resolve()
        if not p.is_file():
            continue
        try:
            s = p.read_text()
            if "server_name" not in s or DOMAIN not in s:
                continue
            candidates.extend((p, b, s) for b in servers(parse(s)) if exact_host(b) and tls(b))
        except (OSError, UnicodeError, ValueError):
            skipped += 1
    # The same file can appear via symlinks. Deduplicate identical path/offset.
    unique = {(p, b.opening): (p, b, s) for p, b, s in candidates}
    if skipped or len(unique) != 1:
        raise RuntimeError(f"Expected one unambiguous active TLS server for {DOMAIN}; found {len(unique)}; parse failures {skipped}. No files changed.")
    return next(iter(unique.values()))

def existing_headers(block):
    return {d[1].lower() for d in block.directives if len(d) >= 3 and d[0] == "add_header"}

def headers_for(block, names, indent):
    present = existing_headers(block)
    return "".join(f'{indent}add_header {k} "{HEADERS[k]}" always;\n'
                   for k in names if k.lower() not in present)

def edit(s, server):
    if MARKER in s[server.opening:server.closing]:
        return s, 0
    existing = {tuple(b.names[1:]) for b in server.children if b.names and b.names[0] == "location"}
    # Exact-path/prefix locations don't affect downloads, trustseal or auth.
    deny = "".join(f"    location {rule} {{ return 404; }}\n" for rule in DENY
                   if tuple(rule.split()) not in existing)
    server_add = headers_for(server, HEADERS, "    ")
    edits = [(server.opening, "\n    " + MARKER + "\n" + server_add + deny)]
    # nginx < 1.29 inherits add_header only if child has no add_header of its
    # own. Preserve every present value, and supply missed common headers.
    # Avoid overriding existing account/API CSP/referrer policy or includes.
    def walk(b, ancestor_location=()):
        count = 0
        for child in b.children:
            loc = child.names if child.names and child.names[0] == "location" else ancestor_location
            if existing_headers(child):
                path = " ".join(loc)
                is_account_api = any(x in path for x in ("/nichmarket-account", "/nichmarket-api", "/account", "/auth", "/api/"))
                add = headers_for(child, COMMON if is_account_api else HEADERS, "        ")
                if add:
                    edits.append((child.opening, "\n        # PARSA_APPS_SECURITY_V1 INHERITANCE\n" + add))
                    count += 1
            count += walk(child, loc)
        return count
    walk(server)
    for offset, insertion in sorted(edits, reverse=True):
        s = s[:offset] + insertion + s[offset:]
    return s, len(edits)

def write_atomic(path, data, original_stat):
    fd, temp = tempfile.mkstemp(prefix=".parsa-nginx-", dir=path.parent)
    try:
        with os.fdopen(fd, "w") as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
        os.chmod(temp, stat.S_IMODE(original_stat.st_mode))
        os.chown(temp, original_stat.st_uid, original_stat.st_gid)
        os.replace(temp, path)
    except BaseException:
        try:
            os.unlink(temp)
        except FileNotFoundError:
            pass
        raise

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    if os.geteuid() != 0:
        raise SystemExit("Run with sudo.")
    path, server, original = locate()
    new, edits = edit(original, server)
    print(f"TLS site config: {path}")
    if not edits:
        print("Security marker already exists; no files changed.")
        return
    print(f"Planned changes: {edits} block(s), six protective headers, exact-path denials.")
    if not args.apply:
        print("Dry-run only. No files changed.")
        return
    command("nginx", "-t")
    st = path.stat()
    backup_dir = pathlib.Path("/var/backups/parsa-nginx")
    backup_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    backup = backup_dir / (path.name + "." + datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f") + ".bak")
    with backup.open("x") as f:
        os.chmod(backup, 0o600)
        f.write(original)
    print(f"Private backup: {backup}")
    if path.read_text() != original:
        raise RuntimeError("Configuration changed concurrently; stopped.")
    write_atomic(path, new, st)
    try:
        result = command("nginx", "-t", check=False)
        if result.returncode:
            raise RuntimeError("nginx -t rejected candidate")
        result = command("systemctl", "reload", "nginx", check=False)
        if result.returncode:
            raise RuntimeError("nginx reload failed")
        print("NGINX SECURITY CONFIG TEST AND RELOAD OK")
    except BaseException:
        write_atomic(path, original, st)
        if command("nginx", "-t", check=False).returncode == 0:
            command("systemctl", "reload", "nginx", check=False)
        raise SystemExit("Hardening failed; original config restored. Inspect nginx -t locally.")

if __name__ == "__main__":
    main()
