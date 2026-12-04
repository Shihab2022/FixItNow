import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import SnapDiagnose from "@/components/ai/SnapDiagnose";
import { getMe } from "@/service/auth";

export default async function DiagnosePage() {
  const me = await getMe();
  const user = me?.data?.data || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header user={user || {}} />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <SnapDiagnose user={user} />
      </main>
      <Footer />
    </div>
  );
}
