from .base import ExtractionField


class MockProvider:
    def extract(self, document_id: str) -> dict[str, ExtractionField]:
        del document_id
        return {
            "account_name": {
                "value": "Mock Homeowner",
                "confidence": 0.98,
                "source_text": "Mock Homeowner",
            },
            "energy_kwh": {
                "value": "425",
                "confidence": 0.95,
                "source_text": "425 kWh",
            },
        }

