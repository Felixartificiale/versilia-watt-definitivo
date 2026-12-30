"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-[#4a5f34] px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
    >
      Stampa / Salva PDF
    </button>
  );
}
