"""Runs the trained TMD model on one recording, using the same checks as predict.py."""
import os
import sys
from functools import lru_cache

import joblib
import pandas as pd

ML_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ml")
sys.path.insert(0, ML_DIR)  # predict.py does "import tmd_model"

import predict as P  # noqa: E402
import tmd_model as T  # noqa: E402


class BadRecording(ValueError):
    pass


@lru_cache()
def _bundle():
    return joblib.load(os.path.join(ML_DIR, "tmd_model.joblib"))


def run_model(path: str, age: float, sex: str, bruxism: int) -> dict:
    try:
        recordings = list(P.read_recordings(path))
        if len(recordings) != 1:
            raise BadRecording("The file must hold exactly one person's recording.")
        _, _, data, error = recordings[0]
        if error:
            raise BadRecording(error)
        error, warnings = P.check(data)
        if error:
            raise BadRecording(error)

        bundle = _bundle()
        row = {**T.features(data), **T.meta_row(age, sex, bruxism)}
        x = pd.DataFrame([row]).reindex(columns=bundle["columns"]).fillna(0)
        score = float(bundle["model"].predict_proba(x)[0, 1])
    except BadRecording:
        raise
    except SystemExit as exc:  # predict.py exits on missing columns
        raise BadRecording(str(exc))
    except Exception as exc:
        raise BadRecording(f"Could not read this file as a recording ({type(exc).__name__}).")

    threshold = float(bundle["threshold"])
    if abs(score - threshold) < 0.05:
        warnings.append("borderline score")
    return {
        "score": score,
        "threshold": threshold,
        "predicted": int(score >= threshold),
        "warnings": "; ".join(warnings),
    }
