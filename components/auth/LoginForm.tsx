"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { loginSchema } from "@/utils/validationSchemas";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store/store";
import { loginRequest } from "@/store/auth/authactions";
import { useRouter } from "next/navigation";
import Link from "next/link";

import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Spinner from "react-bootstrap/Spinner";

import PasswordInput from "@/components/PasswordInput";
import { useToast } from "@/components/ToastMessage";

interface LoginFormData {
  email: string;
  password: string;
}

export default function LoginForm() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { showToast } = useToast();

  const { loading, error, isAuthenticated } = useSelector(
    (state: RootState) => state.auth
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginFormData>({
    resolver: yupResolver(loginSchema),
    mode: "onChange",
  });

  /** 🔒 Redirect after login */
  useEffect(() => {
    if (isAuthenticated) {
      const requested = new URLSearchParams(window.location.search).get("redirect");
      const destination = requested?.startsWith("/") && !requested.startsWith("//")
        ? requested
        : "/home";
      router.replace(destination);
    }
  }, [isAuthenticated, router]);

  /** ❗ Fix: Only depend on error, NOT showToast */
  useEffect(() => {
    if (error) {
      showToast(error, "danger");
    }
  }, [error, showToast]);

  const onSubmit = (data: LoginFormData) => {
    dispatch(loginRequest(data.email, data.password));
  };

  return (
    <Form onSubmit={handleSubmit(onSubmit)}>
      {/* Email */}
      <Form.Group className="mb-3" controlId="login-email">
        <Form.Label>Email</Form.Label>
        <Form.Control
          type="email"
          placeholder="Enter email"
          autoComplete="off"
          {...register("email")}
          isInvalid={!!errors.email}
        />
        <Form.Control.Feedback type="invalid">
          {errors.email?.message}
        </Form.Control.Feedback>
      </Form.Group>

      {/* Password */}
      <Form.Group className="mb-3" controlId="login-password">
        <Form.Label>Password</Form.Label>
        <PasswordInput
          register={register("password")}
          error={errors.password}
          placeholder="Enter password"
        />
      </Form.Group>

      <div className="d-flex justify-content-end mb-3">
        <Link href="/forgot-password" className="small text-decoration-none">
          Forgot password?
        </Link>
      </div>

      {/* Submit */}
      <Button
        variant="primary"
        type="submit"
        className="w-100 d-flex align-items-center justify-content-center"
        disabled={!isValid || loading}
      >
        {loading ? (
          <>
            <Spinner animation="border" size="sm" className="me-2" />
            Logging in...
          </>
        ) : (
          "Login"
        )}
      </Button>
    </Form>
  );
}
