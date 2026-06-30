"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  organizationName: z.string().min(2),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Registration failed");
      setLoading(false);
      return;
    }
    toast.success("Account created!");
    router.push("/dashboard");
  }

  return (
    <div className="mesh-bg flex min-h-screen items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold">Start your free trial</h1>
          <p className="mt-1 text-muted-foreground">Ship your first client today</p>
        </div>
        <Card className="glass gradient-border border-0">
          <CardHeader>
            <CardTitle>Create account</CardTitle>
            <CardDescription>14-day trial · No credit card</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {(["name", "email", "password", "organizationName"] as const).map((field) => (
                <div key={field} className="space-y-2">
                  <Label htmlFor={field}>{field === "organizationName" ? "Business name" : field}</Label>
                  <Input id={field} type={field === "password" ? "password" : field === "email" ? "email" : "text"} {...register(field)} />
                  {errors[field] && <p className="text-xs text-red-400">{errors[field]?.message}</p>}
                </div>
              ))}
              <Button type="submit" variant="gradient" className="w-full" disabled={loading}>
                {loading ? "Creating..." : <>Get started <ArrowRight className="h-4 w-4" /></>}
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Have an account? <Link href="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
