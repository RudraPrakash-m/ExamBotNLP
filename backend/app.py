# app.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pickle
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from fastapi.middleware.cors import CORSMiddleware

# -------------------------------
# Request model
# -------------------------------
class QueryRequest(BaseModel):
    query: str

# -------------------------------
# Initialize FastAPI
# -------------------------------
app = FastAPI(title="Exam Rule Bot API")


# Allow CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------
# Load pickled model data
# -------------------------------
with open("exam_bot.pkl", "rb") as f:
    model_data = pickle.load(f)

ml_model = model_data["ml_model"]
embed_model_name = model_data["embed_model_name"]
question_embeddings = model_data["question_embeddings"]
questions = model_data["questions"]
answers = model_data["answers"]

# Reload embedding model
embed_model = SentenceTransformer(embed_model_name)

# -------------------------------
# Hybrid answer function
# -------------------------------
def get_answer(user_query: str, nb_threshold=0.30, emb_threshold=0.50) -> str:
    # ML prediction
    pred_proba = ml_model.predict_proba([user_query])[0]
    nb_max_proba = max(pred_proba)
    nb_pred_index = pred_proba.argmax()

    # Embedding prediction
    user_embedding = embed_model.encode([user_query])
    similarities = cosine_similarity(user_embedding, question_embeddings)[0]
    emb_max_score = max(similarities)
    emb_pred_index = similarities.argmax()

    # Decision logic
    if emb_max_score >= emb_threshold:
        return answers[emb_pred_index]
    if nb_max_proba >= nb_threshold:
        return answers[nb_pred_index]

    return "Sorry, I don't have the answer. Please raise your hand and an invigilator will assist you."

# -------------------------------
# API Endpoints
# -------------------------------
@app.get("/")
def root():
    return {"message": "Exam Bot API is running!"}

@app.post("/get-answer")
def answer_query(request: QueryRequest):
    query_text = request.query.strip()
    if not query_text:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
    answer = get_answer(query_text)
    return {"query": query_text, "answer": answer}


# uvicorn app:app --reload