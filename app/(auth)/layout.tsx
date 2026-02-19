import { Layers } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Left panel - branding */}
      <div className="hidden lg:flex flex-col w-120 bg-primary p-12 text-white justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold">Horizon</span>
        </div>

        <div>
          <h2 className="text-3xl font-bold leading-tight mb-4">
            Platform SaaS Multi-Tenant untuk bisnis modern
          </h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Kelola CRM, tim, dan langganan dalam satu platform yang aman, cepat, dan mudah digunakan.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4">
            {[
              { label: "Tenant Aktif", value: "2.4K+" },
              { label: "Leads Dikelola", value: "180K+" },
              { label: "Deals Ditutup", value: "34K+" },
              { label: "Uptime", value: "99.9%" },
            ].map((s) => (
              <div key={s.label} className="bg-white/10 rounded-xl p-4">
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-white/70 text-xs mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/50 text-xs">
          © {new Date().getFullYear()} Horizon. Hak cipta dilindungi.
        </p>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-foreground">Horizon</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
