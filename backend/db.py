from os import getenv

from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URI = getenv('MONGODB_URI', 'mongodb://localhost:27017')
MONGODB_DATABASE = getenv('MONGODB_DATABASE', 'airsas')


def get_database():
    client = MongoClient(MONGODB_URI)
    return client[MONGODB_DATABASE]
