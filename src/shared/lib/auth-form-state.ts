/** Only public feedback crosses the Server Action boundary, never passwords. */
export type AuthFormState = {
  message?: string;
  verificationEmail?: string;
};
