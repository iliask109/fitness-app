/**
 * Personal mode: the site is for its owner only. With sign-up closed, the sign-in page offers no
 * "Sign up" tab. The real lock is in Supabase (Authentication -> Sign In / Providers -> "Allow new users
 * to sign up" off); this only hides the form. Set to true to open the app to new users again.
 */
export const SIGNUPS_OPEN = false;
