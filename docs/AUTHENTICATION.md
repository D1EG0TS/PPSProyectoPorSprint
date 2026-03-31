# ExProof Authentication System

## Overview

This document describes the complete authentication and authorization system implemented in the ExProof monorepo.

## Architecture

### Packages

- `@exproof/schemas` - Zod schemas for validation
- `@exproof/auth` - Authentication utilities and middleware
- `@exproof/email` - Email service with Resend integration
- `@exproof/ui` - Design system components
- `@exproof/api` - Fastify backend API
- `@exproof/web` - Next.js frontend

## Authentication Flow

### Registration

1. User submits registration form (email, password, firstName, lastName)
2. Backend validates input with Zod schema
3. Password is hashed with bcrypt (12 rounds)
4. User is created in database with unverified email status
5. Email verification token is generated and sent via Resend
6. Access and refresh tokens are returned

### Login

1. User submits credentials (email, password)
2. Backend validates credentials
3. If 2FA is enabled, return partial success requiring 2FA code
4. Generate access token (JWT, 15min) and refresh token (JWT, 7 days)
5. Refresh token is stored in HttpOnly cookie
6. Return user data and tokens

### Token Refresh

1. Client sends refresh request with HttpOnly cookie
2. Backend validates refresh token
3. If valid, issue new access token (token rotation)
4. Invalidate old refresh token
5. Return new tokens

### Password Reset

1. User submits email for password reset
2. Backend generates reset token (1 hour expiry)
3. Email sent with reset link containing token
4. User clicks link and submits new password
5. Backend validates token and updates password

### Email Verification

1. New user receives verification email
2. User clicks verification link with token
3. Backend validates token and marks email as verified

### Two-Factor Authentication (2FA)

1. User enables 2FA from settings
2. Backend generates TOTP secret and QR code
3. User scans QR code with authenticator app
4. User verifies with code to complete setup
5. On login, after password, user must enter 2FA code

## API Endpoints

### Authentication

| Method | Endpoint                    | Description             |
| ------ | --------------------------- | ----------------------- |
| POST   | `/auth/register`            | Register new user       |
| POST   | `/auth/login`               | Login user              |
| POST   | `/auth/logout`              | Logout user             |
| POST   | `/auth/refresh`             | Refresh access token    |
| GET    | `/auth/me`                  | Get current user        |
| GET    | `/auth/sessions`            | List active sessions    |
| DELETE | `/auth/sessions/:id`        | Revoke specific session |
| POST   | `/auth/sessions/revoke-all` | Revoke all sessions     |

### Password Reset

| Method | Endpoint                       | Description            |
| ------ | ------------------------------ | ---------------------- |
| POST   | `/auth/password-reset/request` | Request password reset |
| POST   | `/auth/password-reset/confirm` | Confirm new password   |

### Email Verification

| Method | Endpoint             | Description               |
| ------ | -------------------- | ------------------------- |
| POST   | `/auth/email/verify` | Verify email token        |
| POST   | `/auth/email/resend` | Resend verification email |

### 2FA

| Method | Endpoint            | Description         |
| ------ | ------------------- | ------------------- |
| GET    | `/auth/2fa/status`  | Get 2FA status      |
| POST   | `/auth/2fa/setup`   | Generate 2FA secret |
| POST   | `/auth/2fa/verify`  | Verify 2FA code     |
| POST   | `/auth/2fa/disable` | Disable 2FA         |

## Security Features

### Password Policy

- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Token Configuration

- Access token expiry: 15 minutes
- Refresh token expiry: 7 days
- Password reset token expiry: 1 hour
- Email verification token expiry: 24 hours

### Security Headers

- CORS configured for frontend origin
- Rate limiting on auth endpoints (5 requests per minute)
- HttpOnly cookies for refresh tokens
- Secure flag in production

## Middleware

### `requireAuth`

Requires valid access token.

### `requireRole(level)`

Requires minimum role level.

### `requireMinLevel(level)`

Requires minimum permission level.

### `requirePermissions(...perms)`

Requires all specified permissions.

### `requireAnyPermission(...perms)`

Requires any of the specified permissions.

### `requireModuleAccess(module)`

Requires access to specified module.

## Frontend Pages

### Login (`/login`)

- Email and password input
- "Forgot password" link
- "Register" link
- Error display for invalid credentials
- Loading state during submission

### Register (`/register`)

- First name and last name
- Email input
- Password with strength indicator
- Password confirmation
- "Login" link
- Terms acceptance checkbox (optional)

### Forgot Password (`/forgot-password`)

- Email input
- Success message after submission
- Link back to login

### Reset Password (`/forgot-password/reset`)

- Token validation from URL
- New password input
- Password confirmation
- Success redirect to login

### Verify Email (`/verify-email`)

- Token validation from URL
- Success/error display
- Link to login

## Environment Variables

### API

```env
DATABASE_URL=postgresql://...
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret
RESEND_API_KEY=re_xxxxx
FRONTEND_URL=http://localhost:3000
```

### Web

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Testing

Run tests with:

```bash
pnpm test           # Run all tests
pnpm test:api      # Run API tests
pnpm test:web      # Run web tests
pnpm test:ui       # Run UI tests
pnpm test:coverage  # Run with coverage
```
