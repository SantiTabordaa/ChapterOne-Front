const BACKEND_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

type LoginRequest = {
  username: string;
  password: string;
};
type RegisterRequest = {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  profileImage: File | null;
};

export async function LoginRequest(data: LoginRequest) {
  const response = await fetch(`${BACKEND_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    if (response.status === 401) {
      throw new Error(
        errorData?.message && errorData.message !== "Unauthorized"
          ? errorData.message
          : "Usuario o contraseña incorrectos.",
      );
    }
    throw new Error(
      errorData?.message || `Error al iniciar sesión (${response.status}).`,
    );
  }

  const text = await response.json();
  return text;
}

export async function RegisterRequest(data: RegisterRequest) {
  const formData = new FormData();

  if (data.nombre) formData.append("nombre", data.nombre);
  formData.append("apellido", data.apellido);
  formData.append("email", data.email);
  formData.append("username", data.username);
  formData.append("password", data.password);

  if (data.profileImage) {
    formData.append("profileImage", data.profileImage);
  }

  const response = await fetch(`${BACKEND_BASE}/api/auth/register`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    if (response.status === 409) {
      throw new Error(
        errorData?.message && errorData.message !== "Conflict"
          ? errorData.message
          : "El nombre de usuario o el correo electrónico ya están registrados.",
      );
    }

    const errorMessage =
      errorData?.message || `Ocurrió un error al registrar (${response.status}).`;

    throw new Error(errorMessage);
  }

  const text = await response.json();
  return text;
}

export async function ForgotPasswordRequest(email: string): Promise<{ message: string }> {
  const response = await fetch(`${BACKEND_BASE}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const fieldError =
      errorData?.errors && typeof errorData.errors === "object"
        ? Object.values(errorData.errors)[0]
        : null;
    throw new Error(
      (typeof fieldError === "string" ? fieldError : null) ||
        errorData?.message ||
        `No se pudo procesar la solicitud (${response.status}).`,
    );
  }

  return response.json();
}

export async function ResetPasswordRequest(
  token: string,
  newPassword: string,
): Promise<{ message: string }> {
  const response = await fetch(`${BACKEND_BASE}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const fieldError =
      errorData?.errors && typeof errorData.errors === "object"
        ? Object.values(errorData.errors)[0]
        : null;
    throw new Error(
      (typeof fieldError === "string" ? fieldError : null) ||
        errorData?.message ||
        `No se pudo restablecer la contraseña (${response.status}).`,
    );
  }

  return response.json();
}
