import os
import re

from psycopg.conninfo import conninfo_to_dict

names = []
lines = []
for key, value in sorted(os.environ.items()):
    if not key.startswith("PGSERVICE_") or not value:
        continue
    name = key[len("PGSERVICE_"):].lower()
    if not re.fullmatch(r"[a-z0-9_]+", name):
        continue
    names.append(name)
    lines.append(f"[{name}]")
    lines.extend(f"{k}={v}" for k, v in conninfo_to_dict(value).items())
path = os.environ["PGSERVICEFILE"]
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w") as f:
    f.write("\n".join(lines) + "\n")
print(repr(names))
