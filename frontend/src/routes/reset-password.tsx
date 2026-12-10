import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, api } from "#/lib/api";
import { resetPasswordSchema } from "#/lib/auth-schemas";
import type { ResetPasswordValues } from "#/lib/auth-schemas";
import Navbar from "#/components/Navbar";
import { AuthLayout, FieldError, FormAlert } from "#/components/AuthLayout";
import { SlowServerNotice } from "#/components/SlowServerNotice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password · Kalora" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // null until read on the client; '' when the link carries no token.
  const [token, setToken] = useState<string | null>(null);
  const [serverError, setServerError] = useState("");

  // The token is in the URL fragment (#token=…), which browsers never send to
  // servers. It is read once and removed from the address bar and history.
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );
    setToken(value ?? "");
    if (value) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data: ResetPasswordValues) => {
    if (!token) return;
    setServerError("");
    try {
      await api.auth.resetPassword({ token, password: data.password });
      queryClient.removeQueries();
      void navigate({ to: "/dashboard" });
    } catch (error) {
      setServerError(
        error instanceof ApiError && error.status === 400
          ? "This reset link is invalid or has expired. Ask for a new one."
          : error instanceof ApiError && error.status === 429
            ? "Too many attempts. Wait a few minutes and try again."
            : "Couldn't change your password. Try again.",
      );
    }
  };

  if (token === "") {
    return (
      <>
        <Navbar />
        <AuthLayout
          title="This link doesn't work."
          intro="Open the link from the email again, or ask for a new one."
        >
          <Link to="/forgot-password" className="link-inline">
            Send a new reset link
          </Link>
        </AuthLayout>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <AuthLayout
        title="Choose a new password."
        intro="You'll be signed out everywhere else and logged in here."
      >
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-6"
        >
          <FormAlert message={serverError} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">New password</Label>
            <Input
              {...register("password")}
              id="password"
              type="password"
              autoComplete="new-password"
              autoFocus
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <FieldError
              id="password-error"
              message={errors.password?.message}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              {...register("confirmPassword")}
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword ? "confirm-error" : undefined
              }
            />
            <FieldError
              id="confirm-error"
              message={errors.confirmPassword?.message}
            />
          </div>
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={token === null}
            className="w-full"
          >
            Save new password
          </Button>
          <SlowServerNotice waiting={isSubmitting} />
        </form>
      </AuthLayout>
    </>
  );
}
