"""
text_model_trainer.py
──────────────────────
Trains the text classification model: TF-IDF → CalibratedClassifierCV(LinearSVC).
LinearSVC is used per the original spec; it's wrapped in CalibratedClassifierCV
so we get well-formed predict_proba() output for the confidence meter, rather
than an uncalibrated decision_function score.

Run directly to (re)train from backend/data/raw/dataset.csv:
    python -m ml.text_model_trainer
"""
import json
import os
import sys
import time

import joblib
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ml.text_preprocessor import TextPreprocessor
from ml.feature_extractor import build_vectorizer, save_vectorizer

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_CSV = os.path.join(BACKEND_DIR, "data", "raw", "dataset.csv")
MODELS_DIR = os.path.join(BACKEND_DIR, "data", "models")


def load_dataset(path=DATA_CSV) -> pd.DataFrame:
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"No dataset found at {path}. Run `python -m ml.generate_dataset` first "
            "(or replace it with a real labeled corpus of your own — see README.md)."
        )
    df = pd.read_csv(path)
    df = df.dropna(subset=["text", "label"])
    df["label"] = df["label"].str.lower().str.strip()
    df = df[df["label"].isin(["fake", "real"])]
    return df


def train(df: pd.DataFrame, models_dir=MODELS_DIR) -> dict:
    os.makedirs(models_dir, exist_ok=True)
    pre = TextPreprocessor()

    X_raw = df["text"].astype(str).tolist()
    y = df["label"].map({"real": 0, "fake": 1}).tolist()

    X_clean = [pre.clean_for_model(t) for t in X_raw]

    X_train, X_test, y_train, y_test = train_test_split(
        X_clean, y, test_size=0.2, random_state=42, stratify=y
    )

    vectorizer = build_vectorizer()
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    base_clf = LinearSVC(C=1.0, class_weight="balanced", max_iter=5000)
    clf = CalibratedClassifierCV(base_clf, method="sigmoid", cv=3)

    t0 = time.time()
    clf.fit(X_train_vec, y_train)
    train_seconds = round(time.time() - t0, 2)

    y_pred = clf.predict(X_test_vec)
    accuracy = accuracy_score(y_test, y_pred)
    report = classification_report(y_test, y_pred, target_names=["real", "fake"], output_dict=True)
    cm = confusion_matrix(y_test, y_pred).tolist()

    # Persist artifacts
    joblib.dump(clf, os.path.join(models_dir, "text_model.pkl"))
    save_vectorizer(vectorizer, os.path.join(models_dir, "tfidf_vectorizer.pkl"))

    metadata = {
        "model_type": "LinearSVC (Platt-calibrated) + TF-IDF(1,2)",
        "trained_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "training_examples": len(X_train),
        "test_examples": len(X_test),
        "accuracy_on_holdout": round(accuracy, 4),
        "classification_report": report,
        "confusion_matrix": cm,
        "vocabulary_size": len(vectorizer.vocabulary_),
        "training_seconds": train_seconds,
        "dataset_source": "synthetic/templated demo dataset (see ml/generate_dataset.py) "
                           "— NOT a real news corpus; see README.md",
    }
    with open(os.path.join(models_dir, "model_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    df = load_dataset()
    print(f"Loaded {len(df)} labeled examples.")
    meta = train(df)
    print(json.dumps(meta, indent=2))
