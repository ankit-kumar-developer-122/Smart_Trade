import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import joblib
import os

def generate_random_walk(length=20):
    steps = np.random.normal(loc=0, scale=1, size=length)
    return np.cumsum(steps)

def normalize_series(series):
    """Min-max normalize a series to 0-1 range."""
    min_val = np.min(series)
    max_val = np.max(series)
    if max_val == min_val:
        return np.zeros(len(series))
    return (series - min_val) / (max_val - min_val)

def generate_synthetic_data(num_samples=5000, window_size=20):
    X = []
    y = []
    
    # Generate random noise (Class 0: None)
    for _ in range(num_samples):
        walk = generate_random_walk(window_size)
        X.append(normalize_series(walk))
        y.append(0)
        
    # Generate Double Top (Class 1)
    for _ in range(num_samples // 2):
        base = generate_random_walk(window_size) * 0.2
        # Create double top shape
        # Peak at index 5, trough at index 10, peak at index 15
        shape = np.zeros(window_size)
        shape[0:5] = np.linspace(0, 1, 5)
        shape[5:10] = np.linspace(1, 0.5, 5)
        shape[10:15] = np.linspace(0.5, 1, 5)
        shape[15:20] = np.linspace(1, 0, 5)
        
        # Add noise
        combined = shape + base
        X.append(normalize_series(combined))
        y.append(1)
        
    # Generate Double Bottom (Class 2)
    for _ in range(num_samples // 2):
        base = generate_random_walk(window_size) * 0.2
        # Peak at index 5, trough at index 10, peak at index 15 (inverted)
        shape = np.zeros(window_size)
        shape[0:5] = np.linspace(1, 0, 5)
        shape[5:10] = np.linspace(0, 0.5, 5)
        shape[10:15] = np.linspace(0.5, 0, 5)
        shape[15:20] = np.linspace(0, 1, 5)
        
        combined = shape + base
        X.append(normalize_series(combined))
        y.append(2)
        
    # Generate Head and Shoulders (Class 3)
    for _ in range(num_samples // 2):
        base = generate_random_walk(window_size) * 0.15
        shape = np.zeros(window_size)
        # L-Shoulder at idx 4, Head at idx 10, R-Shoulder at idx 16
        shape[0:4] = np.linspace(0, 0.6, 4)
        shape[4:7] = np.linspace(0.6, 0.3, 3)
        shape[7:10] = np.linspace(0.3, 1.0, 3)
        shape[10:13] = np.linspace(1.0, 0.3, 3)
        shape[13:16] = np.linspace(0.3, 0.6, 3)
        shape[16:20] = np.linspace(0.6, 0, 4)
        
        combined = shape + base
        X.append(normalize_series(combined))
        y.append(3)

    return np.array(X), np.array(y)

if __name__ == "__main__":
    print("Generating synthetic chart pattern data...")
    X, y = generate_synthetic_data(num_samples=10000)
    
    print(f"Dataset shape: {X.shape}")
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training Random Forest Classifier on chart patterns...")
    clf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
    clf.fit(X_train, y_train)
    
    y_pred = clf.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"Model trained! Test Accuracy: {accuracy * 100:.2f}%")
    
    # Save model
    save_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'app', 'market', 'pattern_model.pkl')
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(clf, save_path)
    print(f"Model successfully saved to {save_path}")
