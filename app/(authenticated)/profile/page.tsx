"use client";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store/store";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  changePassword,
  clearPasswordMessages,
} from "@/store/auth/authactions";
import { LOGIN_SUCCESS } from "@/store/auth/authtypes";
import { useToast } from "@/components/ToastMessage";
import Avatar from "@/components/Avatar";
import AvatarPickerModal from "@/components/AvatarPickerModal";

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, user, loading, error, successMessage } = useSelector(
    (state: RootState) => state.auth
  );
  const { showToast } = useToast();

  // 🔹 Local state for form fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // 🔹 Validation states
  const [isCurrentPasswordValid, setIsCurrentPasswordValid] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [doPasswordsMatch, setDoPasswordsMatch] = useState(false);

  // show password change form
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Avatar picker state
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);

  // 🔹 Run validation whenever values change
  useEffect(() => {
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$/;
    if (!loading && !isAuthenticated) {
      router.push("/auth");
    }

    // 🔹 Validate password rules
    setIsCurrentPasswordValid(passwordRegex.test(currentPassword));
    setIsPasswordValid(passwordRegex.test(password));
    setDoPasswordsMatch(password !== "" && password === confirmPassword);
  }, [isAuthenticated, loading, router, currentPassword, password, confirmPassword]);

  // ✅ Separate effect for success & error handling
  useEffect(() => {
    if (successMessage) {
      showToast(successMessage, "success");
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      // Optional: clear message after showing
      dispatch(clearPasswordMessages());
    }

    if (error) {
      showToast(error, "danger");
      dispatch(clearPasswordMessages());
    }
  }, [successMessage, error, dispatch, showToast]);

  const isFormValid =
    isCurrentPasswordValid && isPasswordValid && doPasswordsMatch;

  // ✅ Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid) {
      showToast("Please check your password rules or matching.", "warning");
      return;
    }

    dispatch(changePassword(currentPassword, password, confirmPassword));
  };

  // ✅ Show password change form
  const handleShowPasswordForm = () => {
    setShowPasswordForm(true);
  };

  // ✅ Handle avatar selection from picker
  const handleAvatarSelect = async (avatarKey: string) => {
    try {
      const response = await fetch("/api/profile/avatar", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ avatarKey }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Failed to update avatar");
      }

      const responseJson = await response.json();
      const resolvedAvatarKey =
        responseJson?.data?.avatarKey || responseJson?.avatarKey || avatarKey;

      const updatedUser = {
        ...(user ?? {}),
        avatarKey: resolvedAvatarKey,
      };

      dispatch({ type: LOGIN_SUCCESS, payload: updatedUser });
      localStorage.setItem("loginUser", JSON.stringify(updatedUser));

      showToast("Avatar updated successfully!", "success");
    } catch (error: unknown) {
      showToast(error instanceof Error ? error.message : "Failed to update avatar", "danger");
      throw error;
    }
  };

  const handleLogoutAll = async () => {
    try {
      const res = await fetch("/api/auth/logout-all", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        showToast("Failed to sign out of all sessions", "danger");
        return;
      }
      localStorage.removeItem("loginUser");
      router.replace("/auth");
    } catch {
      showToast("Failed to sign out of all sessions", "danger");
    }
  };

  if (loading || !isAuthenticated) {
    return null;
  }

  return (
    <div className="container mt-5">
      <h1></h1>
      {user && (
        <>
          <Row className="g-4">
            <Col md={6}>
              <Card style={{ width: "40rem" }}>
                <Card.Body>
                  <div className="d-flex align-items-center justify-content-between mb-4">
                    {/* Left: Profile details */}
                    <div className="me-1 flex-grow-1">
                      <Card.Title>My Profile</Card.Title>
                      <div className="profile-details mb-3">
                        <p className="mb-1">
                          <strong>Username:</strong> {user.name}
                        </p>
                        <p className="mb-1">
                          <strong>Email:</strong> {user.email}
                        </p>
                        <p className="mb-3">
                          <strong>Last Updated:</strong>{" "}
                          {user.updatedAt
                            ? new Date(user.updatedAt).toLocaleString(
                                undefined,
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )
                            : "N/A"}
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleShowPasswordForm}
                      >
                        Change Password
                      </Button>
                    </div>

                    {/* Right: Profile image */}
                    <div className="text-center">
                      <Avatar
                        avatarKey={user.avatarKey}
                        profilepic={user.profilepic}
                        name={user.name}
                        size="lg"
                      />
                      <p className="mt-2 mb-3 small text-muted">
                        {user.avatarKey ? "SVG Avatar" : user.profilepic ? "Legacy Profile Pic" : "Initials"}
                      </p>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setShowAvatarPickerModal(true)}
                      >
                        Change Avatar
                      </Button>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            {showPasswordForm && (
              <Col md={6}>
                <Card style={{ width: "40rem" }}>
                  <Card.Body>
                    <Form>
                      <Card.Title className="mb-3">Change Password</Card.Title>
                      <Form.Group
                        as={Row}
                        className="mb-3"
                        controlId="formCurrentPassword"
                      >
                        <Form.Label column sm="4">
                          Current Password
                        </Form.Label>
                        <Col sm="8">
                          <Form.Control
                            type="password"
                            placeholder="Enter Current Password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            isInvalid={
                              currentPassword !== "" && !isCurrentPasswordValid
                            }
                          />
                          <Form.Control.Feedback type="invalid">
                            Password must be at least 8 characters, contain one
                            uppercase letter and one special character.
                          </Form.Control.Feedback>
                        </Col>
                      </Form.Group>

                      <Form.Group
                        as={Row}
                        className="mb-3"
                        controlId="formPassword"
                      >
                        <Form.Label column sm="4">
                          New Password
                        </Form.Label>
                        <Col sm="8">
                          <Form.Control
                            type="password"
                            placeholder="Enter New Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            isInvalid={password !== "" && !isPasswordValid}
                          />
                          <Form.Control.Feedback type="invalid">
                            Password must be at least 8 characters, contain one
                            uppercase letter and one special character.
                          </Form.Control.Feedback>
                        </Col>
                      </Form.Group>

                      <Form.Group
                        as={Row}
                        className="mb-3"
                        controlId="formConfirmPassword"
                      >
                        <Form.Label column sm="4">
                          Confirm Password
                        </Form.Label>
                        <Col sm="8">
                          <Form.Control
                            type="password"
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            isInvalid={
                              confirmPassword !== "" && !doPasswordsMatch
                            }
                          />
                          <Form.Control.Feedback type="invalid">
                            Passwords do not match.
                          </Form.Control.Feedback>
                        </Col>
                      </Form.Group>
                      {/* Submit Button */}
                      <div className="d-flex flex-wrap gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          type="submit"
                          disabled={!isFormValid}
                          onClick={handleSubmit}
                        >
                          Update Password
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          type="button"
                          onClick={handleLogoutAll}
                        >
                          Sign out all sessions
                        </Button>
                      </div>
                    </Form>
                  </Card.Body>
                </Card>
              </Col>
            )}
          </Row>
        </>
      )}

      {/* Avatar Picker Modal */}
      <AvatarPickerModal
        show={showAvatarPickerModal}
        onClose={() => setShowAvatarPickerModal(false)}
        onSelect={handleAvatarSelect}
        currentAvatarKey={user?.avatarKey}
        userName={user?.name}
      />
    </div>
  );
}
