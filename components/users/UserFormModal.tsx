// components/users/UserFormModal.tsx
"use client";

import {
  Modal,
  Form,
  Button,
  Row,
  Col,
  Spinner
} from "react-bootstrap";

import { useState, useEffect } from "react";
import type { FormEvent } from "react";

import {
  addAuthUser,
  updateAuthUser,
} from "@/store/authusers/authusersactions";

import Avatar from "@/components/Avatar";
import { AVAILABLE_AVATARS } from "@/lib/avatars";
import { useToast } from "@/components/ToastMessage";
import { useAppDispatch } from "@/store/hooks";
import type { AuthUser, AuthUserInput } from "@/store/authusers/types";

type Props = { show: boolean; onHide: () => void; editingUser: AuthUser | null };
export default function UserFormModal({ show, onHide, editingUser }: Props) {
  const dispatch = useAppDispatch();
  const { showToast } = useToast();

  // ----------------------------
  // FORM STATE
  // ----------------------------
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    avatarKey: "",
    profilepic: "",
  });

  const [saving, setSaving] = useState(false);

  // ----------------------------
  // LOAD USER DATA FOR EDIT MODE
  // ----------------------------
  useEffect(() => {
    if (editingUser) {
      setForm({
        name: editingUser.name,
        email: editingUser.email,
        password: "",
        confirmPassword: "",
        avatarKey: editingUser.avatarKey || "",
        profilepic: editingUser.profilepic || "",
      });
    } else {
      setForm({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        avatarKey: "",
        profilepic: "",
      });
    }
  }, [editingUser, show]);

  // ----------------------------
  // SUBMIT HANDLER
  // ----------------------------
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);

    try {
      if (form.password && form.password !== form.confirmPassword) {
        showToast("Passwords do not match", "warning");
        setSaving(false);
        return;
      }

      // -------- Build Payload --------
      const payload: AuthUserInput = {
        name: form.name,
        email: form.email,
        avatarKey: form.avatarKey || undefined,
        profilepic: form.profilepic || undefined,
      };

      // Create (password required)
      if (!editingUser) {
        payload.password = form.password;
      }

      // Edit (password optional)
      if (editingUser && form.password) {
        payload.password = form.password;
      }

      // -------- Dispatch Action --------
      if (editingUser) {
        await dispatch(updateAuthUser(editingUser._id, payload));
        showToast("User updated successfully", "success");
      } else {
        await dispatch(addAuthUser(payload));
        showToast("User created successfully", "success");
      }

      onHide();
    } catch {
      showToast("Unable to save user", "danger");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{editingUser ? "Edit User" : "Create User"}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Row>
            {/* LEFT SIDE */}
            <Col md={7}>
              <Form.Group className="mb-2">
                <Form.Label>Name</Form.Label>
                <Form.Control
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </Form.Group>

              <Form.Group className="mb-2">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                />
              </Form.Group>

              <Form.Group className="mb-2">
                <Form.Label>
                  Password {editingUser ? "(optional)" : ""}
                </Form.Label>
                <Form.Control
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </Form.Group>

              <Form.Group className="mb-2">
                <Form.Label>Confirm Password</Form.Label>
                <Form.Control
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm({ ...form, confirmPassword: e.target.value })
                  }
                />
              </Form.Group>
            </Col>

            {/* RIGHT SIDE */}
            <Col md={5} className="text-center">
              <Form.Label htmlFor="user-avatar-select">Avatar</Form.Label>

              <div className="mb-3 d-flex justify-content-center">
                <Avatar
                  name={form.name || form.email || "User"}
                  avatarKey={form.avatarKey || undefined}
                  profilepic={form.profilepic || undefined}
                  size="lg"
                />
              </div>

              <Form.Select
                id="user-avatar-select"
                value={form.avatarKey}
                onChange={(e) => setForm({ ...form, avatarKey: e.target.value })}
              >
                <option value="">Initials (default)</option>
                {AVAILABLE_AVATARS.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>
            Cancel
          </Button>

          <Button
            type="submit"
            variant="primary"
            disabled={saving}
          >
            {saving ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                />{" "}
                {editingUser ? "Updating..." : "Creating..."}
              </>
            ) : editingUser ? (
              "Update"
            ) : (
              "Create"
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
