export default function BrandLogo({ size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';
  const textSize = size === 'sm' ? 'text-xl' : 'text-2xl';
  const gapSize = size === 'sm' ? 'gap-2.5' : 'gap-2.5';

  return (
    <span className={`inline-flex items-center ${gapSize} select-none`}>
      <svg
        viewBox="192 185 640 640"
        aria-hidden="true"
        className={`${iconSize} shrink-0`}
      >
        <defs>
          <linearGradient id="bubble-shading" gradientUnits="userSpaceOnUse" x1="300" y1="700" x2="800" y2="300">
            <stop offset="0" stopColor="#1b50f5" />
            <stop offset="0.2" stopColor="#1b50f5" />
            <stop offset="0.5" stopColor="#3979f3" />
            <stop offset="0.7" stopColor="#a0a99f" />
            <stop offset="0.9" stopColor="#ffd13b" />
            <stop offset="1" stopColor="#ffd13b" />
          </linearGradient>
        </defs>
        <g id="speech-bubble">
          <path fill="url(#bubble-shading)" d="M490 203H570C650 203 712 222 753 263 794 304 807 365 807 440 808 512 800 560 768 602 724 661 640 694 536 695 523 694 515 699 503 708L378 803C368 811 356 802 358 792L367 694C369 686 364 680 355 678 271 653 217 580 217 470 216 384 240 310 290 262 339 216 410 203 490 203Z" />
        </g>
        <g id="sparkles" fill="#fdfdfd">
          <path d="M583 312C584 310 586 311 587 314 592 340 595 364 606 384 621 410 650 424 695 434 698 435 699 437 695 438 650 448 621 463 606 488 595 508 592 532 587 550 586 553 584 553 583 550 578 523 575 499 564 483 549 460 521 447 474 438 470 437 470 435 474 434 521 424 549 410 564 384 575 364 578 340 583 312Z" />
          <path d="M438 454C439 451 440 451 441 454 445 472 448 485 457 495 466 504 479 509 494 512 497 513 497 514 494 515 479 519 466 523 457 533 448 542 445 555 441 569 440 572 439 572 438 569 434 555 431 542 422 533 413 523 400 519 385 515 382 514 382 513 385 512 400 509 413 504 422 495 431 485 434 472 438 454Z" />
        </g>
      </svg>
      <span className={`${textSize} font-extrabold tracking-tight`}>
        <span className="text-[#14305B]">Classify</span>
        <span className="text-[#E6B33D]">.IA</span>
      </span>
    </span>
  );
}

