// components/bookmarks/ThreeDotsMenu.tsx
"use client";
import { useState } from "react";
import { ThreeDotsVertical, PencilSquare, Trash, Star, StarFill } from "react-bootstrap-icons";
import Button from "react-bootstrap/Button";

type Props = { onEdit: () => void; onDelete: () => void; onFavorite: () => void; favorite?: boolean };
export default function ThreeDotsMenu({ onEdit, onDelete, onFavorite, favorite }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="position-relative">
      <Button variant="link" aria-label="Bookmark actions" aria-expanded={open} onClick={() => setOpen(!open)} className="p-1">
        <ThreeDotsVertical size={20} />
      </Button>

      {open && (
        <div
          className="position-absolute bg-white shadow rounded p-2"
          style={{ right: 0, top: 25, zIndex: 10, width: 140 }}
        >
          <button type="button" className="dropdown-item d-flex align-items-center gap-2" onClick={onEdit}>
            <PencilSquare /> Edit
          </button>
          <button type="button" className="dropdown-item d-flex align-items-center gap-2" onClick={onDelete}>
            <Trash /> Delete
          </button>
          <button type="button" className="dropdown-item d-flex align-items-center gap-2" onClick={onFavorite}>
            {favorite ? <StarFill color="gold" /> : <Star />} Favorite
          </button>
        </div>
      )}
    </div>
  );
}
