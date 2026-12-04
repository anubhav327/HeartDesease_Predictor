const API_BASE = "https://heartdeseasepredictor.onrender.com";

// ==========================================
// PART 1: ZERO-DEPENDENCY 3D BEATING HEART
// ==========================================
let bpm = 75;
let heartColor = "#38bdf8";

let box = document.getElementById("canvas3d");
if (!box) {
  box = document.createElement("div");
  box.id = "canvas3d";
  box.style.cssText = "width: 100%; height: 180px; margin-bottom: 0.75rem;";
  const card = document.querySelector(".result-card");
  if (card) card.prepend(box);

  // Generate 3D parametric heart vertices
  const points = [];
  const layers = [-0.35, 0, 0.35];
  for (const zBase of layers) {
    const scaleLayer = zBase === 0 ? 1 : 0.78;
    for (let t = 0; t < Math.PI * 2; t += 0.22) {
      const x = 16 * Math.pow(Math.sin(t), 3) * 0.065 * scaleLayer;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.065 * scaleLayer;
      points.push({ x, y, z: zBase });
    }
  }

  let angle = 0;
  function render3D(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Heartbeat pulse wave synced to BPM
    const sec = now * 0.001;
    const freq = (bpm / 60) * Math.PI * 2;
    const pulse = 1 + Math.pow(Math.sin(sec * freq * 0.5), 4) * 0.16;

    angle += 0.025;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Project 3D points to 2D screen coordinates
    const projected = points.map((p) => {
      const px = p.x * pulse;
      const py = p.y * pulse;
      const pz = p.z * pulse;

      // Rotate around Y axis
      const rx = px * cosA - pz * sinA;
      const rz = px * sinA + pz * cosA;

      const fov = 3.5 / (4.2 + rz);
      return {
        sx: canvas.width / 2 + rx * fov * 58,
        sy: canvas.height / 2 + py * fov * 58 - 6,
      };
    });

    // Draw 3D wireframe edges
    ctx.strokeStyle = heartColor;
    ctx.lineWidth = 1.4;
    const ringSize = Math.floor(points.length / layers.length);

    for (let l = 0; l < layers.length; l++) {
      const offset = l * ringSize;
      ctx.beginPath();
      for (let i = 0; i < ringSize; i++) {
        const pt = projected[offset + i];
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.closePath();
      ctx.stroke();

      // Connect depth ribs between front, middle, and back 3D layers
      if (l < layers.length - 1) {
        for (let i = 0; i < ringSize; i += 2) {
          const p1 = projected[offset + i];
          const p2 = projected[offset + ringSize + i];
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(render3D);
  }
  requestAnimationFrame(render3D);
}

// ==========================================
// PART 2: FASTAPI + POSTGRESQL CONNECTION
// ==========================================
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
    ST_Slope: formData.get("ST_Slope"),
  };

  try {
    const res = await fetch(API_BASE + "/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail ? JSON.stringify(data.detail) : "Prediction failed");
    }

    const isHighRisk = data.prediction === "yes";

    // Update 3D Heart pulse speed & color
    bpm = payload.MaxHR || 90;
    heartColor = isHighRisk ? "#f43f5e" : "#10b981";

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