from app.db.connection import engine
from sqlalchemy import text

tables = [
    "request_epp",
    "request_items",
    "request_tracking",
    "request_vehicles",
    "request_tools",
    "integrated_requests",
    "ledger_entries"
]

with engine.connect() as conn:
    conn.execute(text("SET FOREIGN_KEY_CHECKS = 0;"))
    for table in tables:
        print(f"Dropping {table}...")
        conn.execute(text(f"DROP TABLE IF EXISTS {table}"))
    conn.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
    conn.commit()
print("Done.")
