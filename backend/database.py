import os
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

def get_connection():
    options = dict(host=os.getenv('DB_HOST', 'localhost'),
                   port=int(os.getenv('DB_PORT', '3306')),
                   user=os.getenv('DB_USER', 'root'), password=os.getenv('DB_PASSWORD'),
                   database=os.getenv('DB_NAME', 'fanpulse'))
    if os.getenv('DB_SSL_CA'):
        options.update(ssl_ca=os.getenv('DB_SSL_CA'), ssl_verify_cert=True, ssl_verify_identity=True)
    return mysql.connector.connect(**options)

def query(sql, values=(), write=False):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(sql, values)
        if write:
            conn.commit()
        else:
            return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()
