// components/users/UserListItem.tsx
"use client";
import { Button } from "react-bootstrap";
import { PencilSquare, Trash } from "react-bootstrap-icons";
import type { AuthUser } from "@/store/authusers/types";

type Props = { user: AuthUser; onEdit: () => void; onDelete: () => void };
export default function UserListItem({ user, onEdit, onDelete }: Props) {
  return (
    <div className="d-flex align-items-center p-2 border rounded mb-2 shadow-sm">
      <img
        src={user.profilepic}
        alt={user.name}
        style={{
          width: 50,
          height: 50,
          borderRadius: "50%",
          objectFit: "cover",
          marginRight: 15,
        }}
      />

      <div className="flex-grow-1">
        <div className="fw-bold">{user.name}</div>
        <div className="text-muted">{user.email}</div>
      </div>

      <Button size="sm" variant="outline-primary" className="me-2" onClick={onEdit}>
        <PencilSquare />
      </Button>
      <Button size="sm" variant="outline-danger" onClick={onDelete}>
        <Trash />
      </Button>
    </div>
  );
}
