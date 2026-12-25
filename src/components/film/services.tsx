import { cn } from "@/lib/cn";
import { image } from "@/lib/format";
import type { Service } from "@/lib/types";

export function ServiceLogo({ service, size = 22 }: { service: Service; size?: number }) {
  if (!service.logo) return <span className="text-[13px] text-linen">{service.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image(service.logo, "w92")}
      alt={service.name}
      title={service.name}
      width={size}
      height={size}
      loading="lazy"
      className="rounded-tag text-transparent"
      style={{ width: size, height: size }}
    />
  );
}

/** Where it streams in Ireland, or a plain word that it doesn't. */
export function ServiceLogos({ services, className }: { services: Service[]; className?: string }) {
  if (!services.length) return <p className={cn("text-[13px] leading-[22px] text-ash", className)}>Not streaming here</p>;
  const shown = services.slice(0, 4);
  return (
    <p className={cn("flex items-center gap-1.5", className)}>
      {shown.map((s) => (
        <ServiceLogo key={s.id} service={s} />
      ))}
      {services.length > shown.length && (
        <span className="numeric text-[13px] text-ash">+{services.length - shown.length}</span>
      )}
    </p>
  );
}
