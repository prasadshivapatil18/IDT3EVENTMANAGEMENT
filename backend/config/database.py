from pymongo import MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
import logging
from .settings import settings

logger = logging.getLogger("uvicorn.error")

client: MongoClient = None
db: Database = None

def get_db() -> Database:
    global client, db
    if db is None:
        client = MongoClient(settings.MONGODB_URL, serverSelectionTimeoutMS=5000)
        db = client[settings.DB_NAME]
    return db

def init_db():
    database = get_db()
    try:
        # Ping the server
        client.admin.command('ping')
        logger.info(f"Connected successfully to MongoDB database: {settings.DB_NAME}")

        # Create indexes
        database.users.create_index("email", unique=True)
        database.users.create_index("role")
        database.events.create_index("status")
        database.events.create_index("category")
        database.events.create_index("venue")
        database.events.create_index([("start_date", 1), ("end_date", 1)])
        database.registrations.create_index([("event_id", 1), ("user_id", 1)], unique=True)
        database.registrations.create_index("ticket_code", unique=True)
        database.staff_profiles.create_index("user_id", unique=True)
        database.tasks.create_index("event_id")
        database.tasks.create_index("assigned_to")
        database.tasks.create_index("status")
        database.attendance.create_index([("event_id", 1), ("registration_id", 1)], unique=True)
        database.notifications.create_index([("user_id", 1), ("is_read", 1)])
        database.expenses.create_index("event_id")
        database.announcements.create_index("event_id")
        database.feedback.create_index([("event_id", 1), ("user_id", 1)], unique=True)

        logger.info("MongoDB collections and indexes initialized successfully.")
    except Exception as e:
        logger.error(f"Error initializing MongoDB connection or indexes: {e}")
        # We don't crash here so that helpful error messages can be returned if DB is unreachable

