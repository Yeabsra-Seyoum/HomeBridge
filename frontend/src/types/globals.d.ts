import type { Role, SignupIntent } from './auth';

// Types for the data HomeBridge keeps on Clerk users. publicMetadata can only
// be written by server code holding CLERK_SECRET_KEY.
declare global {
  interface UserPublicMetadata {
    role?: Role;
    onboardingComplete?: boolean;
  }

  interface SignUpUnsafeMetadata {
    phone?: string;
    signupIntent?: SignupIntent;
  }

  interface UserUnsafeMetadata {
    phone?: string;
    signupIntent?: SignupIntent;
  }

  // Set in the Clerk dashboard: Sessions → Customize session token →
  // { "metadata": "{{user.public_metadata}}" }
  interface CustomJwtSessionClaims {
    metadata?: {
      role?: Role;
      onboardingComplete?: boolean;
    };
  }
}

export {};
