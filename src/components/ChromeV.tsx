/** O símbolo V em cromo, girando no próprio eixo. Camadas empilhadas em Z dão espessura. */
export function ChromeV({ className = "" }: { className?: string }) {
  const layers = [-5, -3.5, -2, -0.5, 0.5, 2, 3.5, 5];
  return (
    <div className={`[perspective:900px] ${className}`} aria-hidden="true">
      <div
        className="relative h-full w-full [transform-style:preserve-3d] motion-safe:animate-[spin-y_9s_linear_infinite]"
      >
        {layers.map((z, i) => {
          const edge = i !== 0 && i !== layers.length - 1;
          return (
            <span
              key={z}
              className={`logo-mask chrome absolute inset-0 ${edge ? "brightness-[0.55]" : "motion-safe:animate-[sheen_4.5s_ease-in-out_infinite]"}`}
              style={{
                ["--logo" as string]: "url(/brand/vixit-v.png)",
                transform: `translateZ(${z}px)`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
