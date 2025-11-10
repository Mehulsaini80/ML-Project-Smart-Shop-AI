import mysql.connector
import pandas as pd
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import MinMaxScaler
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
        connection.close()
        return df
        
    except Exception as e:
        print(f"❌ Error loading data: {e}")
        return None

def create_item_similarity_matrix(df):
    """
    Create item-item similarity matrix using product features
    Similar to collaborative filtering: "Products with similar features"
    """
    print("\n[Processing] Creating item-item similarity matrix...")
    

    feature_cols = ['price', 'discount_percent', 'rating', 'stock']
    

    scaler = MinMaxScaler()
    features_normalized = scaler.fit_transform(df[feature_cols])
    
 
    features_df = pd.DataFrame(
        features_normalized,
        columns=feature_cols,
        index=df['product_id']
    )
    
  
    similarity_matrix = cosine_similarity(features_df)
    

    similarity_df = pd.DataFrame(
        similarity_matrix,
        index=df['product_id'],
        columns=df['product_id']
    )
    
    print(f"✅ Similarity matrix created: {similarity_df.shape}")
    
    return similarity_df, features_df, scaler

def create_category_recommendations(df, similarity_df):
    """
    Create pre-computed recommendations for each category-platform-budget combination
    This makes real-time recommendations super fast
    """
    print("\n[Processing] Creating category-based recommendation mappings...")
    
    recommendations_map = {}
    

    budget_ranges = [
        (0, 1000, 'under_1k'),
        (1000, 5000, '1k_5k'),
        (5000, 15000, '5k_15k'),
        (15000, 30000, '15k_30k'),
        (30000, 100000, 'above_30k')
    ]
    
    for category in df['category'].unique():
        for platform in df['platform'].unique():
            for min_budget, max_budget, budget_key in budget_ranges:
                
          
                filtered = df[
                    (df['category'] == category) &
                    (df['platform'] == platform) &
                    (df['discounted_price'] >= min_budget) &
                    (df['discounted_price'] <= max_budget)
                ]
                
                if len(filtered) > 0:
            
                    top_products = filtered.nlargest(20, ['discount_percent', 'rating'])
                    
                    key = f"{category}_{platform}_{budget_key}"
                    recommendations_map[key] = top_products['product_id'].tolist()
                    
                    print(f"  {key}: {len(top_products)} products")
    
    print(f"\n✅ Created {len(recommendations_map)} recommendation mappings")
    return recommendations_map

def get_similar_products(product_id, similarity_df, df, n=10):
    """
    Get N most similar products to given product_id
    """
    if product_id not in similarity_df.index:
        return []
    
    # Get similarity scores for this product
    similarities = similarity_df[product_id].sort_values(ascending=False)
    
    # Exclude the product itself (similarity = 1.0)
    similarities = similarities[similarities.index != product_id]
    
    # Get top N similar products
    similar_product_ids = similarities.head(n).index.tolist()
    
    return similar_product_ids

def save_recommendation_models(similarity_df, recommendations_map, feature_scaler, df):
    """Save all recommendation models"""
    print("\n[Saving] Saving recommendation models...")
    
    # Save similarity matrix
    with open('item_similarity_matrix.pkl', 'wb') as f:
        pickle.dump(similarity_df, f)
    print("✅ Similarity matrix saved: item_similarity_matrix.pkl")
    
    # Save pre-computed recommendations
    with open('category_recommendations.pkl', 'wb') as f:
        pickle.dump(recommendations_map, f)
    print("✅ Category recommendations saved: category_recommendations.pkl")
    
    # Save feature scaler
    with open('recommendation_scaler.pkl', 'wb') as f:
        pickle.dump(feature_scaler, f)
    print("✅ Feature scaler saved: recommendation_scaler.pkl")
    
    # Save product metadata for quick lookup
    product_metadata = df[[
        'product_id', 'product_name', 'category', 'platform',
        'price', 'discount_percent', 'discounted_price', 'rating', 'stock'
    ]].set_index('product_id').to_dict('index')
    
    with open('product_metadata.pkl', 'wb') as f:
        pickle.dump(product_metadata, f)
    print("✅ Product metadata saved: product_metadata.pkl")

def main():
    print("="*70)
    print("SMART PRODUCT RECOMMENDATION SYSTEM - ML TRAINING")
    print("Item-Item Collaborative Filtering")
    print("="*70)
    
    # Load data
    print("\n[1/4] Loading data from database...")
    df = load_data_from_db()
    
    if df is None or len(df) == 0:
        print("❌ No data available. Please ensure products table has data.")
        return
    
    print(f"Loaded {len(df)} products from database")
    
    # Create similarity matrix
    print("\n[2/4] Creating item-item similarity matrix...")
    similarity_df, features_df, scaler = create_item_similarity_matrix(df)
    
    # Create category-based recommendations
    print("\n[3/4] Creating category-based recommendation mappings...")
    recommendations_map = create_category_recommendations(df, similarity_df)
    
    # Save models
    print("\n[4/4] Saving recommendation models...")
    save_recommendation_models(similarity_df, recommendations_map, scaler, df)
    
    # Test recommendations
    print("\n" + "="*70)
    print("TESTING RECOMMENDATIONS")
    print("="*70)
    
    sample_product = df.iloc[0]['product_id']
    similar = get_similar_products(sample_product, similarity_df, df, n=5)
    
    print(f"\nSample: Product ID {sample_product}")
    print(f"Similar products: {similar[:5]}")
    
    print("\n" + "="*70)
    print("✅ RECOMMENDATION SYSTEM TRAINING COMPLETED!")
    print("="*70)
    print(f"\n📊 Statistics:")
    print(f"   - Total Products: {len(df)}")
    print(f"   - Similarity Matrix: {similarity_df.shape[0]} x {similarity_df.shape[1]}")
    print(f"   - Pre-computed Recommendation Maps: {len(recommendations_map)}")
    print(f"\n📦 Files saved:")
    print(f"   - item_similarity_matrix.pkl")
    print(f"   - category_recommendations.pkl")
    print(f"   - recommendation_scaler.pkl")
    print(f"   - product_metadata.pkl")
    print("\n✨ You can now use the recommendation system in Flask!")

if __name__ == "__main__":
    main()