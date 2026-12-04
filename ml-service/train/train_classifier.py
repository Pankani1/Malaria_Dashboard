"""
Train the blood smear image classifier (parasitized vs. uninfected).

Expected input: data/cell_images/Parasitized/*.png and data/cell_images/Uninfected/*.png

Suggested source: Kaggle "Malaria Cell Images Dataset" (NIH), e.g.
    https://www.kaggle.com/datasets/iarunava/cell-images-for-detecting-malaria

This baseline uses a flattened-pixel + logistic regression pipeline so it
trains quickly on CPU with no extra heavy dependencies. Swap in a small CNN
(PyTorch/TensorFlow) later for better accuracy once the pipeline is working
end to end.

Usage:
    python train/train_classifier.py
"""

from pathlib import Path

import joblib
import numpy as np
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "cell_images"
MODEL_OUT = Path(__file__).resolve().parent.parent / "app" / "models" / "classifier_model.joblib"
IMG_SIZE = (32, 32)  # must match app/routers/classify.py


def load_images(label_dir: Path, label: str):
    X, y = [], []
    if not label_dir.exists():
        return X, y
    for path in label_dir.glob("*.png"):
        try:
            img = Image.open(path).convert("RGB").resize(IMG_SIZE)
            X.append(np.array(img).flatten() / 255.0)
            y.append(label)
        except Exception:
            continue
    return X, y


def main():
    if not DATA_DIR.exists():
        print(f"No data directory found at {DATA_DIR}.")
        print("Download the Kaggle 'Malaria Cell Images Dataset' and extract it so you have:")
        print(f"  {DATA_DIR}/Parasitized/*.png")
        print(f"  {DATA_DIR}/Uninfected/*.png")
        return

    X_p, y_p = load_images(DATA_DIR / "Parasitized", "parasitized")
    X_u, y_u = load_images(DATA_DIR / "Uninfected", "uninfected")

    X = np.array(X_p + X_u)
    y = np.array(y_p + y_u)

    if len(X) == 0:
        print("No images found. Check the dataset folder structure.")
        return

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = LogisticRegression(max_iter=1000)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    print(classification_report(y_test, preds))

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_OUT)
    print(f"Model saved to {MODEL_OUT}")


if __name__ == "__main__":
    main()
