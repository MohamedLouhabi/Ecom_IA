import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

// verified, on-topic photography per page
const IMAGES: Record<string, { src: string; caption: string }> = {
  login: {
    src: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1000&auto=format&fit=crop",
    caption: "Back among good company.",
  },
  signup: {
    src: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?q=80&w=1000&auto=format&fit=crop",
    caption: "A place for the things you keep.",
  },
  forgot: {
    src: "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?q=80&w=1000&auto=format&fit=crop",
    caption: "It happens to the best of us.",
  },
  reset: {
    src: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1000&auto=format&fit=crop",
    caption: "A fresh page.",
  },
};

/**
 * Split-screen shell for auth pages: form on the left, on-topic photography
 * on the right (hidden on mobile).
 */
export function AuthShell({
  title,
  subtitle,
  image,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  image: keyof typeof IMAGES;
  children: ReactNode;
}) {
  const img = IMAGES[image] ?? IMAGES.login;
  return (
    <div className="mx-auto grid min-h-[calc(100vh-8rem)] w-full max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:items-center">
      <div className="animate-fade-up mx-auto w-full max-w-md">
        <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-stone-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>

      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-3xl lg:block">
        <Image
          src={img.src}
          alt=""
          fill
          sizes="(max-width: 1024px) 0px, 50vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        <div className="absolute bottom-7 left-7 right-7 text-white">
          <p className="font-serif text-2xl font-semibold">Solstice</p>
          <p className="mt-1 text-sm text-white/80">{img.caption}</p>
        </div>
      </div>
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-zinc-900 underline underline-offset-4 transition-colors hover:text-zinc-600"
    >
      {children}
    </Link>
  );
}
