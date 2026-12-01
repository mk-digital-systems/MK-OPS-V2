"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/safe-redirect";
import { isCaptchaError } from "@/lib/captcha";
import { userErrorMessage } from "@/lib/user-error";
import { TurnstileWidget, useTurnstile } from "@/components/auth/turnstile-widget";
import { loginSchema, type LoginFormValues } from "@/lib/validations/project";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BrandLogo } from "@/components/layout/brand-logo";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants/brand";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const captcha = useTurnstile();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
      options: captcha.options,
    });
    setLoading(false);
    // CAPTCHA jetonu tek kullanımlıktır: sonuç ne olursa olsun yeni doğrulama istenir.
    captcha.reset();

    if (error && isCaptchaError(error)) {
      toast.error("Güvenlik doğrulaması başarısız", { description: userErrorMessage(error) });
      return;
    }
    if (error) {
      toast.error("Giriş başarısız", {
        description: "E-posta veya şifre hatalı.",
      });
      return;
    }

    toast.success("Hoş geldiniz");
    const redirect = safeNextPath(searchParams.get("redirect"));
    router.push(redirect);
    router.refresh();
  }

  return (
    <Card className="w-full max-w-md border-border/70 shadow-xl">
      <CardHeader className="space-y-3">
        <BrandLogo size={56} priority />
        <div>
          <CardTitle className="text-2xl tracking-tight">Giriş Yap</CardTitle>
          <CardDescription>
            {APP_NAME} — {APP_TAGLINE}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-posta</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="ornek@mkdigital.com"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Şifre</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline"
              >
                Şifremi unuttum
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p className="text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>
          <TurnstileWidget captcha={captcha} />
          <p className="flex items-start gap-2 text-[12px] leading-5 text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Hesap güvenliğiniz için Cloudflare aracılığıyla otomatik bot kontrolü yapılmaktadır.
            </span>
          </p>
          <Button type="submit" className="w-full" disabled={loading || !captcha.ready}>
            {loading && <Loader2 className="animate-spin" />}
            Giriş Yap
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Hesabınız yok mu?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Kayıt olun
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
