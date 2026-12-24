import { useEffect, useState, FormEvent } from "react";
import { Modal, Button, Form, Alert } from "react-bootstrap";
import { addBookmark, updateBookmark } from "@/store/bookmarks/actions";
import { Bookmark } from "@/store/bookmarks/types";
import { useAppDispatch } from "@/store/hooks";

interface BookmarkFormModalProps {
  show: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: Bookmark | null;
}

export default function BookmarkFormModal({
  show,
  onClose,
  onSaved,
  editing,
}: BookmarkFormModalProps) {
  const dispatch = useAppDispatch();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    link: "",
    description: "",
    category: "",
  });

  useEffect(() => {
    setError("");
    if (editing) {
      setForm({
        title: editing.title,
        link: editing.link,
        description: editing.description ?? "",
        category: editing.category ?? "",
      });
    } else {
      setForm({ title: "", link: "", description: "", category: "" });
    }
  }, [editing]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const saved = editing
        ? await dispatch(updateBookmark(editing._id, form))
        : await dispatch(addBookmark(form));
      if (saved) {
        onSaved();
        onClose();
      }
      else setError("We couldn't save this bookmark. Check your connection and try again.");
    } catch {
      setError("We couldn't save this bookmark. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      show={show}
      onHide={() => !saving && onClose()}
      centered
      backdrop={saving ? "static" : true}
      keyboard={!saving}
    >
      <Form onSubmit={submit}>
        <Modal.Header closeButton={!saving}>
          <Modal.Title>{editing ? "Edit Bookmark" : "Add Bookmark"}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {error && <Alert variant="danger" role="alert">{error}</Alert>}
          <Form.Group className="mb-2">
            <Form.Label>Title</Form.Label>
            <Form.Control
              required
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label>Link</Form.Label>
            <Form.Control
              required
              type="url"
              placeholder="https://example.com"
              value={form.link}
              onChange={(event) => setForm({ ...form, link: event.target.value })}
            />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Category</Form.Label>
            <Form.Control
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            />
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
