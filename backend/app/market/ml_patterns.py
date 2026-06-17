import joblib
import os
import numpy as np
import pandas as pd
from typing import List, Dict, Any

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'pattern_model.pkl')

class PatternPredictor:
    def __init__(self):
        self.model = None
        self.window_size = 20
        self.classes = {
            0: "None",
            1: "Double Top",
            2: "Double Bottom",
            3: "Head & Shoulders"
        }
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception as e:
                print(f"Failed to load ML pattern model: {e}")

    def normalize_series(self, series: np.ndarray) -> np.ndarray:
        min_val = np.min(series)
        max_val = np.max(series)
        if max_val == min_val:
            return np.zeros(len(series))
        return (series - min_val) / (max_val - min_val)

    def detect_patterns(self, close: pd.Series) -> List[Dict[str, Any]]:
        if self.model is None or len(close) < self.window_size:
            return []

        patterns = []
        # Take the most recent window_size points
        recent_data = close.iloc[-self.window_size:].values
        normalized_data = self.normalize_series(recent_data)
        
        # We need a 2D array for scikit-learn
        X = normalized_data.reshape(1, -1)
        
        try:
            pred_class = self.model.predict(X)[0]
            if pred_class != 0:
                pattern_name = self.classes.get(pred_class, "Unknown")
                pattern_type = "Bearish" if pattern_name in ["Double Top", "Head & Shoulders"] else "Bullish"
                
                patterns.append({
                    "name": f"ML: {pattern_name}",
                    "type": pattern_type,
                    "price": float(recent_data[-1])
                })
        except Exception as e:
            print(f"ML Prediction Error: {e}")

        return patterns

predictor = PatternPredictor()

def detect_ml_patterns(close: pd.Series) -> List[Dict[str, Any]]:
    return predictor.detect_patterns(close)
