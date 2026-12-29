"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import { ErrorState, LoadingState } from "@/components/FeedbackState";
import { useToast } from "@/components/ToastMessage";

interface IngredientItem {
  name: string;
  amount: number;
}

interface RecipeDetail {
  _id: string;
  name: string;
  description?: string;
  imagePath?: string;
  ingredients?: IngredientItem[];
  favorite?: boolean;
  tags?: string[];
}

export default function RecipeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scale, setScale] = useState(1);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const loadRecipe = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`/api/recipes/${params.id}`, { credentials: "include" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Failed to load recipe");
        return;
      }
      setRecipe(json.data);
    } catch {
      setError("Failed to load recipe");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadRecipe();
  }, [loadRecipe]);

  const handleDuplicate = async () => {
    if (!recipe) return;
    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: `${recipe.name} (Copy)`,
          description: recipe.description,
          imagePath: recipe.imagePath,
          ingredients: recipe.ingredients ?? [],
          tags: recipe.tags ?? [],
          favorite: false,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json?.error?.message || "Failed to duplicate recipe", "danger");
        return;
      }
      showToast("Recipe duplicated", "success");
      router.push(`/recipes/${json.data._id}`);
    } catch {
      showToast("Failed to duplicate recipe", "danger");
    }
  };

  const handleDelete = async () => {
    if (!recipe) return;
    try {
      const res = await fetch(`/api/recipes/${recipe._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        showToast("Failed to delete recipe", "danger");
        return;
      }
      showToast("Recipe deleted", "success");
      router.push("/recipes");
    } catch {
      showToast("Failed to delete recipe", "danger");
    }
  };

  if (loading) return <LoadingState label="Loading recipe..." />;
  if (error || !recipe) return <ErrorState message={error || "Recipe not found"} onRetry={loadRecipe} />;

  return (
    <div className="py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <Link href="/recipes" className="btn btn-outline-secondary btn-sm">
          ← Back to Recipes
        </Link>
        <div className="d-flex gap-2">
          <Button size="sm" variant="outline-primary" onClick={handleDuplicate}>
            Duplicate
          </Button>
          <Button size="sm" variant="outline-danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>

      <Card className="surface-card">
        {recipe.imagePath && (
          <Card.Img
            variant="top"
            src={recipe.imagePath}
            alt={recipe.name}
            style={{ maxHeight: 320, objectFit: "cover" }}
          />
        )}
        <Card.Body>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <h1 className="h3 mb-0">{recipe.name}</h1>
            {recipe.favorite && <Badge bg="warning" text="dark">Favorite</Badge>}
          </div>
          {recipe.description && <p className="text-muted">{recipe.description}</p>}

          {Array.isArray(recipe.tags) && recipe.tags.length > 0 && (
            <div className="d-flex flex-wrap gap-1 mb-3">
              {recipe.tags.map((t) => (
                <Badge key={t} bg="secondary">{t}</Badge>
              ))}
            </div>
          )}

          <div className="d-flex align-items-center gap-2 mb-3">
            <span className="fw-semibold">Scale:</span>
            {[0.5, 1, 2].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={scale === s ? "primary" : "outline-secondary"}
                onClick={() => setScale(s)}
              >
                {s}x
              </Button>
            ))}
          </div>

          <h2 className="h5">Ingredients</h2>
          {Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 ? (
            <div className="d-flex flex-column gap-2">
              {recipe.ingredients.map((ing, idx) => {
                const key = `${ing.name}-${idx}`;
                const scaled = Number((Number(ing.amount || 0) * scale).toFixed(2));
                return (
                  <Form.Check
                    key={key}
                    id={`ing-${idx}`}
                    type="checkbox"
                    checked={!!checked[key]}
                    onChange={() => setChecked((prev) => ({ ...prev, [key]: !prev[key] }))}
                    label={
                      <span className={checked[key] ? "text-decoration-line-through text-muted" : ""}>
                        {ing.name} — {scaled}
                      </span>
                    }
                  />
                );
              })}
            </div>
          ) : (
            <p className="text-muted mb-0">No ingredients listed.</p>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
