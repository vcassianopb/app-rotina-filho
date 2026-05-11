from flask import Flask, render_template, request
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# Conexão com o Supabase
def get_db_connection():
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    return conn

@app.route('/')
def index():
    return "<h1>App do Pequeno: Online!</h1>"

if __name__ == '__main__':
    app.run(debug=True)