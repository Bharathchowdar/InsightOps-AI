import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("insightops.db")

SAMPLE_PROJECTS = [
    ("Customer Portal", "Engineering", "Delayed", 12, 8, "High"),
    ("Payment API", "Engineering", "On Track", 0, 2, "Low"),
    ("Mobile App", "Engineering", "Delayed", 7, 5, "High"),
    ("Data Migration", "Data", "Delayed", 15, 9, "High"),
    ("Sales Dashboard", "Data", "On Track", 0, 1, "Low"),
    ("ETL Pipeline", "Data", "Delayed", 4, 4, "Medium"),
    ("Payroll System", "Operations", "On Track", 0, 2, "Low"),
    ("Inventory System", "Operations", "Delayed", 10, 7, "High"),
    ("CRM Automation", "Operations", "On Track", 0, 3, "Medium"),
    ("QA Automation", "Testing", "Delayed", 6, 8, "High"),
    ("Regression Suite", "Testing", "Delayed", 3, 6, "Medium"),
    ("Release Validation", "Testing", "On Track", 0, 2, "Low"),
]


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                team TEXT NOT NULL,
                status TEXT NOT NULL,
                days_overdue INTEGER NOT NULL DEFAULT 0,
                open_tickets INTEGER NOT NULL DEFAULT 0,
                priority TEXT NOT NULL
            )
        """)

        count = conn.execute(
            "SELECT COUNT(*) FROM projects"
        ).fetchone()[0]

        if count == 0:
            conn.executemany("""
                INSERT INTO projects
                (name, team, status, days_overdue,
                 open_tickets, priority)
                VALUES (?, ?, ?, ?, ?, ?)
            """, SAMPLE_PROJECTS)


def get_projects():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM projects ORDER BY id"
        ).fetchall()
        return [dict(row) for row in rows]


def replace_projects(projects):
    with get_connection() as conn:
        conn.execute("DELETE FROM projects")
        conn.executemany("""
            INSERT INTO projects
            (name, team, status, days_overdue,
             open_tickets, priority)
            VALUES (?, ?, ?, ?, ?, ?)
        """, [
            (
                p["name"], p["team"], p["status"],
                p["days_overdue"], p["open_tickets"],
                p["priority"]
            )
            for p in projects
        ])