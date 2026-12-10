import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ResetPasswordRequest } from "../api/auth";
import "../components/AuthForm.css";

const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;

const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token")?.trim() || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(() => {
      navigate("/login");
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [successMessage, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!PASSWORD_POLICY_REGEX.test(newPassword)) {
      setError(
        "La contraseña debe tener al menos 8 caracteres, una letra mayúscula y una minúscula.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const data = await ResetPasswordRequest(token, newPassword);
      setSuccessMessage(
        data.message || "Tu contraseña ha sido restablecida correctamente.",
      );
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo restablecer la contraseña. Intentá nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Restablecer Contraseña</h2>

        {!token ? (
          <>
            <div className="auth-error-alert" role="alert">
              El enlace de recuperación es inválido o está incompleto.
            </div>
            <div className="form-footer">
              <p>
                <Link to="/password-recovery">Solicitar un nuevo enlace</Link>
              </p>
              <p>
                <Link to="/login">Volver a Iniciar Sesión</Link>
              </p>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="auth-error-alert" role="alert">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="auth-success-alert" role="status">
                {successMessage} Redirigiendo al inicio de sesión...
              </div>
            )}

            {!successMessage && (
              <>
                <div className="form-group">
                  <label htmlFor="newPassword">Nueva contraseña</label>
                  <input
                    type="password"
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                  <p className="password-hint">
                    Mínimo 8 caracteres, al menos una letra mayúscula y una
                    minúscula.
                  </p>
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirmar contraseña</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary auth-button"
                  disabled={loading}
                >
                  {loading ? "Guardando..." : "Cambiar Contraseña"}
                </button>
              </>
            )}

            <div className="form-footer">
              {error && (
                <p>
                  <Link to="/password-recovery">Solicitar un nuevo enlace</Link>
                </p>
              )}
              <p>
                <Link to="/login">Volver a Iniciar Sesión</Link>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
