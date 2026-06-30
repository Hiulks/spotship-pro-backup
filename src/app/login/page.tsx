"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Shield, Zap, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useLocale } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/language-switcher";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().email(t("login.email")),
        password: z.string().min(4, t("login.password")),
      }),
    [t]
  );

  type FormData = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "demo@flonkstack.io", password: "demo1234" },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error(t("login.invalid"));
      setLoading(false);
      return;
    }
    toast.success(t("login.welcome"));
    router.refresh();
    router.push("/dashboard");
  }

  const features = [
    { icon: Zap, text: t("login.feat1") },
    { icon: Globe, text: t("login.feat2") },
    { icon: Shield, text: t("login.feat3") },
  ];

  return (
    <div className="mesh-bg flex min-h-screen">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold">Flonkstack Pro</span>
          </div>
          <LanguageSwitcher />
        </div>

        <div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            {t("login.heroTitle")}<br />
            <span className="gradient-text">{t("login.heroHighlight")}</span><br />
            {t("login.heroEnd")}
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">{t("login.heroDesc")}</p>
          <div className="mt-10 grid gap-4">
            {features.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                {text}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">{t("login.copyright")}</p>
      </motion.div>

      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <div className="mb-4 lg:hidden">
          <LanguageSwitcher compact />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 lg:hidden text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold">Flonkstack Pro</h1>
          </div>

          <Card className="glass gradient-border border-0 shadow-2xl shadow-primary/10">
            <CardHeader>
              <CardTitle>{t("login.title")}</CardTitle>
              <CardDescription>{t("login.subtitle")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t("login.email")}</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">{t("login.password")}</Label>
                  <Input id="password" type="password" {...register("password")} />
                  {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
                </div>
                <Button type="submit" variant="gradient" className="w-full" disabled={loading}>
                  {loading ? t("login.signingIn") : (
                    <>{t("common.continue")} <ArrowRight className="h-4 w-4" /></>
                  )}
                </Button>
                <p className="text-center text-xs text-muted-foreground">{t("common.demo")}</p>
              </form>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("login.noAccount")}{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              {t("login.startTrial")}
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
