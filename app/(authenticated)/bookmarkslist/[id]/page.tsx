"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import { ErrorState, LoadingState } from "@/components/FeedbackState";
import { useToast } from "@/components/ToastMessage";

interface BookmarkDetail {
  _id: string;
  title: string;
  link: string;
  description?: string;
  category?: string;
  tags?: string[];
  favorite?: boolean;
  isRead?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export default function BookmarkDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [bookmark, setBookmark] = useState<BookmarkDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookmark = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`/api/bookmarks/${params.id}`, { credentials: "include" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Failed to load bookmark");
        return;
      }
      setBookmark(json.data);
    } catch {
      setError("Failed to load bookmark");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadBookmark();
  }, [loadBookmark]);

  const toggleField = async (field: "favorite" | "isRead") => {
    if (!bookmark) return;
    const nextValue = !bookmark[field];
    const res = await fetch(`/api/bookmarks/${bookmark._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ [field]: nextValue }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setBookmark(json.data);
      showToast("Bookmark updated", "success");
    }
  };

  const handleCopyLink = async () => {
    if (!bookmark) return;
    await navigator.clipboard.writeText(bookmark.link);
    showToast("Link copied to clipboard", "success");
  };

  const handleDelete = async () => {
    if (!bookmark) return;
    const res = await fetch(`/api/bookmarks/${bookmark._id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      showToast("Bookmark deleted", "success");
      router.push("/bookmarkslist");
    }
  };

  if (loading) return <LoadingState label="Loading bookmark..." />;
  if (error || !bookmark) return <ErrorState message={error || "Bookmark not found"} onRetry={loadBookmark} />;

  return (
    <div className="py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <Link href="/bookmarkslist" className="btn btn-outline-secondary btn-sm">
          ← Back to Bookmarks
        </Link>
        <div className="d-flex flex-wrap gap-2">
          <Button size="sm" variant="outline-secondary" onClick={handleCopyLink}>
            Copy Link
          </Button>
          <Button
            size="sm"
            variant={bookmark.favorite ? "warning" : "outline-warning"}
            onClick={() => toggleField("favorite")}
          >
            {bookmark.favorite ? "Favorited" : "Favorite"}
          </Button>
          <Button
            size="sm"
            variant={bookmark.isRead ? "success" : "outline-success"}
            onClick={() => toggleField("isRead")}
          >
            {bookmark.isRead ? "Read" : "Mark as Read"}
          </Button>
          <Button size="sm" variant="outline-danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>

      <Card className="surface-card">
        <Card.Body>
          <h1 className="h3 mb-2">{bookmark.title}</h1>
          <p className="mb-3">
            <a href={bookmark.link} target="_blank" rel="noopener noreferrer">
              {bookmark.link}
            </a>
          </p>
          {bookmark.description && <p className="text-muted">{bookmark.description}</p>}
          <div className="d-flex flex-wrap gap-2 mb-3">
            {bookmark.category && <Badge bg="primary">{bookmark.category}</Badge>}
            {(bookmark.tags ?? []).map((t) => (
              <Badge key={t} bg="secondary">{t}</Badge>
            ))}
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
