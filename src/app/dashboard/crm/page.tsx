"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { PageHeader, Card, Button, EmptyState } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface Stage {
  id: string;
  name: string;
  color: string;
  _count: { opportunities: number };
}

interface Pipeline {
  id: string;
  name: string;
  stages: Stage[];
}

interface Opportunity {
  id: string;
  title: string;
  value: number;
  stageId: string;
  contact: { firstName: string | null; lastName: string | null; email: string };
}

export default function CrmPage() {
  const qc = useQueryClient();

  const { data: pipelines = [], isLoading: loadingP } = useQuery<Pipeline[]>({
    queryKey: ["pipelines"],
    queryFn: () => fetch("/api/pipelines").then((r) => r.json()),
  });

  const { data: opportunities = [], isLoading: loadingO } = useQuery<Opportunity[]>({
    queryKey: ["opportunities"],
    queryFn: () => fetch("/api/opportunities").then((r) => r.json()),
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, stageId }: { id: string; stageId: string }) =>
      fetch("/api/opportunities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, stageId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["opportunities"] });
      toast.success("Deal moved");
    },
  });

  const pipeline = pipelines[0];
  const isLoading = loadingP || loadingO;

  async function createPipeline() {
    const name = prompt("Pipeline name:");
    if (!name) return;
    await fetch("/api/pipelines", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    qc.invalidateQueries({ queryKey: ["pipelines"] });
    toast.success("Pipeline created");
  }

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageHeader title="CRM Pipeline" description="Drag-free kanban — move deals between stages" action={<Button onClick={createPipeline}>New Pipeline</Button>} />

      {!pipeline ? (
        <EmptyState title="No pipeline" description="Create a pipeline with default stages" />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {pipeline.stages.map((stage) => (
            <div key={stage.id} className="w-80 shrink-0">
              <div className="mb-3 flex items-center gap-2 px-1">
                <div className="h-2.5 w-2.5 rounded-full ring-2 ring-offset-2 ring-offset-background" style={{ backgroundColor: stage.color, boxShadow: `0 0 8px ${stage.color}40` }} />
                <h3 className="font-semibold">{stage.name}</h3>
                <Badge variant="secondary" className="ml-auto">{stage._count.opportunities}</Badge>
              </div>
              <div className="space-y-2 min-h-[200px] rounded-xl border border-dashed border-border/50 bg-card/30 p-2">
                {opportunities
                  .filter((o) => o.stageId === stage.id)
                  .map((o) => (
                    <Card key={o.id} className="!p-4 cursor-default">
                      <div className="font-medium text-sm">{o.title}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{o.contact.email}</div>
                      <div className="mt-2 text-sm font-semibold text-green-400">{formatCurrency(o.value)}</div>
                      <select
                        className="mt-3 w-full rounded-lg border border-border bg-background/50 px-2 py-1.5 text-xs"
                        value={o.stageId}
                        onChange={(e) => moveMutation.mutate({ id: o.id, stageId: e.target.value })}
                      >
                        {pipeline.stages.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </Card>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
