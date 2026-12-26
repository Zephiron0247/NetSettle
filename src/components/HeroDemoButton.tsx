"use client";

export default function HeroDemoButton() {
  function handleClick() {
    document.getElementById("demo")?.scrollIntoView({ behavior: "smooth" });
    window.dispatchEvent(new Event("netsettle:pulse-demo"));
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="btn-filled inline-flex cursor-pointer items-center justify-center rounded-[8px] bg-accent px-6 py-2 text-base font-semibold text-on-accent"
    >
      Try the demo
    </button>
  );
}
