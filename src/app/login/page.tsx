import { Suspense } from "react";
import { FactoryAuthLayout } from "@/components/factory/FactoryAuthLayout";
import { FactoryLoginForm } from "@/components/factory/FactoryLoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F5F2] font-ui text-sm text-[#5A564E]">
          Carregando…
        </div>
      }
    >
      <FactoryAuthLayout>
        <FactoryLoginForm />
      </FactoryAuthLayout>
    </Suspense>
  );
}
