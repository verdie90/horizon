"use client";

import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { Deal } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Avatar } from "@/components/ui/Avatar";

const STAGES = [
  { id: "prospect", label: "Prospek", color: "border-blue-400" },
  { id: "proposal", label: "Proposal", color: "border-yellow-400" },
  { id: "negotiation", label: "Negosiasi", color: "border-purple-400" },
  { id: "won", label: "Menang", color: "border-green-400" },
  { id: "lost", label: "Kalah", color: "border-red-400" },
];

export default function PipelinePage() {
  const { data: deals, loading } = useTenantCollection<Deal>("deals");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Pipeline CRM</h1>
        <p className="text-sm text-muted-foreground">Tampilan Kanban untuk deals Anda</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const stageDeals = deals.filter((d) => d.stage === stage.id);
          const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0);

          return (
            <div key={stage.id} className="shrink-0 w-72">
              <div className={`flex items-center justify-between mb-3 pb-2 border-b-2 ${stage.color}`}>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{stage.label}</h3>
                  <span className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded-full">
                    {stageDeals.length}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{formatCurrency(totalValue)}</span>
              </div>

              <div className="space-y-3 min-h-50">
                {loading
                  ? Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)
                  : stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      >
                        <h4 className="text-sm font-medium text-foreground mb-2">{deal.title}</h4>
                        <div className="flex items-center gap-2 mb-3">
                          <Avatar name={deal.contactName} size="xs" />
                          <span className="text-xs text-muted-foreground">{deal.contactName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">
                            {formatCurrency(deal.value, deal.currency)}
                          </span>
                          <StatusBadge status={deal.stage} />
                        </div>
                      </div>
                    ))}

                {!loading && stageDeals.length === 0 && (
                  <div className="flex items-center justify-center h-24 border-2 border-dashed border-border rounded-xl">
                    <p className="text-xs text-muted-foreground">Tidak ada deals</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
