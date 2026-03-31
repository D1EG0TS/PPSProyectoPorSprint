export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

const STRONG_PASSWORD_MIN_LENGTH = 12;
const STRONG_PASSWORD_REQUIRE_SPECIAL = true;

export function validateStrongPassword(
  password: string,
): PasswordValidationResult {
  const errors: string[] = [];

  if (password.length < STRONG_PASSWORD_MIN_LENGTH) {
    errors.push(
      `La contraseña debe tener al menos ${STRONG_PASSWORD_MIN_LENGTH} caracteres`,
    );
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Debe contener al menos 1 mayúscula");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Debe contener al menos 1 minúscula");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Debe contener al menos 1 número");
  }

  if (
    STRONG_PASSWORD_REQUIRE_SPECIAL &&
    !/[!@#$%^&*(),.?":{}|<>]/.test(password)
  ) {
    errors.push("Debe contener al menos 1 carácter especial (!@#$%^&*(),.?)");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getStrongPasswordRequirements(): string[] {
  return [
    `Al menos ${STRONG_PASSWORD_MIN_LENGTH} caracteres`,
    "Al menos 1 mayúscula",
    "Al menos 1 minúscula",
    "Al menos 1 número",
    STRONG_PASSWORD_REQUIRE_SPECIAL
      ? "Al menos 1 carácter especial"
      : "Opcional: 1 carácter especial",
  ];
}
