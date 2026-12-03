const API_BASE = "http://127.0.0.1:8000";

async function checkApiStatus() {
  const pill = document.getElementById("statusPill");
  const text = document.getElementById("statusText");
  try {
    const res = await fetch(API_BASE + "/Health");
    if (res.ok) {
      pill.classList.add("online");
      text.textContent = "FastAPI Online";
    } else {
      text.textContent = "API Error";
    }
  } catch (e) {
    text.textContent = "API Offline";
  }
}
checkApiStatus();

document.getElementById("predictForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  const btn = document.getElementById("submitBtn");
  const errorBox = document.getElementById("errorBox");
  errorBox.style.display = "none";
  btn.disabled = true;
  btn.textContent = "Analyzing...";

  const formData = new FormData(e.target);
  const payload = {
    Name: formData.get("Name"),
    Age: Number(formData.get("Age")),
    Sex: formData.get("Sex"),
    ChestPainType: formData.get("ChestPainType"),
    RestingBP: Number(formData.get("RestingBP")),
    Cholesterol: Number(formData.get("Cholesterol")),
    FastingBS: Number(formData.get("FastingBS")),
    RestingECG: formData.get("RestingECG"),
    MaxHR: Number(formData.get("MaxHR")),
    ExerciseAngina: formData.get("ExerciseAngina"),
    Oldpeak: Number(formData.get("Oldpeak")),
    ST_Slope: formData.get("ST_Slope")
  };

  try {
    const res = await fetch(API_BASE + "/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail ? JSON.stringify(data.detail) : "Prediction failed");
    }

    const isHighRisk = data.prediction === "yes";
    const badge = document.getElementById("resultBadge");
    badge.className = "result-badge " + (isHighRisk ? "high" : "low");
    badge.textContent = isHighRisk ? "High Risk Detected" : "Low Risk Profile";

    document.getElementById("probDisplay").textContent = data.risk_probability_percent + "%";
    document.getElementById("predictionText").textContent = isHighRisk
      ? "Elevated indicators of heart disease"
      : "No elevated indicators detected";
    document.getElementById("recordMeta").textContent =
      "Saved to PostgreSQL • Record ID: #" + data.record_id;
  } catch (err) {
    errorBox.textContent = err.message || "Could not reach FastAPI server on port 8000.";
    errorBox.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Run Risk Prediction";
  }
});