from fastapi import FastAPI

app = FastAPI(
    title="Home Solar OCR Worker",
    description="Provider-based mock/OCR extraction worker",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"service": "ocr-worker", "status": "ok"}

