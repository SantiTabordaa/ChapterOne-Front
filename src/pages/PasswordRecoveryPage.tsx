import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ForgotPasswordRequest } from "../api/auth";
import "../components/AuthForm.css";

const PasswordRecoveryPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Ingresá tu correo electrónico.");
      return;
    }

    setLoading(true);
    try {
      const data = await ForgotPasswordRequest(trimmedEmail);
      setSuccessMessage(
        data.message ||
          "Si el correo electrónico está registrado, recibirás un enlace para restablecer tu contraseña.",
      );
      setEmail("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo enviar la solicitud. Intentá nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Recuperar Contraseña</h2>

        {successMessage ? (
          <div className="auth-success-alert" role="status">
            {successMessage}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p
              style={{
                color: "var(--muted)",
                textAlign: "center",
                marginBottom: "1.5rem",
              }}
            >
              Ingresá tu correo y te enviaremos un enlace para restablecer la
              contraseña.
            </p>

            {error && (
              <div className="auth-error-alert" role="alert">
                {error}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <button
              type="submit"
              className="primary auth-button"
              disabled={loading}
            >
              {loading ? "Enviando..." : "Enviar Enlace"}
            </button>
          </form>
        )}

        <div className="form-footer">
          <Link to="/login">Volver a Iniciar Sesión</Link>
        </div>
      </div>
    </div>
  );
};

export default PasswordRecoveryPage;
