from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr
from fastapi.middleware.cors import CORSMiddleware
import bcrypt
import psycopg2
import re
import requests

from dotenv import load_dotenv, find_dotenv
import os
load_dotenv()


RECAPTCHA_SECRET_KEY = os.getenv("RECAPTCHA_SECRET_KEY")


#Tarea implementar hydra para las bases de datos
app = FastAPI()
modo_dev = False
# CORS  permitir peticiones desde el frontend
if modo_dev:
    # Entorno de desarrollo: se permite todo
    app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # O lista específica de orígenes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
else:
    #  solo se permite el frontend real
    #  solo permite el frontend que tú usas
    app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",  
    ],
    allow_credentials=True,
    allow_methods=["POST", "GET"],  
    allow_headers=["Content-Type"],  
)

# Modelo de entrada para registro
class UsuarioRegistro(BaseModel):
    nombre: str
    correo: EmailStr
    password: str
    captcha: str  

# Conexión a PostgreSQL 
conexion = psycopg2.connect(
    host="localhost", dbname="cursocyber",
    user="usuarioj", password=os.environ.get("password")
)
cursor = conexion.cursor()


def verificar_captcha(token: str):
    url = "https://www.google.com/recaptcha/api/siteverify"
    data = {
        "secret": RECAPTCHA_SECRET_KEY,
        "response": token
    }
    r = requests.post(url, data=data)
    resultado = r.json()
    print("Resultado reCAPTCHA:", resultado)  # Para depurar
    if not resultado.get("success"):
        raise HTTPException(status_code=400, detail="Fallo la verificación del reCAPTCHA")


def validar_password(password: str):
   

    if len(password) < 6:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 8 caracteres")

    if not re.search(r"[a-z]", password):
        raise HTTPException(status_code=400, detail="Debe contener al menos una letra minúscula")

    

    if not re.search(r"[0-9]", password):
        raise HTTPException(status_code=400, detail="Debe contener al menos un número")

    if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?]", password):
        raise HTTPException(status_code=400, detail="Debe contener al menos un símbolo especial")




@app.get("/")
async def raiz():
    return {"mensaje": "API corriendo"}

@app.post("/registro")
async def registro(usuario: UsuarioRegistro):

    verificar_captcha(usuario.captcha)  
    validar_password(usuario.password)
    
    salt = bcrypt.gensalt()
    clave_hashed = bcrypt.hashpw(usuario.password.encode(), salt).decode()

    cursor.execute(
        "INSERT INTO usuarios (nombre, correo, password) VALUES (%s, %s, %s)",
        (usuario.nombre, usuario.correo, clave_hashed)
    )
    conexion.commit()

    return {
        "status": "OK",
        "usuario": usuario.correo,
        "mensaje": f"Usuario {usuario.nombre} registrado con éxito"
    }