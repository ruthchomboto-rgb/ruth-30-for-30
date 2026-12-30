interface ButterfliesProps {
  enabled: boolean;
}

function MiniButterfly({
  className,
  size = 24,
  delay = '0s',
}: {
  className: string;
  size?: number;
  delay?: string;
}) {
  return (
    <div
      className={className}
      style={{ perspective: '180px', animationDelay: delay }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g className="wing-left" style={{ animationDelay: delay }}>
          <path
            d="M23.5 23C19 11 7 9.5 6 18.5C5.2 25 13 27 22.5 24.5"
            fill="#F6C8D6"
            fillOpacity="0.82"
            stroke="#DC9AB0"
            strokeWidth="0.9"
          />
          <path
            d="M22.5 25.5C15.5 27 10 33 13 37.5C15.8 41.5 22 36 23.5 26.5"
            fill="#F9DCE5"
            fillOpacity="0.8"
            stroke="#DC9AB0"
            strokeWidth="0.8"
          />
        </g>
        <g className="wing-right" style={{ animationDelay: delay }}>
          <path
            d="M24.5 23C29 11 41 9.5 42 18.5C42.8 25 35 27 25.5 24.5"
            fill="#F6C8D6"
            fillOpacity="0.82"
            stroke="#DC9AB0"
            strokeWidth="0.9"
          />
          <path
            d="M25.5 25.5C32.5 27 38 33 35 37.5C32.2 41.5 26 36 24.5 26.5"
            fill="#F9DCE5"
            fillOpacity="0.8"
            stroke="#DC9AB0"
            strokeWidth="0.8"
          />
        </g>
        <ellipse cx="24" cy="24.5" rx="1.1" ry="6.2" fill="#C78198" fillOpacity="0.7" />
        <path
          d="M23.4 18.5C22.2 15.6 20.6 14.3 19.6 14.1"
          stroke="#C78198"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
        <path
          d="M24.6 18.5C25.8 15.6 27.4 14.3 28.4 14.1"
          stroke="#C78198"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function Butterflies({ enabled }: ButterfliesProps) {
  if (!enabled) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-10"
      aria-hidden="true"
    >
      <MiniButterfly
        size={22}
        delay="0s"
        className="absolute top-[11%] right-[2.2%] opacity-65 butterfly-float-a hidden sm:block"
      />
      <MiniButterfly
        size={18}
        delay="1.8s"
        className="absolute top-[52%] right-[1.4%] opacity-55 butterfly-float-b hidden md:block"
      />
      <MiniButterfly
        size={19}
        delay="3.2s"
        className="absolute bottom-[14%] left-[268px] opacity-45 butterfly-float-c hidden xl:block"
      />
      <MiniButterfly
        size={17}
        delay="0.9s"
        className="absolute top-[74px] right-[12px] opacity-50 butterfly-float-a sm:hidden"
      />
    </div>
  );
}
