import AuthLanding from "@/components/auth/AuthLanding";

/**
 * Always show public landing page first.
 * Login/Register actions are handled via popups.
 */
export default async function Home() {
  return <AuthLanding />;
}
