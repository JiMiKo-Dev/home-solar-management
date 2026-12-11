export const ErrorCode = {
  AuthAccountInactive: 'AUTH_ACCOUNT_INACTIVE',
  AuthInvalidCredentials: 'AUTH_INVALID_CREDENTIALS',
  AuthTokenExpired: 'AUTH_TOKEN_EXPIRED',
  AuthTokenInvalid: 'AUTH_TOKEN_INVALID',
  Forbidden: 'FORBIDDEN',
  LastSuperadminRequired: 'LAST_SUPERADMIN_REQUIRED',
  ResourceNotFound: 'RESOURCE_NOT_FOUND',
  UserEmailExists: 'USER_EMAIL_EXISTS',
  UserRoleForbidden: 'USER_ROLE_FORBIDDEN',
  ValidationFailed: 'VALIDATION_FAILED',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];
