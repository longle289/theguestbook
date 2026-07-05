"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="bg-gradient-brand rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-gold/25 hover:opacity-90"
    >
      🖨️ Print
    </button>
  );
}
