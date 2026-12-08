"""Extract clean text from teacher lesson files (.pdf, .docx, .txt, .md)."""
from __future__ import annotations

import io
import zipfile
from pathlib import Path
from xml.etree import ElementTree

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_EXTRACTED_CHARS = 48000
MAX_PDF_PAGES = 40


def extract_document_text(file_path: str) -> dict:
    """Read a local lesson file and return structured text metadata."""
    path = Path(file_path).expanduser().resolve()
    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"File not found: {file_path}")

    raw = path.read_bytes()
    if not raw:
        raise ValueError("File is empty.")
    if len(raw) > MAX_FILE_BYTES:
        raise ValueError("File exceeds 10 MB limit.")

    suffix = path.suffix.lower()
    page_count = 1

    if suffix in {".txt", ".md", ".csv", ".json"}:
        text = raw.decode("utf-8-sig", errors="replace")
    elif suffix == ".docx":
        text = _extract_docx(raw)
    elif suffix == ".pdf":
        text, page_count = _extract_pdf(raw)
    else:
        raise ValueError(
            f"Unsupported file type '{suffix}'. Supported formats: .pdf, .docx, .txt, .md"
        )

    cleaned = "\n".join(line.rstrip() for line in text.splitlines()).strip()
    if not cleaned:
        raise ValueError("No readable text found in document.")

    truncated = False
    if len(cleaned) > MAX_EXTRACTED_CHARS:
        cleaned = cleaned[:MAX_EXTRACTED_CHARS]
        truncated = True

    return {
        "file_name": path.name,
        "file_type": suffix.lstrip("."),
        "page_count": page_count,
        "char_count": len(cleaned),
        "truncated": truncated,
        "text": cleaned,
    }


def _extract_docx(raw: bytes) -> str:
    try:
        import docx  # python-docx if available

        doc = docx.Document(io.BytesIO(raw))
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return "\n".join(parts)
    except ImportError:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entry = archive.getinfo("word/document.xml")
            if entry.file_size > MAX_FILE_BYTES:
                raise ValueError("DOCX XML is too large after decompression.")
            root = ElementTree.fromstring(archive.read(entry))
            ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
            return "\n".join("".join(p.itertext()) for p in root.iter(ns + "p"))


def _extract_pdf(raw: bytes) -> tuple[str, int]:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(raw))
    if reader.is_encrypted:
        raise ValueError("PDF is encrypted. Please provide an unlocked PDF.")
    if len(reader.pages) > MAX_PDF_PAGES:
        raise ValueError(f"PDF has {len(reader.pages)} pages (max {MAX_PDF_PAGES}).")

    chunks = []
    for idx, page in enumerate(reader.pages, start=1):
        chunk = (page.extract_text() or "").strip()
        if chunk:
            chunks.append(f"--- Page {idx} ---\n{chunk}")
    if not chunks:
        raise ValueError(
            "PDF contains no extractable text (likely scanned images). "
            "Send the page images directly to the agent instead."
        )
    return "\n\n".join(chunks), len(reader.pages)
