# Heart Disease Risk Prediction API & ML Pipeline

An end-to-end Machine Learning classification pipeline and production REST API built with **FastAPI**, **Scikit-Learn**, **Pydantic**, and **PostgreSQL**. It validates clinical input parameters, scales features, predicts heart disease probability, and logs every prediction into a relational database.

## Tech Stack
- **Machine Learning:** Python, Scikit-Learn (Logistic Regression, StandardScaler), Pandas, NumPy
- **Backend API:** FastAPI, Uvicorn, Pydantic V2
- **Database:** PostgreSQL, SQLAlchemy ORM
- **Deployment:** Docker & Docker Compose

## Key Features
- **Strict Input Validation:** Enforces clinical ranges and categorical constraints (`ChestPainType`, `RestingECG`, `ST_Slope`) using Pydantic schemas before inference.
- **Probability Scoring:** Returns both binary risk classification (`yes`/`no`) and exact risk probability percentage.
- **Persistent Audit Trail:** Automatically stores patient inputs, predictions, probabilities, and UTC timestamps in PostgreSQL (`heart_record` table).

## Project Structure
```text
├── app.py              # FastAPI application & SQLAlchemy models
├── training.ipynb       # Exploratory Data Analysis (EDA), preprocessing & model training
├── lr_heart.pkl         # Trained Logistic Regression model
├── scaler.pkl           # Fitted feature scaler
├── requirements.txt     # Python dependencies
└── Dockerfile           # Container configuration
```

## Quick Start
1. **Clone the repository & install dependencies:**
   ```bash
   git clone https://github.com
   cd heart-disease-api
   pip install -r requirements.txt
   ```
2. **Configure environment variables:**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/heart_db
   ```
3. **Start the FastAPI server:**
   ```bash
   uvicorn app:app --reload
   ```
4. **Test via Interactive Docs:**
   Open `http://127.0.0` in your browser to test the `POST /predict` endpoint.

5. **Deployed App link:**
   ```APP URL
   https://heartdeseasepredictor.onrender.com
   ```

> **Disclaimer:** This project is built for educational and portfolio demonstration purposes only and is not intended for clinical or medical diagnosis
