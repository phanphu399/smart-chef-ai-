import os
import json
import uuid
import socket
import asyncio
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")

def is_mongo_reachable(uri: str) -> bool:
    """Kiểm tra nhanh xem MongoDB server có đang lắng nghe kết nối hay không."""
    try:
        if uri.startswith("mongodb+srv://"):
            return True
        parsed = urlparse(uri)
        host = parsed.hostname or "localhost"
        port = parsed.port or 27017
        with socket.create_connection((host, port), timeout=0.8):
            return True
    except Exception:
        return False

# ====================================================================
# BỘ ADAPTER LƯU TRỮ LOCAL (JSON STORAGE)
# Tự động kích hoạt khi chưa bật MongoDB để ứng dụng luôn chạy 100%
# ====================================================================
class LocalCursor:
    def __init__(self, items):
        self.items = list(items)
        
    def sort(self, key, direction=1):
        def sort_val(x):
            v = x.get(key)
            return str(v) if v is not None else ""
        self.items.sort(key=sort_val, reverse=(direction == -1))
        return self
        
    async def to_list(self, length=100):
        return [dict(x) for x in self.items[:length]]

class LocalCollection:
    def __init__(self, filepath, name):
        self.filepath = filepath
        self.name = name
        self.lock = asyncio.Lock()
        
    def _read_data(self):
        if not os.path.exists(self.filepath):
            return {}
        try:
            with open(self.filepath, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
            
    def _write_data(self, data):
        os.makedirs(os.path.dirname(self.filepath), exist_ok=True)
        with open(self.filepath, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2, default=str)

    async def find_one(self, filter_dict):
        async with self.lock:
            data = self._read_data()
            items = data.get(self.name, [])
            for item in items:
                match = True
                for k, v in filter_dict.items():
                    if item.get(k) != v:
                        match = False
                        break
                if match:
                    return dict(item)
            return None

    async def insert_one(self, doc):
        async with self.lock:
            data = self._read_data()
            if self.name not in data:
                data[self.name] = []
            if "_id" not in doc:
                doc["_id"] = str(uuid.uuid4())
            item = dict(doc)
            data[self.name].append(item)
            self._write_data(data)
            class InsertResult:
                def __init__(self, id_): self.inserted_id = id_
            return InsertResult(item["_id"])

    async def update_one(self, filter_dict, update_dict, upsert=False):
        async with self.lock:
            data = self._read_data()
            items = data.get(self.name, [])
            target = None
            for item in items:
                match = True
                for k, v in filter_dict.items():
                    if item.get(k) != v:
                        match = False
                        break
                if match:
                    target = item
                    break
            if target is None:
                if upsert:
                    new_item = dict(filter_dict)
                    if "$set" in update_dict:
                        new_item.update(update_dict["$set"])
                    if "_id" not in new_item:
                        new_item["_id"] = str(uuid.uuid4())
                    if self.name not in data:
                        data[self.name] = []
                    data[self.name].append(new_item)
                    self._write_data(data)
                return
            if "$set" in update_dict:
                target.update(update_dict["$set"])
            self._write_data(data)

    def find(self, filter_dict=None):
        filter_dict = filter_dict or {}
        data = self._read_data()
        items = data.get(self.name, [])
        matched = []
        for item in items:
            match = True
            for k, v in filter_dict.items():
                if isinstance(v, dict):
                    continue
                if item.get(k) != v:
                    match = False
                    break
            if match:
                matched.append(item)
        return LocalCursor(matched)

    async def delete_one(self, filter_dict):
        async with self.lock:
            data = self._read_data()
            items = data.get(self.name, [])
            for i, item in enumerate(items):
                match = True
                for k, v in filter_dict.items():
                    if str(item.get(k)) != str(v):
                        match = False
                        break
                if match:
                    del items[i]
                    data[self.name] = items
                    self._write_data(data)
                    return True
            return False

    async def delete_many(self, filter_dict):
        async with self.lock:
            data = self._read_data()
            items = data.get(self.name, [])
            kept = []
            for item in items:
                match = True
                for k, v in filter_dict.items():
                    if isinstance(v, dict):
                        continue
                    if str(item.get(k)) != str(v):
                        match = False
                        break
                if not match:
                    kept.append(item)
            data[self.name] = kept
            self._write_data(data)

class DBWrapper:
    def __init__(self, users, history, meal_plans):
        self.users = users
        self.history = history
        self.meal_plans = meal_plans

# Khởi tạo kết nối hoặc Fallback
if is_mongo_reachable(MONGO_URI):
    try:
        from motor.motor_asyncio import AsyncIOMotorClient
        db_client = AsyncIOMotorClient(MONGO_URI, serverSelectionTimeoutMS=2000)
        db = db_client.smart_chef_db
        users_collection = db.users
        history_collection = db.history
        meal_plans_collection = db.meal_plans
        print(f"[DATABASE] ✅ Đã kết nối thành công với MongoDB: {MONGO_URI}")
    except Exception as e:
        print(f"[DATABASE] ⚠️ Lỗi kết nối MongoDB ({e}), chuyển sang Local Storage.")
        LOCAL_FILE = str(Path(__file__).resolve().parent / "data" / "smart_chef_db.json")
        users_collection = LocalCollection(LOCAL_FILE, "users")
        history_collection = LocalCollection(LOCAL_FILE, "history")
        meal_plans_collection = LocalCollection(LOCAL_FILE, "meal_plans")
        db = DBWrapper(users_collection, history_collection, meal_plans_collection)
else:
    LOCAL_FILE = str(Path(__file__).resolve().parent / "data" / "smart_chef_db.json")
    print(f"[DATABASE] ℹ️ MongoDB ({MONGO_URI}) chưa khởi chạy -> Tự động kích hoạt Local JSON Storage ({LOCAL_FILE}).")
    users_collection = LocalCollection(LOCAL_FILE, "users")
    history_collection = LocalCollection(LOCAL_FILE, "history")
    meal_plans_collection = LocalCollection(LOCAL_FILE, "meal_plans")
    db = DBWrapper(users_collection, history_collection, meal_plans_collection)
