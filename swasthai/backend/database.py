"""
Database module – pure in-memory store (no MongoDB needed for demo).
"""
from datetime import datetime, timezone
from passlib.context import CryptContext
from bson import ObjectId

# Use sha256_crypt – works everywhere without bcrypt version issues
pwd_ctx = CryptContext(schemes=["sha256_crypt"], deprecated="auto")


class InMemoryCollection:
    """Async-compatible in-memory collection mimicking MongoDB motor API."""

    def __init__(self):
        self._data = {}

    async def find_one(self, query: dict):
        for doc in self._data.values():
            if self._matches(doc, query):
                return dict(doc)
        return None

    async def insert_one(self, doc: dict):
        doc = dict(doc)
        new_id = ObjectId()
        doc["_id"] = str(new_id)   # Store as string for easy comparison
        self._data[doc["_id"]] = doc
        return type("Result", (), {"inserted_id": doc["_id"]})()

    async def insert_many(self, docs: list):
        ids = []
        for doc in docs:
            result = await self.insert_one(doc)
            ids.append(result.inserted_id)
        return type("Result", (), {"inserted_ids": ids})()

    async def update_one(self, query: dict, update: dict):
        for key, doc in self._data.items():
            if self._matches(doc, query):
                if "$set" in update:
                    self._data[key].update(update["$set"])
                if "$push" in update:
                    for field, val in update["$push"].items():
                        self._data[key].setdefault(field, []).append(val)
                return

    async def delete_one(self, query: dict):
        for key, doc in list(self._data.items()):
            if self._matches(doc, query):
                del self._data[key]
                return

    async def delete_many(self, query: dict):
        to_del = [k for k, doc in self._data.items() if self._matches(doc, query)]
        for k in to_del:
            del self._data[k]

    async def count_documents(self, query: dict):
        return sum(1 for doc in self._data.values() if self._matches(doc, query))

    def find(self, query: dict = None):
        matched = [dict(d) for d in self._data.values() if self._matches(d, query or {})]
        return _InMemoryCursor(matched)

    def _matches(self, doc: dict, query: dict) -> bool:
        for k, v in query.items():
            if doc.get(k) != v and str(doc.get(k, "")) != str(v):
                return False
        return True


class _InMemoryCursor:
    def __init__(self, data):
        self._data = data
        self._sort_key = None
        self._sort_dir = -1
        self._lim = None

    def sort(self, key, direction=-1):
        self._sort_key = key
        self._sort_dir = direction
        return self

    def limit(self, n):
        self._lim = n
        return self

    async def to_list(self, length=None):
        data = list(self._data)
        if self._sort_key:
            data = sorted(data, key=lambda x: str(x.get(self._sort_key, "")),
                          reverse=(self._sort_dir == -1))
        cap = self._lim or length
        return data[:cap] if cap else data


# ── Global collections ─────────────────────────────────────────────────────────
users_collection = InMemoryCollection()
health_records_collection = InMemoryCollection()
reports_collection = InMemoryCollection()
chat_logs_collection = InMemoryCollection()
reminders_collection = InMemoryCollection()

print("[INFO] SwasthAI: In-Memory database mode (demo ready)")


async def seed_demo_data():
    count = await users_collection.count_documents({})
    if count > 0:
        return

    demo_users = [
        {
            "name": "Ramesh Kumar",
            "email": "ramesh@demo.com",
            "password": pwd_ctx.hash("demo123"),
            "phone": "+91-9876543210",
            "age": 58, "gender": "Male", "blood_group": "B+", "role": "user",
            "created_at": datetime.now(timezone.utc),
            "family_members": [
                {"name": "Sunita Kumar", "relation": "Wife", "age": 54, "conditions": ["Hypertension"]},
                {"name": "Arun Kumar", "relation": "Son", "age": 28, "conditions": []}
            ]
        },
        {
            "name": "Priya Sharma",
            "email": "priya@demo.com",
            "password": pwd_ctx.hash("demo123"),
            "phone": "+91-9876543211",
            "age": 35, "gender": "Female", "blood_group": "O+", "role": "user",
            "created_at": datetime.now(timezone.utc), "family_members": []
        },
        {
            "name": "Admin User",
            "email": "admin@swasthai.com",
            "password": pwd_ctx.hash("admin123"),
            "phone": "+91-9000000000",
            "age": 30, "gender": "Other", "blood_group": "A+", "role": "admin",
            "created_at": datetime.now(timezone.utc), "family_members": []
        }
    ]

    result = await users_collection.insert_many(demo_users)
    uid = result.inserted_ids

    await health_records_collection.insert_many([
        {
            "user_id": uid[0],
            "conditions": ["Type 2 Diabetes", "Hypertension"],
            "allergies": ["Penicillin"],
            "current_medications": [
                {"name": "Metformin", "dose": "500mg", "frequency": "twice daily"},
                {"name": "Amlodipine", "dose": "5mg", "frequency": "once daily"}
            ],
            "past_surgeries": ["Appendectomy (2010)"],
            "family_history": ["Father - Heart Disease", "Mother - Diabetes"],
            "last_updated": datetime.now(timezone.utc)
        },
        {
            "user_id": uid[1],
            "conditions": ["Mild Anemia", "PCOS"], "allergies": [],
            "current_medications": [{"name": "Iron Supplements", "dose": "65mg", "frequency": "once daily"}],
            "past_surgeries": [], "family_history": ["Mother - Thyroid"],
            "last_updated": datetime.now(timezone.utc)
        }
    ])

    await reminders_collection.insert_many([
        {"user_id": uid[0], "title": "Metformin Morning Dose", "time": "08:00", "type": "medication", "active": True, "days": ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]},
        {"user_id": uid[0], "title": "Blood Sugar Check", "time": "07:00", "type": "test", "active": True, "days": ["Mon","Wed","Fri"]},
        {"user_id": uid[0], "title": "Drink Water", "time": "10:00", "type": "water", "active": True, "days": ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]}
    ])

    print("[OK] Demo data seeded! Login: ramesh@demo.com / demo123")
