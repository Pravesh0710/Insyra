import os
import shutil
from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from server.profiler import generate_profile_report
from server.cleaner import clean_dataset

app = FastAPI(
    title="Insyra API",
    description="Business Data Automation & Intelligence Engine",
    version="1.0.0"
)

# allow frontend to talk to backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """Return JSON 500 with CORS headers so browsers see the error instead of Failed to fetch."""
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
        headers={"Access-Control-Allow-Origin": "*"},
    )

# Simple test route
@app.get("/")
def home():
    return {"message": "Insyra API is running!"}

# Upload fike route (save to upload folder)
@app.post("/upload")
def upload_file(file: UploadFile = File(...)):
    os.makedirs("uploads", exist_ok=True)
    safe_name = os.path.basename(file.filename or "")
    if not safe_name:
        raise HTTPException(status_code=400, detail="Invalid filename")
    file_path = os.path.join("uploads", safe_name)
    ext = os.path.splitext(file_path)[1].lower()
    if ext in [".csv",".xls", ".xlsx"]:
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        return {"message": "File uploaded!", "filename": safe_name}
    else:
        raise HTTPException(
        status_code=400,
        detail="Unsupported file format"
        )
# Profile file route (returns profiler JSON)
@app.get("/profile/{filename}")
def get_profile(filename: str):
    safe_name = os.path.basename(filename)
    file_path = os.path.join("uploads", safe_name)
    if not os.path.exists(file_path):
        return {"error": "File not found"}
    report = generate_profile_report(file_path)
    return report

# Clean file route (cleans and saves to 'cleaned files')
@app.post("/clean/{filename}")
def clean_file(filename: str):
    safe_name = os.path.basename(filename)
    file_path = os.path.join("uploads", safe_name)
    if not os.path.exists(file_path):
        return {"error": "File not found"}
    result = clean_dataset(file_path, output_dir="cleaned files")
    if result is None:
        raise HTTPException(status_code=500, detail="Failed to load or clean dataset")
    return {"message": "File cleaned!", "result": result}
