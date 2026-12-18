import csv
import io

from fastapi import FastAPI, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import (
    init_db, get_projects, replace_projects
)
from analytics import build_analytics
from ai_service import investigate

app = FastAPI(title="InsightOps AI", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"]
)

init_db()


class QuestionRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)


@app.get("/")
def home():
    return {"message": "InsightOps AI is running"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}


@app.get("/api/dashboard")
def dashboard():
    return build_analytics(get_projects())


@app.get("/api/projects")
def projects():
    return get_projects()


@app.post("/api/investigate")
def ask_ai(body: QuestionRequest):
    return investigate(body.question, get_projects())


@app.post("/api/upload")
async def upload_csv(file: UploadFile):
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(400, "Upload a CSV file.")

    content = await file.read(1_000_001)

    if len(content) > 1_000_000:
        raise HTTPException(400, "Maximum file size is 1 MB.")

    try:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))

        required = {
            "name", "team", "status",
            "days_overdue", "open_tickets", "priority"
        }

        if not required.issubset(set(reader.fieldnames or [])):
            raise ValueError(
                "Required columns: " + ", ".join(sorted(required))
            )

        cleaned = []

        for row in reader:
            name = row["name"].strip()
            team = row["team"].strip()
            status = row["status"].strip()
            priority = row["priority"].strip()
            overdue = int(row["days_overdue"])
            tickets = int(row["open_tickets"])

            if not name or not team:
                raise ValueError("Name and team are required.")

            if status not in ("Delayed", "On Track", "Completed"):
                raise ValueError("Invalid project status.")

            if priority not in ("Low", "Medium", "High"):
                raise ValueError("Invalid priority.")

            if overdue < 0 or tickets < 0:
                raise ValueError("Counts cannot be negative.")

            cleaned.append({
                "name": name[:100],
                "team": team[:100],
                "status": status,
                "days_overdue": overdue,
                "open_tickets": tickets,
                "priority": priority
            })

        if not cleaned:
            raise ValueError("CSV must contain at least one row.")

        if len(cleaned) > 500:
            raise ValueError("Maximum 500 project rows.")

        replace_projects(cleaned)

        return {
            "message": "CSV imported successfully",
            "records": len(cleaned)
        }

    except (ValueError, UnicodeError, csv.Error) as exc:
        raise HTTPException(400, str(exc))