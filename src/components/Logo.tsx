// NetSettle mark and name. Dark parts follow the text color, so both themes work.
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-semibold">
      <svg viewBox="52 46 773 772" className="h-7 w-7" aria-hidden="true">
        <path fill="currentColor" d="M52 88C52 62 68 46 94 46H220C238 46 250 52 262 66L567 377H415L234 198V818H94C68 818 52 802 52 776ZM283 317L650 679L825 506V776C825 802 808 818 783 818H668C648 818 636 812 622 798L283 468ZM643 46H783C808 46 825 62 825 88V359L643 180Z" />
        <path fill="#F4B905" d="M513 251H643L825 433L650 608L584 543L637 488H527L415 377H638Z" />
      </svg>
      NetSettle
    </span>
  );
}
