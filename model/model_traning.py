import mysql.connector
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, RandomForestClassifier
from xgboost import XGBRegressor, XGBClassifier
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error, accuracy_score, classification_report
import pickle
import warnings
warnings.filterwarnings('ignore')
 
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'Mehulmysql@90',
    'database': 'project_smart'  
}

def connect_to_database(): 
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        print("✅ Connected to MySQL database successfully!")
        return connection
    except mysql.connector.Error as e:
        print(f"❌ Error connecting to database: {e}")
        return None

def load_data_from_db():
    try:
        connection = connect_to_database()
        if connection is None:
            return None
        
        query = "SELECT * FROM products"
        df = pd.read_sql(query, connection)
        
        print(f"✅ Data loaded successfully! Shape: {df.shape}")
        print(f"\nColumns: {df.columns.tolist()}")
        print(f"\nFirst few rows:\n{df.head()}")
        
        connection.close()
        return df
        
    except Exception as e:
        print(f"❌ Error loading data: {e}")
        return None

def preprocess_data(df):
    print("\n[Processing] Preprocessing data...")
    
    df = df.copy()
    
    label_encoders = {}
    

    le_platform = LabelEncoder()
    df['platform_encoded'] = le_platform.fit_transform(df['platform'].astype(str))
    label_encoders['platform'] = le_platform
  
    label_encoders['platform_mapping'] = dict(zip(le_platform.classes_, range(len(le_platform.classes_))))


    le_category = LabelEncoder()
    df['category_encoded'] = le_category.fit_transform(df['category'].astype(str))
    label_encoders['category'] = le_category
  
    label_encoders['category_mapping'] = dict(zip(le_category.classes_, range(len(le_category.classes_))))


    label_encoders['available_platforms'] = df['platform'].unique().tolist()
    label_encoders['available_categories'] = df['category'].unique().tolist()
    

    df['price_range'] = pd.cut(df['price'], bins=[0, 1000, 5000, 15000, 30000, 100000], 
                                labels=[0, 1, 2, 3, 4])
    df['price_range'] = df['price_range'].astype(int)
    

    df['discount_effectiveness'] = (df['price'] - df['discounted_price']) / df['price']
    
    df['high_discount'] = (df['discount_percent'] > 20).astype(int)
    

    df['rating_category'] = pd.cut(df['rating'], bins=[0, 3.5, 4.0, 4.5, 5.0], 
                                    labels=[0, 1, 2, 3])
    df['rating_category'] = df['rating_category'].astype(int)
    
  
    df['stock_status'] = pd.cut(df['stock'], bins=[0, 50, 150, 300, 500], 
                                 labels=[0, 1, 2, 3])
    df['stock_status'] = df['stock_status'].astype(int)
    
    print(f"✅ Preprocessing complete! Final shape: {df.shape}")
    print(f"\nPlatform mapping: {dict(zip(le_platform.classes_, le_platform.transform(le_platform.classes_)))}")
    print(f"Category mapping: {dict(zip(le_category.classes_, le_category.transform(le_category.classes_)))}")
    
    return df, label_encoders


def create_category_platform_stats(df):
    """Create statistics for each category-platform combination"""
    print("\n[Processing] Creating category-platform statistics...")
    
    stats = []
    
    for category in df['category'].unique():
        for platform in df['platform'].unique():
            subset = df[(df['category'] == category) & (df['platform'] == platform)]
            
            if len(subset) > 0:
                stats.append({
                    'category': category,
                    'platform': platform,
                    'avg_discount': subset['discount_percent'].mean(),
                    'avg_price': subset['price'].mean(),
                    'product_count': len(subset),
                    'avg_rating': subset['rating'].mean(),
                    'price_min': subset['price'].min(),
                    'price_max': subset['price'].max()
                })
    
    stats_df = pd.DataFrame(stats)
    
    with open('category_platform_stats.pkl', 'wb') as f:
        pickle.dump(stats_df, f)
    
    print(f"✅ Created stats for {len(stats)} category-platform combinations")
    return stats_df

def train_discount_model(df, label_encoders):
    """Train model to predict discount percentage"""
    print("\n" + "="*70)
    print("TRAINING DISCOUNT PREDICTION MODEL (Regression)")
    print("="*70)
    
    feature_cols = ['platform_encoded', 'category_encoded', 'price', 
                    'rating', 'stock', 'price_range', 'rating_category', 'stock_status']
    
    X = df[feature_cols]
    y = df['discount_percent']
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    

    models = {
        'Linear Regression': LinearRegression(),
        'Random Forest': RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10),
        'Gradient Boosting': GradientBoostingRegressor(n_estimators=100, random_state=42, max_depth=5),
        'XGBoost': XGBRegressor(n_estimators=100, random_state=42, max_depth=6, learning_rate=0.1)
    }
    
    best_model = None
    best_score = -float('inf')
    best_name = ""
    
    for name, model in models.items():
        print(f"\nTraining {name}...")
        model.fit(X_train_scaled, y_train)
        
        y_pred = model.predict(X_test_scaled)
        
        mse = mean_squared_error(y_test, y_pred)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        print(f"  RMSE: {rmse:.4f}")
        print(f"  MAE: {mae:.4f}")
        print(f"  R² Score: {r2:.4f}")
        
        if r2 > best_score:
            best_score = r2
            best_model = model
            best_name = name
    
    print(f"\n🏆 Best Discount Model: {best_name} (R² = {best_score:.4f})")
    
    return best_model, scaler, feature_cols, best_name

def train_platform_model(df, label_encoders):
    """Train model to predict best platform"""
    print("\n" + "="*70)
    print("TRAINING PLATFORM PREDICTION MODEL (Classification)")
    print("="*70)
    

    feature_cols = ['category_encoded', 'price', 'discount_percent', 
                    'rating', 'stock', 'price_range', 'discount_effectiveness']
    
    X = df[feature_cols]
    y = df['platform_encoded']
    

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    

    model = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    
    print("\nTraining Random Forest Classifier...")
    model.fit(X_train_scaled, y_train)
    
    y_pred = model.predict(X_test_scaled)
    
    accuracy = accuracy_score(y_test, y_pred)
    print(f"  Accuracy: {accuracy:.4f}")
    print(f"\nClassification Report:")
    print(classification_report(y_test, y_pred, 
                                target_names=label_encoders['platform'].classes_))
    
    return model, scaler, feature_cols

def save_models(discount_model, discount_scaler, discount_features, discount_name,
                platform_model, platform_scaler, platform_features, label_encoders):
    """Save all trained models and preprocessing objects"""
    print("\n[Saving] Saving models and encoders...")
    

    with open('discount_model.pkl', 'wb') as f:
        pickle.dump(discount_model, f)
    print("✅ Discount model saved: discount_model.pkl")
    
    with open('discount_scaler.pkl', 'wb') as f:
        pickle.dump(discount_scaler, f)
    print("✅ Discount scaler saved: discount_scaler.pkl")
    
    with open('discount_features.pkl', 'wb') as f:
        pickle.dump(discount_features, f)
    print("✅ Discount features saved: discount_features.pkl")
    

    with open('platform_model.pkl', 'wb') as f:
        pickle.dump(platform_model, f)
    print("✅ Platform model saved: platform_model.pkl")
    
    with open('platform_scaler.pkl', 'wb') as f:
        pickle.dump(platform_scaler, f)
    print("✅ Platform scaler saved: platform_scaler.pkl")
    
    with open('platform_features.pkl', 'wb') as f:
        pickle.dump(platform_features, f)
    print("✅ Platform features saved: platform_features.pkl")
    

    with open('label_encoders.pkl', 'wb') as f:
        pickle.dump(label_encoders, f)
    print("✅ Label encoders saved: label_encoders.pkl")
        

    categories_platforms = {
        'categories': label_encoders['available_categories'],
        'platforms': label_encoders['available_platforms'],
        'category_mapping': label_encoders['category_mapping'],
        'platform_mapping': label_encoders['platform_mapping']
    }

    with open('categories_platforms.pkl', 'wb') as f:
        pickle.dump(categories_platforms, f)
    print("✅ Categories and platforms saved: categories_platforms.pkl") 
        

    metadata = {
        'discount_model_name': discount_name,
        'platform_model_name': 'Random Forest Classifier'
    }
    with open('model_metadata.pkl', 'wb') as f:
        pickle.dump(metadata, f)
    print("✅ Model metadata saved: model_metadata.pkl")

def main():
    print("="*70)
    print("PRODUCT DISCOUNT & PLATFORM PREDICTOR - ML MODEL TRAINING")
    print("="*70)
    

    print("\n[1/4] Loading data from database...")
    df = load_data_from_db()
    
    if df is None or len(df) == 0:
        print("❌ No data available. Please ensure products table has data.")
        return
    
    print(f"Loaded {len(df)} products from database")
    

    print("\n[2/4] Preprocessing data...")
    df, label_encoders = preprocess_data(df)
    
    
    print("\n[2/4] Preprocessing data...")
    df, label_encoders = preprocess_data(df)

    print("\n[2.5/4] Creating category-platform statistics...")
    stats_df = create_category_platform_stats(df)
    
    
    
    print("\n[3/4] Training discount prediction model...")
    discount_model, discount_scaler, discount_features, discount_name = train_discount_model(df, label_encoders)
    

    print("\n[3/4] Training platform prediction model...")
    platform_model, platform_scaler, platform_features = train_platform_model(df, label_encoders)
    

    print("\n[4/4] Saving models...")
    save_models(discount_model, discount_scaler, discount_features, discount_name,
                platform_model, platform_scaler, platform_features, label_encoders)
    

    print("\n" + "="*70)
    print("✅ TRAINING COMPLETED SUCCESSFULLY!")
    print("="*70)
    print(f"\n🎯 Discount Model: {discount_name}")
    print(f"🎯 Platform Model: Random Forest Classifier")
    print(f"📊 Total Products: {len(df)}")
    print(f"\n📦 Files saved:")
    print(f"   - discount_model.pkl")
    print(f"   - discount_scaler.pkl")
    print(f"   - discount_features.pkl")
    print(f"   - platform_model.pkl")
    print(f"   - platform_scaler.pkl")
    print(f"   - platform_features.pkl")
    print(f"   - label_encoders.pkl")
    print(f"   - model_metadata.pkl")
    print("\n✨ You can now run the Flask app with: python app.py")

if __name__ == "__main__":
    main()