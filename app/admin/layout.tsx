import { AdminChrome } from "@/components/AdminChrome";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? "admin@soka";
  const initials = email.slice(0, 2).toUpperCase();

  return (
    <AdminChrome email={email} initials={initials}>
      {children}
    </AdminChrome>
  );
}
