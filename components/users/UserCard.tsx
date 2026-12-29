// components/users/UserCard.tsx
"use client";
import { Card, Button } from "react-bootstrap";
import { PencilSquare, Trash } from "react-bootstrap-icons";
import type { AuthUser } from "@/store/authusers/types";

type Props = { user: AuthUser; onEdit: () => void; onDelete: () => void };
export default function UserCard({ user, onEdit, onDelete }: Props) {
  return (
    <Card className="shadow-sm user-card h-100">
      <img
        src={
          user.profilepic ||
          "https://www.pngitem.com/pimgs/m/579-5798505_user-placeholder-svg-hd-png-download.png"
        }
        alt={user.name}
        style={{
          width: "100%",
          height: 200,
          objectFit: "cover",
        }}
      />

      <Card.Body>
        <Card.Title className="mb-1">{user.name}</Card.Title>
        <Card.Text className="text-muted text-truncate">{user.email}</Card.Text>
      </Card.Body>

      <Card.Footer className="d-flex justify-content-between">
        <Button
          size="sm"
          variant="outline-primary"
          aria-label={`Edit ${user.name}`}
          onClick={onEdit}
        >
          <PencilSquare />
        </Button>
        <Button
          size="sm"
          variant="outline-danger"
          aria-label={`Delete ${user.name}`}
          onClick={onDelete}
        >
          <Trash />
        </Button>
      </Card.Footer>
    </Card>
  );
}
