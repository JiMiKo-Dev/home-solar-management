from typing import Protocol, TypedDict


class ExtractionField(TypedDict):
    value: str
    confidence: float
    source_text: str


class BillExtractionProvider(Protocol):
    def extract(self, document_id: str) -> dict[str, ExtractionField]: ...

