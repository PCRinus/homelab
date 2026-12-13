#!/usr/bin/env python3
"""Stage a reviewed, authorised Romanian EPUB for Calibre-Web Automated."""

import argparse
import fcntl
import hashlib
import os
from pathlib import Path
import shutil
import tempfile
import xml.etree.ElementTree as ET
import zlib
from zipfile import BadZipFile, ZipFile

OPF = "{http://www.idpf.org/2007/opf}"
DC = "{http://purl.org/dc/elements/1.1/}"
CONTAINER = "{urn:oasis:names:tc:opendocument:xmlns:container}"
MAX_UNCOMPRESSED_BYTES = 512 * 1024 * 1024
ROMANIAN = {"ro", "ro-ro", "ro-md", "ron", "rum"}


def read_metadata(archive, name):
    try:
        entry = archive.getinfo(name)
    except KeyError as exc:
        raise ValueError(f"missing required EPUB entry: {name}") from exc
    if entry.file_size > 4 * 1024 * 1024:
        raise ValueError(f"oversized metadata entry: {name}")
    return archive.read(entry)


def validate(archive):
    names = archive.namelist()
    if len(set(names)) != len(names):
        raise ValueError("ambiguous EPUB with duplicate entries")
    if sum(entry.file_size for entry in archive.infolist()) > MAX_UNCOMPRESSED_BYTES:
        raise ValueError("EPUB exceeds the 512 MiB uncompressed size limit")
    if "META-INF/encryption.xml" in names or any(i.flag_bits & 1 for i in archive.infolist()):
        raise ValueError("encryption declared, use the authorised reading app")
    if read_metadata(archive, "mimetype") != b"application/epub+zip":
        raise ValueError("expected an EPUB")

    container = ET.fromstring(read_metadata(archive, "META-INF/container.xml"))
    roots = container.findall(f"{CONTAINER}rootfiles/{CONTAINER}rootfile")
    if len(roots) != 1:
        raise ValueError("expected one EPUB rendition")
    package_path = roots[0].get("full-path")
    if not package_path:
        raise ValueError("missing rootfile full-path in META-INF/container.xml")
    package = ET.fromstring(read_metadata(archive, package_path))
    metadata = package.find(f"{OPF}metadata")
    if metadata is None or package.tag != f"{OPF}package":
        raise ValueError("missing EPUB metadata")
    languages = {(el.text or "").strip().lower() for el in metadata.findall(f"{DC}language")}
    if not languages or not languages <= ROMANIAN:
        raise ValueError(f"expected only Romanian, found {sorted(languages)}")
    if any(
        (el.get("property") == "rendition:layout" and (el.text or "").strip() == "pre-paginated")
        or (el.get("name") == "fixed-layout" and el.get("content", "").lower() == "true")
        or "rendition:layout-pre-paginated" in el.get("properties", "").split()
        for el in package.iter()
    ):
        raise ValueError("fixed-layout EPUB, find a reflowable edition")
    title = metadata.findtext(f"{DC}title", "").strip()
    if not title or package.find(f"{OPF}spine/{OPF}itemref") is None:
        raise ValueError("missing title or reading order")
    # Check chapter and resource CRCs before recording a submission.
    corrupt = archive.testzip()
    if corrupt is not None:
        raise ValueError(f"corrupt EPUB entry: {corrupt}")
    return title


def stage(source, root, retry=False):
    if source.suffix.lower() != ".epub" or not source.is_file():
        raise ValueError("supply a completed .epub file")
    if source.name.startswith("."):
        raise ValueError("rename the hidden file before importing")
    # Validate exactly the bytes that will be imported. CWA consumes the copy.
    # Rename on the same filesystem so its watcher never sees a partial file.
    with tempfile.TemporaryDirectory(dir=root) as work:
        copy = Path(work) / source.name
        shutil.copyfile(source, copy)
        copy.chmod(0o600)
        with ZipFile(copy) as archive:
            title = validate(archive)
        with copy.open("rb") as stream:
            checksum = hashlib.file_digest(stream, "sha256").hexdigest()
        receipts = root / "submitted"
        receipts.mkdir(mode=0o700, exist_ok=True)
        receipt = receipts / checksum
        target = root / "ingest" / source.name
        # Record submission, not success. CWA consumes the copy asynchronously.
        with (receipts / ".lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if target.exists():
                raise ValueError(f"already queued: {target.name}")
            previous = receipt.exists()
            if previous and not retry:
                raise ValueError(f"{checksum} already submitted, check CWA before --retry")
            receipt.touch(mode=0o600)
            try:
                copy.rename(target)
            except OSError:
                if not previous:
                    receipt.unlink()
                raise
    return title


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("epub", type=Path)
    parser.add_argument("--retry", action="store_true", help="resubmit a previously failed import")
    args = parser.parse_args()
    if not os.environ.get("DOCKER_DATA"):
        parser.error("set DOCKER_DATA first")
    try:
        book = stage(args.epub, Path(os.environ["DOCKER_DATA"]) / "ebooks", args.retry)
    except (
        OSError, ValueError, BadZipFile, ET.ParseError, NotImplementedError, zlib.error, EOFError
    ) as exc:
        parser.error(f"not queued: {exc}")
    print(f"Queued {book!r}. Verify the edition in CWA before delivery.")
