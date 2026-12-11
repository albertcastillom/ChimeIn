import { useState } from "react";


export default function EmailAuthForm({ mode, isSubmitting, onSubmit, onModeChange, onForgotPassword}) {

  const [validationError, setValidationError] = useState("");

  const isSignUp = mode === "sign-up";

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");
    const confirmPassword = formData.get("confirm-password");
    
    if (isSignUp && password !== confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    onSubmit({
      username: formData.get("username")?.trim() ?? "",
      email: formData.get("email")?.trim() ?? "",
      password,
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="account-fields" disabled={isSubmitting}>
        <legend>{isSignUp ? "Create an account" : "Sign in with email"}</legend>

        {isSignUp && (
          <label>
            Username
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
            />
          </label>
        )}

        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={6}
            required
          />
        </label>

        {!isSignUp && (
          <button
            type="button"
            className="account-link-button"
            onClick={(event) => onForgotPassword(event.currentTarget.form.email.value.trim())}
          >
            Forgot password?
          </button>
        )}

        {isSignUp && (
        <label>
          Confirm Password
          <input
            type="password"
            name="confirm-password"
            autoComplete={"new-password"}
            minLength={6}
            required
          />
        </label>
        )}

        {validationError && (
          <p className="account-form-error" role="alert">
            {validationError}
          </p>
        )}

        <button className="header-btn" type="submit">
          {isSubmitting ? "Please wait..." : isSignUp ? "Sign up" : "Sign in"}
        </button>

        <p className="account-switch-mode">
          {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
          <button
            type="button"
            className="account-link-button"
            onClick={() => onModeChange(isSignUp ? "sign-in" : "sign-up")}
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </button>
        </p>
      </fieldset>
    </form>
  );
}
