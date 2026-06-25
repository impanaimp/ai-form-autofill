from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import json
import fitz
import re

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Backend is running"}

def find_value(label, text):
    label_lower = label.lower()

    if "email" in label_lower:
        match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
        return match.group(0) if match else ""

    if "phone" in label_lower or "mobile" in label_lower:
        match = re.search(r"(\+91[\s-]?)?[6-9]\d{9}", text)
        return match.group(0) if match else ""

    if "experience" in label_lower or "years" in label_lower:
        match = re.search(r"(\d+)\+?\s*(years|year|yrs|yr)", text, re.IGNORECASE)
        return match.group(1) if match else ""

    if "skill" in label_lower:
        skills = ["Python", "Java", "React", "SQL", "HTML", "CSS", "JavaScript", "Node", "Django", "FastAPI", "Machine Learning"]
        found = [skill for skill in skills if skill.lower() in text.lower()]
        return ", ".join(found)

    if "name" in label_lower or "candidate" in label_lower:
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        return lines[0] if lines else ""

    return ""

@app.post("/extract")
async def extract_data(file: UploadFile = File(...), schema: str = Form(...)):
    form_schema = json.loads(schema)

    if file.content_type != "application/pdf":
        return {"error": "Only PDF supported for now"}

    file_bytes = await file.read()
    doc = fitz.open(stream=file_bytes, filetype="pdf")

    document_text = ""
    for page in doc:
        document_text += page.get_text()

    result = {}

    for field in form_schema:
        label = field.get("label", "")
        value = find_value(label, document_text)

        result[label] = {
            "value": value,
            "confidence": "High" if value else "Low"
        }

    return result