
import os
from fastapi import FastAPI,Depends
from pydantic import BaseModel,Field
import joblib
from typing import Literal
from sqlalchemy import create_engine,text,Column,Integer,String,DateTime,Float
from dotenv import load_dotenv
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from datetime import datetime ,timezone
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)


with engine.connect() as conn:
    version = conn.execute(text("SELECT version()")).scalar()
    print(f"Connected to {version.split(',')[0]}")

SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

class Heart_db(Base):
    __tablename__ = "heart_record"
    id = Column(Integer, primary_key=True,index=True,unique=True)
    Name = Column(String, nullable=False)
    Age = Column(Integer, nullable=False)
    Sex = Column(String,nullable=False)
    ChestPainType =  Column(String,nullable=False)
    RestingBP = Column(Integer,nullable = False)
    Cholesterol = Column(Integer,nullable=False)
    FastingBS = Column(Integer, nullable=False)
    RestingECG =Column(String,nullable=False)
    MaxHR = Column(Integer,nullable=False)
    ExerciseAngina =  Column(String,nullable=False)
    Oldpeak	=Column(Float,nullable=False)
    ST_Slope = Column(String,nullable=False)
    prediction = Column(String,nullable=False)
    probability = Column(Float, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))



model = joblib.load("lr_heart.pkl")
scaler = joblib.load("scaler.pkl")

app =FastAPI(title = "Heart Disease Predictor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials= True,
    allow_headers= ["*"],
    allow_methods= ["*"]
)

class patientData(BaseModel):
    Name : str = Field(...,max_length=50,min_length=0)
    Age : int = Field(...,ge=0,le=100)
    Sex : Literal["male","female"]=Field(...)
    ChestPainType : Literal["ATA","NAP","ASY","TA"]
    RestingBP : int = Field(...,ge=80,le=220)
    Cholesterol : int=Field(...,ge=100,le=600)
    FastingBS : int=Field(...,ge=0,le=1)
    RestingECG : Literal["Normal","ST","LVH"]
    MaxHR  : int=Field(...,ge=60,le=220)
    ExerciseAngina : Literal["yes","no"]
    Oldpeak	: float = Field(...,ge=0.0,le=7.0)
    ST_Slope : Literal["Up", 'Flat', 'Down']

Base.metadata.create_all(bind=engine)



def get_db():
    db = SessionLocal()
    try:
        yield db

    finally:
        db.close()
    


sexmap = {"male":0,"female":1}
RESTmap ={"Normal":0,"ST":1,"LVH":2}
EAmap = {"yes":1,"no":0}
STmap = {"Up":0,"Flat":1,"Down":2}


@app.get("/Health")
def Health():
    return{"status":"ok"}
@app.get("/")
def serve_frontend():
    return FileResponse("index.html")
@app.get("/app.js")
def serve_js():
    return FileResponse("app.js")
@app.post("/predict")
def predict(p:patientData, db : Session = Depends(get_db)):
    Age,  chol,bp, hr = scaler.transform([[p.Age,p.Cholesterol,p.RestingBP,p.MaxHR]])[0]
    cp_ata = 1 if p.ChestPainType == "ATA" else 0
    cp_nap = 1 if p.ChestPainType == "NAP" else 0
    cp_ta =  1 if p.ChestPainType == "TA"  else 0
    features = [[Age,sexmap[p.Sex],bp,chol,
                 p.FastingBS,RESTmap[p.RestingECG],hr,EAmap[p.ExerciseAngina],p.Oldpeak,
                 STmap[p.ST_Slope],cp_ata,cp_nap,cp_ta]]
    rlt = int(model.predict(features)[0])
    prob = round(float(model.predict_proba(features)[0][1]) * 100, 2)
    result = "yes" if rlt==1 else "no"

    
    record = Heart_db(**p.model_dump(), prediction = result, probability = prob)
    db.add(record)
    db.commit()
    db.refresh(record) 

    return {
        "record_id": record.id,
        "prediction": result,
        "risk_probability_percent": prob,
        "disclaimer":"Educational project, not medical advice."
    }
