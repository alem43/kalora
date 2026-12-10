import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, api } from "#/lib/api";
import { forgotPasswordSchema } from "#/lib/auth-schemas";
import type { ForgotPasswordValues } from "#/lib/auth-schemas";
import Navbar from "#/components/Navbar";
import { AuthLayout, FieldError, FormAlert } from "#/components/AuthLayout";
import { SlowServerNotice } from "#/components/SlowServerNotice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset your password · Kalora" }] }),
  component: RouteComponent,
});

function RouteComponent() {
  const [serverError, setServerError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordValues) => {
    setServerError("");
    try {
      await api.auth.forgotPassword({ email: data.email });
      setSentTo(data.email);
    } catch (error) {
      setServerError(
        error instanceof ApiError && error.status === 429
          ? "Too many requests. Wait a while and try again."
          : "Couldn't send the email. Try again.",
      );
    }
  };

  return (
    <>
      <Navbar />
      <AuthLayout
        title="Forgot your password?"
        intro="Enter the email you signed up with and we'll send you a link to choose a new one."
      >
        {sentTo ? (
          <div className="flex flex-col gap-6" role="status">
            <p className="text-[1.0625rem] text-ink">
              If an account uses <strong>{sentTo}</strong>, a reset link is on
              its way. It works once and expires in 30 minutes.
            </p>
            <p className="text-base text-ink-soft">
              Nothing after a few minutes? Check your spam folder, or{" "}
              <button
                type="button"
                className="link-inline"
                onClick={() => setSentTo("")}
              >
                try another email
              </button>
              .
            </p>
            <Link to="/login" className="link-inline self-start">
              Back to log in
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-6"
          >
            <FormAlert message={serverError} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                {...register("email")}
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>
            <Button type="submit" loading={isSubmitting} className="w-full">
              Send reset link
            </Button>
            <SlowServerNotice waiting={isSubmitting} />
            <p className="text-base text-ink-soft">
              Remembered it?{" "}
              <Link to="/login" className="link-inline">
                Log in
              </Link>
            </p>
          </form>
        )}
      </AuthLayout>
    </>
  );
}
