"""Bounded, read-only preview of a file on its executor."""
import base64
import hashlib
import json
import os
import stat
import sys
from pathlib import Path

TEXT_LIMIT = 384 * 1024
BINARY_LIMIT = 5 * 1024 * 1024


def read_preview(root, path, binary):
    root = Path(root).resolve(strict=True)
    path = Path(path).resolve(strict=True)
    if root not in path.parents or not path.is_file():
        raise ValueError("File is outside the preview folder or no longer exists.")
    limit = BINARY_LIMIT if binary else TEXT_LIMIT
    flags = os.O_RDONLY | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0)
    with os.fdopen(os.open(path, flags), "rb") as stream:
        if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
            raise ValueError("Only regular files can be previewed.")
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise ValueError("File exceeds the preview size limit.")
    if binary:
        return {"base64": base64.b64encode(data).decode("ascii"),
                "sha": hashlib.sha256(data).hexdigest()}
    if b"\0" in data:
        raise ValueError("This file does not contain UTF-8 text.")
    return {"text": data.decode("utf-8-sig")}


if __name__ == "__main__":
    try:
        print(json.dumps(read_preview(sys.argv[1], sys.argv[2], sys.argv[3] == "binary"),
                         ensure_ascii=False))
    except UnicodeError:
        print(json.dumps({"error": "This file does not contain UTF-8 text."}))
    except (OSError, ValueError):
        print(json.dumps({"error": "File is unavailable inside the preview folder or exceeds the size limit."}))
