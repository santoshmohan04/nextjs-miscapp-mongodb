"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Unable to request reset");
      } else {
        setMessage(json.data?.message || "Reset instructions generated.");
        if (json.data?.resetToken) {
          setToken(json.data.resetToken);
        }
        setStep("reset");
      }
    } catch {
      setError("Network error while requesting reset");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Unable to reset password");
      } else {
        setMessage(json.data?.message || "Password reset successfully.");
      }
    } catch {
      setError("Network error while resetting password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div style={{ maxWidth: "460px", margin: "60px auto" }}>
        <Card className="shadow-lg p-4 rounded-4">
          <h1 className="h4 mb-3">Reset Password</h1>
          {error && <Alert variant="danger">{error}</Alert>}
          {message && <Alert variant="success">{message}</Alert>}

          {step === "request" ? (
            <Form onSubmit={handleRequest}>
              <Form.Group className="mb-3" controlId="forgot-email">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your account email"
                />
              </Form.Group>
              <Button type="submit" className="w-100" disabled={loading}>
                {loading ? "Sending..." : "Request Reset Token"}
              </Button>
            </Form>
          ) : (
            <Form onSubmit={handleReset}>
              <Form.Group className="mb-3" controlId="reset-token">
                <Form.Label>Reset Token</Form.Label>
                <Form.Control
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                />
              </Form.Group>
              <Form.Group className="mb-3" controlId="reset-password">
                <Form.Label>New Password</Form.Label>
                <Form.Control
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 chars, 1 uppercase, 1 symbol"
                />
              </Form.Group>
              <Button type="submit" className="w-100" disabled={loading}>
                {loading ? "Resetting..." : "Reset Password"}
              </Button>
            </Form>
          )}

          <div className="mt-3 text-center">
            <Link href="/auth">Back to Sign In</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
