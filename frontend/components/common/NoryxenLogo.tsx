interface NoryxenLogoProps {
  className?: string;
  showWordmark?: boolean;
}

const CUSTOM_LOGO_SRC = '/assets/aistudio/Logo_Correios_Gerae_Bauru_549506b0.png';

export function NoryxenLogo({ className = '' }: NoryxenLogoProps) {
  return (
    <span
      className={`inline-flex items-center rounded-xl bg-white px-3 py-1.5 shadow-sm shrink-0 ${className}`}
    >
      <img
        src={CUSTOM_LOGO_SRC}
        alt="Correios GERAE BAURU"
        className="h-10 sm:h-12 w-auto object-contain select-none"
      />
    </span>
  );
}
