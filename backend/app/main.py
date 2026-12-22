from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

app = FastAPI(title="Smart-Waste-Classification-AI API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_PIXELS = 25_000_000


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/predict")
async def predict(file: UploadFile = File(...)) -> dict[str, object]:
    try:
        if file.content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=415,
                detail="Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP.",
            )

        content = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail="Ảnh vượt quá giới hạn 10 MB.",
            )
        if not content:
            raise HTTPException(status_code=400, detail="File ảnh rỗng.")

        with Image.open(BytesIO(content)) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="Kích thước pixel của ảnh vượt quá giới hạn cho phép.",
                )
            image.verify()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(status_code=400, detail="Không đọc được nội dung ảnh.")
    finally:
        await file.close()

    return {
        "label": "Recyclable",
        "confidence": 92.4,
        "suggestion": (
            "Kiểm tra ký hiệu vật liệu và làm sạch sơ trước khi phân loại "
            "theo hướng dẫn tại địa phương."
        ),
        "is_mock": True,
    }
