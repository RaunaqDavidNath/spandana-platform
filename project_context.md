# Project Context & Domain Specification: Spandana

## 1. Project Domain & Core Objectives
* **Project Name:** Spandana (CPG No. 297)
* **Domain:** Medical Diagnostics / Craniofacial & Neuromuscular Health
* **Core Goal:** Transition Temporomandibular Disorder (TMD) risk assessment from subjective clinical surveys to an objective, multimodal digital pipeline.
* **Core Value Proposition:** Quantify jaw neuromuscular dysfunction and estimate TMD risk by capturing sEMG signals, acoustic joint vibrations, and jaw movement kinematics to generate a standardized TMD Risk Score.

---

## 2. Domain-Specific Data Models & Metrics
This section defines the domain-specific payload parameters required for the Spandana platform (to be integrated into the base `medical_records` and `patient` models defined in the backend specification).

### 2.1 Multimodal Diagnostic Metrics
* **Surface Electromyography (sEMG):**
  * Masseter & Temporalis muscle activation levels (RMS in µV)
  * Muscle Asymmetry Index (%)
  * Muscle fatigue index (Median Frequency shift in Hz)
* **Jaw Kinematics:**
  * Maximum Unassisted Opening (mm)
  * Lateral deviation (Left/Right in mm)
  * Range of Motion (ROM) limits
* **Acoustic & Vibration Analysis:**
  * Joint click/pop event timestamps (seconds)
  * Acoustic signal amplitude (dB)
  * Crepitus (grinding noise) detection flag
* **Clinical Scoring:**
  * TMD Risk Score (0–100 scale)
  * Risk Severity Category: `LOW`, `MODERATE`, `HIGH`

---

## 3. Specialized Role Workflows

### 3.1 Patient Workflow
* **Daily Logging:** Log jaw pain severity (VAS scale 1–10), locking episodes, and morning stiffness.
* **Therapy Compliance:** View prescribed neuromuscular exercises (e.g., isometric resistance, jaw relaxation) and log completion status.
* **Risk Progress:** View individual TMD risk trend over time without overwhelming raw clinical jargon.

### 3.2 Doctor / Specialist Workflow
* **Multimodal Session Analysis:** Review aligned time-series plots for sEMG waveforms, acoustic click detection, and jaw tracking during biting/opening tasks.
* **Risk Assessment Engine:** Overwrite or confirm automated TMD risk classification based on sensor data and clinical examination.
* **Therapeutic Assignment:** Prescribe targeted jaw rehabilitation exercises and set follow-up schedules.

---

## 4. Realistic Demo Payload (Domain Mock Data)

```json
{
  "patient_summary": {
    "patient_id": "PAT-2026-089",
    "name": "Ananya Sharma",
    "age": 24,
    "gender": "Female",
    "tmd_risk_level": "MODERATE",
    "tmd_risk_score": 68,
    "primary_complaints": [
      "Bilateral Masseter Stiffness",
      "Right TMJ Clicking",
      "Morning Bruxism"
    ]
  },
  "session_record": {
    "session_id": "SESS-1042",
    "timestamp": "2026-08-01T10:30:00Z",
    "kinematics": {
      "max_opening_mm": 34.5,
      "reference_range_mm": "40.0 - 55.0",
      "lateral_deviation_right_mm": 2.1,
      "lateral_deviation_left_mm": 4.8
    },
    "semg_analysis": {
      "right_masseter_rms_uv": 142.5,
      "left_masseter_rms_uv": 88.2,
      "asymmetry_index_percent": 38.1,
      "fatigue_index_hz": 52.4
    },
    "acoustic_events": [
      { "time_sec": 1.4, "type": "SINGLE_CLICK", "amplitude_db": 64.2 },
      { "time_sec": 3.8, "type": "CREPITUS", "amplitude_db": 48.0 }
    ]
  }
}
```
