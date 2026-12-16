from __future__ import annotations

import logging
import numpy as np
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


class EmbeddingEngine:
    """Singleton wrapper around SentenceTransformer('all-MiniLM-L6-v2') loaded once at startup."""

    MODEL_NAME = "all-MiniLM-L6-v2"

    def __init__(self, model_name: str = MODEL_NAME) -> None:
        self.model_name = model_name
        logger.info("Loading local SentenceTransformer model: %s", model_name)
        self.model = SentenceTransformer(model_name)

    def encode(self, texts: list[str]) -> np.ndarray:
        if not texts:
            return np.empty((0, 384), dtype=np.float32)
        cleaned = [t.strip() if t.strip() else "none" for t in texts]
        return self.model.encode(cleaned, normalize_embeddings=True, convert_to_numpy=True)

    def cosine_similarity_matrix(self, texts_a: list[str], texts_b: list[str]) -> np.ndarray:
        emb_a = self.encode(texts_a)
        emb_b = self.encode(texts_b)
        if emb_a.size == 0 or emb_b.size == 0:
            return np.zeros((len(texts_a), len(texts_b)), dtype=np.float32)
        return np.matmul(emb_a, emb_b.T)
