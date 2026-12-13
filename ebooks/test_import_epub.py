"""Offline regression tests for the handoff to CWA."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import BadZipFile, ZipFile

from import_epub import stage


class ImportTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.source = self.root / "Povești.epub"
        self.ingest = self.root / "ingest"
        self.ingest.mkdir()

    def write_book(self, *languages, layout="", encrypted=False):
        with ZipFile(self.source, "w") as archive:
            archive.writestr("mimetype", "application/epub+zip")
            archive.writestr("META-INF/container.xml", """
                <container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>
                <rootfile full-path="Book/content.opf"/></rootfiles></container>""")
            tags = "".join(f"<dc:language>{code}</dc:language>" for code in languages)
            archive.writestr("Book/content.opf", f"""
                <package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">
                <metadata><dc:title>Povești</dc:title>{tags}{layout}</metadata>
                <spine><itemref idref="chapter"/></spine></package>""")
            if encrypted:
                archive.writestr("META-INF/encryption.xml", "<encryption/>")

    def test_only_a_copy_is_queued(self):
        for language in ("ro", "ro-RO", "ro-MD", "ron", "rum"):
            with self.subTest(language=language):
                self.write_book(language)
                original = self.source.read_bytes()
                self.assertEqual(stage(self.source, self.root), "Povești")
                queued = self.ingest / self.source.name
                self.assertEqual(queued.read_bytes(), original)
                queued.unlink()
                self.assertEqual(self.source.read_bytes(), original)

    def test_repeated_bytes_even_with_a_new_name(self):
        self.write_book("ro")
        stage(self.source, self.root)
        (self.ingest / self.source.name).unlink()
        renamed = self.source.rename(self.root / "different.epub")
        with self.assertRaisesRegex(ValueError, "already submitted"):
            stage(renamed, self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])
        stage(renamed, self.root, retry=True)
        self.assertTrue((self.ingest / renamed.name).is_file())

    def test_failed_handoff_does_not_count_as_submitted(self):
        self.write_book("ro")
        self.ingest.rmdir()
        with self.assertRaises(FileNotFoundError):
            stage(self.source, self.root)
        self.ingest.mkdir()
        stage(self.source, self.root)
        self.assertTrue((self.ingest / self.source.name).exists())

    def test_queued_file_is_never_replaced(self):
        queued = self.ingest / self.source.name
        queued.write_bytes(b"pending")
        self.write_book("ro")
        with self.assertRaises(ValueError):
            stage(self.source, self.root)
        self.assertEqual(queued.read_bytes(), b"pending")

    def test_uncertain_or_wrong_language(self):
        for languages in ((), ("",), ("en",), ("rom",), ("ro", "en"), ("ro-unknown",)):
            with self.subTest(languages=languages):
                self.write_book(*languages)
                with self.assertRaisesRegex(ValueError, "Romanian"):
                    stage(self.source, self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])

    def test_missing_metadata_identifies_the_entry(self):
        self.write_book("ro")
        with ZipFile(self.source) as archive:
            entries = {name: archive.read(name) for name in archive.namelist()}
        for missing in ("mimetype", "META-INF/container.xml", "Book/content.opf"):
            with self.subTest(missing=missing):
                with ZipFile(self.source, "w") as archive:
                    for name, data in entries.items():
                        if name != missing:
                            archive.writestr(name, data)
                with self.assertRaises(ValueError) as error:
                    stage(self.source, self.root)
                self.assertEqual(str(error.exception), f"missing required EPUB entry: {missing}")
        self.assertEqual(list(self.ingest.iterdir()), [])

    def test_missing_package_path(self):
        with ZipFile(self.source, "w") as archive:
            archive.writestr("mimetype", "application/epub+zip")
            archive.writestr("META-INF/container.xml", """
                <container xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
                <rootfiles><rootfile/></rootfiles></container>""")
        with self.assertRaisesRegex(ValueError, "missing rootfile full-path"):
            stage(self.source, self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])

    def test_corrupt_chapter_is_rejected_before_submission(self):
        self.write_book("ro")
        with ZipFile(self.source, "a") as archive:
            archive.writestr("Book/chapter.xhtml", b"<p>Chapter data</p>")
        # Change the stored chapter without updating the ZIP checksum.
        original = self.source.read_bytes()
        self.source.write_bytes(original.replace(b"Chapter data", b"Chapter fail"))
        with self.assertRaisesRegex(ValueError, "corrupt EPUB entry: Book/chapter.xhtml"):
            stage(self.source, self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])
        self.assertFalse((self.root / "submitted").exists())

    def test_uncompressed_size_checked_before_reading_contents(self):
        self.write_book("ro")
        with patch("import_epub.MAX_UNCOMPRESSED_BYTES", 32):
            with self.assertRaisesRegex(ValueError, "uncompressed size"):
                stage(self.source, self.root)

    def test_hidden_file_is_not_queued(self):
        self.write_book("ro")
        with self.assertRaisesRegex(ValueError, "hidden file"):
            stage(self.source.rename(self.root / ".book.epub"), self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])

    def test_unsupported_files_do_not_reach_ingest(self):
        self.write_book("ro", encrypted=True)
        with self.assertRaisesRegex(ValueError, "encryption"):
            stage(self.source, self.root)
        self.write_book("ro", layout='<meta property="rendition:layout">pre-paginated</meta>')
        with self.assertRaisesRegex(ValueError, "fixed-layout"):
            stage(self.source, self.root)
        self.write_book("ro", layout='<meta name="fixed-layout" content="true"/>')
        with self.assertRaisesRegex(ValueError, "fixed-layout"):
            stage(self.source, self.root)
        self.source.write_bytes(b"not a zip")
        with self.assertRaises(BadZipFile):
            stage(self.source, self.root)
        self.assertEqual(list(self.ingest.iterdir()), [])
