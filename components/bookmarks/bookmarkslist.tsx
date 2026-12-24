"use client";

import { useEffect, useState } from "react";
import { Button, Form, InputGroup, Pagination, Row, Col } from "react-bootstrap";
import { Grid3x3GapFill, ListUl, PlusLg } from "react-bootstrap-icons";
import BookmarkListItem from "@/components/bookmarks/BookmarkListItem";
import BookmarkCard from "@/components/bookmarks/BookmarkCard";
import BookmarkFormModal from "@/components/bookmarks/BookmarkFormModal";
import { EmptyState, ErrorState, LoadingState } from "@/components/FeedbackState";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Bookmark } from "@/store/bookmarks/types";
import {
  deleteBookmark,
  fetchBookmarks,
  toggleFavorite,
} from "@/store/bookmarks/actions";

type BookmarkSort = "recent" | "title" | "favorites";

export default function BookmarksPage() {
  const dispatch = useAppDispatch();
  const { list, loading, error, meta } = useAppSelector((state) => state.bookmarks);

  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<BookmarkSort>("recent");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Bookmark | null>(null);
  const limit = 6;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    dispatch(fetchBookmarks(page, limit, debouncedSearch, sort, controller.signal));
    return () => controller.abort();
  }, [dispatch, page, limit, debouncedSearch, sort]);

  const openCreate = () => {
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (item: Bookmark) => {
    setEditing(item);
    setShowModal(true);
  };

  const refreshCurrentPage = () => {
    dispatch(fetchBookmarks(page, limit, debouncedSearch, sort));
  };

  const handleDelete = async (id: string) => {
    const deleted = await dispatch(deleteBookmark(id));
    if (!deleted) return;
    if (list.length === 1 && page > 1) {
      setPage((current) => current - 1);
      return;
    }
    refreshCurrentPage();
  };

  const handleFavorite = async (item: Bookmark) => {
    const saved = await dispatch(toggleFavorite(item._id, !item.favorite));
    if (saved) refreshCurrentPage();
  };

  const hasBookmarks = meta.total > 0 || list.length > 0;
  const totalPages = Math.max(1, meta.totalPages ?? 1);
  const firstPage = Math.max(1, page - 2);
  const lastPage = Math.min(totalPages, page + 2);

  return (
    <div className="py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h3 className="fw-bold mb-0">My Bookmarks</h3>
        <Button onClick={openCreate}>
          <PlusLg className="me-1" aria-hidden="true" /> New Bookmark
        </Button>
      </div>

      <div className="bookmarkToolbar d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <InputGroup className="bookmarkSearch">
          <Form.Control
            type="search"
            aria-label="Search bookmarks"
            placeholder="Search bookmarks…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <Form.Select
            aria-label="Sort bookmarks"
            value={sort}
            onChange={(event) => setSort(event.target.value as BookmarkSort)}
          >
            <option value="recent">Recently updated</option>
            <option value="title">Title A to Z</option>
            <option value="favorites">Favorites first</option>
          </Form.Select>
          <div className="d-flex gap-1" role="group" aria-label="Bookmark layout">
            <Button
              type="button"
              variant={view === "list" ? "primary" : "outline-primary"}
              onClick={() => setView("list")}
              aria-label="List view"
              aria-pressed={view === "list"}
              title="List view"
            >
              <ListUl aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant={view === "grid" ? "primary" : "outline-primary"}
              onClick={() => setView("grid")}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              title="Grid view"
            >
              <Grid3x3GapFill aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refreshCurrentPage} />}

      {loading ? (
        <LoadingState label="Loading bookmarks" />
      ) : error && !list.length ? null : !hasBookmarks ? (
        <EmptyState
          id="bookmarks-empty-title"
          title={debouncedSearch ? "No bookmarks match your search" : "No bookmarks yet"}
          description={debouncedSearch ? "Try a different search term." : "Save a link to keep useful pages close at hand."}
          action={debouncedSearch ? (
            <Button type="button" variant="outline-secondary" onClick={() => setSearch("")}>Clear search</Button>
          ) : (
            <Button onClick={openCreate}><PlusLg className="me-1" aria-hidden="true" /> Add your first bookmark</Button>
          )}
        />
      ) : view === "list" ? (
        <div>
          {list.map((item) => (
            <BookmarkListItem
              key={item._id}
              item={item}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item._id)}
              onFavorite={() => handleFavorite(item)}
            />
          ))}
        </div>
      ) : (
        <Row className="g-3">
          {list.map((item) => (
            <Col xs={12} md={6} xl={4} key={item._id}>
              <BookmarkCard
                item={item}
                onEdit={() => openEdit(item)}
                onDelete={() => handleDelete(item._id)}
                onFavorite={() => handleFavorite(item)}
              />
            </Col>
          ))}
        </Row>
      )}

      {!loading && hasBookmarks && totalPages > 1 && (
        <div className="d-flex justify-content-center mt-3">
          <Pagination className="flex-wrap">
            <Pagination.First disabled={page === 1} onClick={() => setPage(1)} />
            <Pagination.Prev disabled={page === 1} onClick={() => setPage((current) => current - 1)} />
            {Array.from({ length: lastPage - firstPage + 1 }, (_, index) => firstPage + index).map((pageNumber) => (
              <Pagination.Item
                key={pageNumber}
                active={pageNumber === page}
                onClick={() => setPage(pageNumber)}
                aria-label={`Page ${pageNumber}`}
              >
                {pageNumber}
              </Pagination.Item>
            ))}
            <Pagination.Next disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} />
            <Pagination.Last disabled={page === totalPages} onClick={() => setPage(totalPages)} />
          </Pagination>
        </div>
      )}

      {showModal && (
        <BookmarkFormModal
          show={showModal}
          editing={editing}
          onSaved={() => {
            setPage(1);
            dispatch(fetchBookmarks(1, limit, debouncedSearch, sort));
          }}
          onClose={() => {
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
}
