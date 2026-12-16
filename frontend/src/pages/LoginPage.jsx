import { useState } from 'react';
import { AlertaErro } from '../components/EstadoLista.jsx';
import { login } from '../services/auth.service.js';

const REMEMBER_EMAIL_KEY = 'classify_lembrar_email';

function IlustracaoAcesso() {
  return (
    <svg
      viewBox="0 0 280 192"
      aria-hidden="true"
      className="relative z-10 w-full max-w-[300px]"
    >
      {/* Floating check badge */}
      <circle cx="58" cy="36" r="14" fill="#F4C14F" />
      <path
        d="M52.5 36.5l3.7 3.7 7.3-7.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Floating padlock badge */}
      <circle cx="204" cy="24" r="17" fill="#14305B" />
      <rect
        x="197.5"
        y="22.5"
        width="13"
        height="10.5"
        rx="2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.9"
      />
      <path
        d="M200 22.5v-2.6a4 4 0 0 1 8 0v2.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="204" cy="27.5" r="1.2" fill="#FFFFFF" />

      {/* Decorative dots */}
      <circle cx="24" cy="118" r="4.5" fill="#F4C14F" />
      <circle cx="248" cy="72" r="2.6" fill="#14305B" />
      <circle cx="262" cy="120" r="2.5" fill="#F4C14F" />
      <circle cx="248" cy="140" r="3" fill="#14305B" />

      <defs>
        <linearGradient id="screenFrame" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#062247" />
          <stop offset="1" stopColor="#001536" />
        </linearGradient>
        <linearGradient id="browserFill" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#e7eefc" />
          <stop offset="1" stopColor="#d9e7ff" />
        </linearGradient>
        <linearGradient id="warmCard" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffd34d" />
          <stop offset=".5" stopColor="#ffb52e" />
          <stop offset="1" stopColor="#ffa01b" />
        </linearGradient>
        <linearGradient id="warmCardGlow" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffdc65" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffc13b" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="darkCard" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#07366b" />
          <stop offset="1" stopColor="#00234d" />
        </linearGradient>
        <linearGradient id="keyboardRim" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#dce6f8" />
          <stop offset=".65" stopColor="#a7b8d8" />
          <stop offset="1" stopColor="#6b80a9" />
        </linearGradient>
        <linearGradient id="keyboardDeck" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b5c4df" />
          <stop offset="1" stopColor="#d0dcf2" />
        </linearGradient>
        <linearGradient id="trackpad" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#8b9fc4" />
          <stop offset="1" stopColor="#c0d0ed" />
        </linearGradient>
        <linearGradient id="frontEdge" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#6b7fa5" />
          <stop offset=".06" stopColor="#b4c4e0" />
          <stop offset=".5" stopColor="#8b9fc4" />
          <stop offset=".94" stopColor="#b4c4e0" />
          <stop offset="1" stopColor="#6b7fa5" />
        </linearGradient>
        <linearGradient id="metalEdge" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#e0e9f8" />
          <stop offset=".12" stopColor="#6b80a9" />
          <stop offset=".5" stopColor="#d0ddf3" />
          <stop offset=".9" stopColor="#e0e9f8" />
          <stop offset="1" stopColor="#6b80a9" />
        </linearGradient>
      </defs>

      <g id="dispositivos" transform="translate(36, 20) scale(0.20)">
        <g id="laptop-display-frame">
          <path fill="#b9c7e0" stroke="#7c8daf" d="M206 241H802C821 241 836 255 836 274V650C836 669 822 683 803 683H205C186 683 172 669 172 650V274C172 255 186 241 206 241Z" strokeWidth="1" />
          <path fill="url(#screenFrame)" stroke="#3c527b" d="M207 244H801C819 244 833 257 833 275V649C833 667 820 680 802 680H206C188 680 175 667 175 649V275C175 257 189 244 207 244Z" strokeWidth="1" />
          <path fill="none" stroke="#dce5f5" strokeOpacity=".65" d="M207 245H801C818 245 832 258 832 275V649C832 666 819 679 802 679H206C189 679 176 666 176 649V275C176 258 190 245 207 245Z" strokeWidth="1" />
          <circle cx="505" cy="260" r="4" fill="#7c91b8" stroke="#b0c0dc" strokeWidth="1" />
        </g>

        <g id="browser-window">
          <path fill="url(#browserFill)" d="M210 273H797C803 273 807 277 807 283V633C807 639 803 643 797 643H211C205 643 201 639 201 633V283C201 277 205 273 210 273Z" />
          <g id="browser-window-controls">
            <circle cx="235" cy="304" r="10" fill="#ff6058" stroke="#fff" strokeWidth="1" />
            <circle cx="266" cy="304" r="10" fill="#ffb91e" stroke="#fff" strokeWidth="1" />
            <circle cx="296" cy="304" r="10" fill="#00b27b" stroke="#fff" strokeWidth="1" />
          </g>
        </g>

        <g id="webpage">
          <path fill="#fff" d="M234 333H777C787 333 794 340 794 350V603C794 613 787 620 777 620H234C225 620 218 613 218 603V350C218 340 225 333 234 333Z" />
          <g id="webpage-banner">
            <path fill="url(#warmCard)" stroke="#ffb52e" d="M266 358H440C449 358 456 365 456 374V489C456 498 449 505 440 505H266C257 505 250 498 250 489V374C250 365 257 358 266 358Z" strokeWidth="1" />
            <path fill="url(#warmCardGlow)" d="M266 358H314L250 485V374C250 365 257 358 266 358Z" />
            <path fill="#ffa51c" opacity=".2" d="M456 414V489C456 498 449 505 440 505H388Z" />
          </g>
          <g id="webpage-content">
            <path fill="#e9eef9" d="M503 393H750C759 393 765 400 765 409V483C765 493 759 500 750 500H503C494 500 487 493 487 483V409C487 400 494 393 503 393Z" />
            <path fill="url(#darkCard)" stroke="#00234c" d="M512 383H605C612 383 617 388 617 395V399C617 405 612 410 605 410H512C505 410 500 405 500 399V395C500 388 505 383 512 383Z" strokeWidth="1" />
            <path fill="#d0dcf2" d="M517 427H715C719 427 722 430 722 434 722 438 719 441 715 441H517C513 441 510 438 510 434 510 430 513 427 517 427Z" />
            <path fill="#d0dcf2" d="M517 456H684C688 456 691 459 691 463 691 467 688 470 684 470H517C513 470 510 467 510 463 510 459 513 456 517 456Z" />
            <path fill="#e9eef9" d="M258 527H625C629 527 633 530 633 535 633 539 629 543 625 543H258C254 543 250 539 250 535 250 530 254 527 258 527Z" />
            <path fill="#e9eef9" d="M258 557H568C572 557 576 560 576 564 576 568 572 572 568 572H258C254 572 250 568 250 564 250 560 254 557 258 557Z" />
            <path fill="#e9eef9" d="M258 585H516C520 585 523 589 523 593 523 597 520 600 516 600H258C254 600 250 597 250 593 250 589 254 585 258 585Z" />
          </g>
        </g>

        <g id="laptop-base">
          <path fill="#1b345e" d="M205 659H803C821 659 836 673 836 691V707C836 721 821 733 803 733H127C108 733 85 725 85 715V704Z" />
          <path fill="url(#keyboardRim)" stroke="#6e82a7" d="M165 668H803C821 668 836 682 836 700V705C836 719 821 726 803 726H107C95 726 85 722 85 715V704Z" strokeWidth="1" />
          <path fill="url(#keyboardDeck)" stroke="#7b8fb2" d="M165 668H803C821 668 835 682 835 700V704C835 717 821 725 803 725H107C95 725 85 721 85 714V704Z" strokeWidth="1" />
          <path fill="#eef3fc" opacity=".65" d="M165 668H803C819 668 832 679 834 692 830 680 818 670 803 670H165L87 705 85 704Z" />
          <g id="keyboard-keys" fill="#102b50" stroke="#8b9fc1" strokeWidth="1">
            <path d="M193 672H240L233 678H184Z" />
            <path d="M247 672H281L275 678H239Z" />
            <path d="M289 672H325L320 678H282Z" />
            <path d="M331 672H367L362 678H325Z" />
            <path d="M374 672H410L405 678H368Z" />
            <path d="M418 672H453L450 678H412Z" />
            <path d="M461 672H495L493 678H456Z" />
            <path d="M502 672H536L535 678H499Z" />
            <path d="M543 672H576L577 678H540Z" />
            <path d="M583 672H619L621 678H582Z" />
            <path d="M626 672H663L666 678H625Z" />
            <path d="M669 672H704L709 678H671Z" />
            <path d="M711 672H747L753 678H715Z" />
            <path d="M181 680H229L222 687H166Z" />
            <path d="M236 680H273L267 687H228Z" />
            <path d="M280 680H320L315 687H273Z" />
            <path d="M327 680H361L357 687H321Z" />
            <path d="M368 680H405L401 687H363Z" />
            <path d="M412 680H450L447 687H407Z" />
            <path d="M456 680H493L491 687H453Z" />
            <path d="M499 680H535L535 687H497Z" />
            <path d="M541 680H577L579 687H539Z" />
            <path d="M583 680H621L624 687H583Z" />
            <path d="M626 680H667L671 687H627Z" />
            <path d="M672 680H709L714 687H675Z" />
            <path d="M715 680H754L760 687H719Z" />
          </g>
          <g id="trackpad">
            <path fill="#6e85ad" opacity=".35" d="M358 690H611L619 705C619 706 617 707 615 707H351C349 707 348 706 349 705Z" />
            <path fill="url(#trackpad)" stroke="#6e83aa" d="M359 690H610C611 690 612 691 613 692L617 702C618 704 617 705 615 705H352C350 705 349 704 350 702L356 692C357 691 358 690 359 690Z" strokeWidth="1" />
            <path fill="#dce6f7" opacity=".65" d="M359 691H610L611 692H359L352 703H351Z" />
          </g>
          <g id="laptop-front-details">
            <path fill="url(#metalEdge)" stroke="#7b8fb2" d="M405 706H555C558 706 560 708 560 711V713C560 716 558 718 555 718H405C402 718 400 716 400 713V711C400 708 402 706 405 706Z" strokeWidth="1" />
            <path fill="url(#frontEdge)" d="M405 707H555V717H405C402 717 401 715 401 712 401 709 402 707 405 707Z" />
            <path fill="#e0e9f8" opacity=".65" d="M405 707H555V708H405C403 708 402 709 402 711H401C401 709 403 707 405 707Z" />
          </g>
        </g>

        <g id="phone-buttons">
          <path fill="#2b456f" stroke="#8b9fc2" d="M720 470H719C718 470 718 471 718 472V489C718 490 718 491 720 491Z" strokeWidth="1" />
          <path fill="#2b456f" stroke="#8b9fc2" d="M720 502H719C718 502 718 503 718 504V532C718 533 718 534 720 534Z" strokeWidth="1" />
          <path fill="#2b456f" stroke="#8b9fc2" d="M720 540H719C718 540 718 541 718 542V571C718 572 718 573 720 573Z" strokeWidth="1" />
          <path fill="#2b456f" stroke="#8b9fc2" d="M930 509H931C933 509 933 510 933 511V556C933 558 933 559 931 559H930Z" strokeWidth="1" />
        </g>

        <g id="phone-body">
          <path fill="#2c456f" stroke="#7c91b5" d="M760 403H891C914 403 931 420 931 443V742C931 765 914 784 891 784H760C737 784 720 766 720 743V444C720 421 737 403 760 403Z" strokeWidth="1" />
          <path fill="#00132f" d="M760 406H891C912 406 928 422 928 443V742C928 764 912 781 891 781H760C739 781 723 764 723 743V444C723 422 739 406 760 406Z" />
          <path fill="none" stroke="#d0dcf0" d="M760 405H891C913 405 929 421 929 443V742C929 765 913 783 891 783H760C738 783 722 765 722 743V444C722 422 738 405 760 405Z" strokeWidth="1" />
          <g id="phone-speaker">
            <path fill="#2c456f" d="M813 420H838C839 420 840 421 840 422 840 423 839 424 838 424H813C812 424 811 423 811 422 811 421 812 420 813 420Z" />
            <circle cx="848" cy="422" r="3" fill="#2c456f" />
          </g>
        </g>

        <g id="phone-display">
          <path fill="#e9eef9" stroke="#dce5f7" d="M759 418H769C772 418 773 419 773 422 774 430 778 434 785 434H866C873 434 877 430 878 422 878 419 879 418 882 418H892C906 418 916 428 916 443V742C916 757 906 768 892 768H759C745 768 734 757 734 742V443C734 428 745 418 759 418Z" strokeWidth="1" />
          <path fill="#f7f9fd" d="M759 463H892C901 463 907 469 907 478V703C907 712 901 718 892 718H759C750 718 744 712 744 703V478C744 469 750 463 759 463Z" />
        </g>

        <g id="phone-interface">
          <g id="phone-status-bar">
            <path fill="#00234b" d="M765 441H886V463H765Z" />
            <path fill="#2c456f" stroke="#526b98" d="M813 421H838C839 421 839 422 839 422 839 423 839 424 838 424H813C812 424 811 423 811 422 811 422 812 421 813 421Z" strokeWidth="1" />
          </g>
          <g id="phone-widget-banner">
            <path fill="url(#warmCard)" stroke="#ffb52e" d="M767 481H884C891 481 896 486 896 493V574C896 581 891 586 884 586H767C760 586 755 581 755 574V493C755 486 760 481 767 481Z" strokeWidth="1" />
            <path fill="url(#warmCardGlow)" d="M767 481H827L755 574V493C755 486 760 481 767 481Z" />
          </g>
          <g id="phone-content-content">
            <path fill="#00234b" d="M765 602H829C834 602 839 606 839 612 839 617 834 622 829 622H765C760 622 755 617 755 612 755 606 760 602 765 602Z" />
            <path fill="#d0dcf1" d="M762 634H889C893 634 895 637 895 640 895 644 893 647 889 647H762C758 647 756 644 756 640 756 637 758 634 762 634Z" />
            <path fill="#d0dcf1" d="M762 658H865C869 658 871 660 871 664 871 668 869 670 865 670H762C758 670 756 668 756 664 756 660 758 658 762 658Z" />
            <path fill="#d0dcf1" d="M762 684H841C845 684 847 687 847 690 847 694 845 697 841 697H762C758 697 756 694 756 690 756 687 758 684 762 684Z" />
          </g>
          <g id="phone-toolbar-details" fill="#2c456f" stroke="#526b98" strokeWidth="1">
            <path d="M765 675H888C891 675 893 677 893 680 893 683 891 685 888 685H765C761 685 759 683 759 680 759 677 761 675 765 675Z" />
            <path d="M763 742H890C893 742 895 744 895 747 895 750 893 753 890 753H763C759 753 757 750 757 747 757 744 759 742 763 742Z" />
          </g>
        </g>
      </g>
    </svg>
  );
}

export default function LoginPage({ onLoginSucesso, onIrParaChat }) {
  const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
  const [email, setEmail] = useState(savedEmail);
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(Boolean(savedEmail));
  const [mostrarAjudaSenha, setMostrarAjudaSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const data = await login(email, senha);
      if (lembrar) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
      onLoginSucesso(data.usuario);
    } catch (err) {
      setErro(err.mensagem || 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div id="login-page" className="flex flex-1 flex-col items-center justify-between">
      <div className="flex w-full flex-1 items-center justify-center py-4">
        <div id="login-card" className="grid w-full max-w-[980px] overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_-15px_rgba(20,48,91,0.16)] md:grid-cols-12">
          {/* Painel esquerdo ilustrado */}
          <div id="login-painel-marca" className="relative flex flex-col justify-between overflow-hidden bg-[#FDFBF7] px-8 pt-9 pb-6 md:col-span-5 md:min-h-[620px]">
            {/* Onda superior creme/pêssego */}
            <svg
              viewBox="0 0 400 600"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d="M250,0 C310,120 350,240 270,380 C210,480 280,560 340,600 L400,600 L400,0 Z"
                fill="#FFFFFF"
                opacity="0.55"
              />
              <path
                d="M0,0 L265,0 C225,115 245,215 315,310 C375,390 345,515 290,600 L0,600 Z"
                fill="#FBF1DC"
                opacity="0.65"
              />
              {/* Blob dourado atrás da ilustração */}
              <path
                d="M110,335 C175,275 305,280 345,385 C380,475 335,575 230,600 L45,600 C30,490 50,390 110,335 Z"
                fill="#FCE2A6"
              />
              {/* Onda azul marinho no canto inferior esquerdo */}
              <path
                d="M0,415 C95,395 140,465 185,535 C208,570 230,588 265,600 L0,600 Z"
                fill="#14305B"
              />
            </svg>

            <div className="relative z-10 space-y-6">
              <div className="pt-2">
                <h2 className="text-[32px] font-extrabold leading-[1.15] tracking-tight text-[#14305B]">
                  Bem-vindo
                  <br />
                  de volta!
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5B6B82]">
                  Tudo o que você precisa,
                  <br />
                  em um só lugar.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-8 flex justify-center md:justify-start">
              <IlustracaoAcesso />
            </div>
          </div>

          {/* Painel direito com formulário */}
          <div id="login-painel-form" className="relative flex flex-col justify-between bg-white px-7 py-8 sm:px-10 sm:py-10 md:col-span-7">

            <div className="mx-auto my-auto w-full max-w-md py-4">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#14305B]">
                Entrar
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Acesse sua conta para continuar
              </p>

              <form id="login-form" onSubmit={handleSubmit} className="mt-7 space-y-5">
                {erro && <AlertaErro mensagem={erro} />}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    E-mail
                  </label>
                  <div className="relative mt-1.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="3" y="5" width="18" height="14" rx="2.5" />
                        <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seuemail@exemplo.com"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-senha"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Senha
                  </label>
                  <div className="relative mt-1.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="5" y="11" width="14" height="10" rx="2.5" />
                        <path d="M8 11V7.5a4 4 0 0 1 8 0V11" strokeLinecap="round" />
                      </svg>
                    </span>
                    <input
                      id="login-senha"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="••••••••"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14305B] focus:outline-none focus:ring-2 focus:ring-[#14305B]/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        id="login-lembrar"
                        type="checkbox"
                        checked={lembrar}
                        onChange={(e) => setLembrar(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#14305B]"
                      />
                      Lembrar de mim
                    </label>

                    <button
                      id="login-esqueceu-senha"
                      type="button"
                      onClick={() => setMostrarAjudaSenha((prev) => !prev)}
                      className="text-xs font-semibold text-[#D99B26] hover:text-[#B87D14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                    >
                      Esqueceu a senha?
                    </button>
                  </div>

                  {mostrarAjudaSenha && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      Solicite a redefinição da sua senha ao administrador da equipe.
                    </p>
                  )}
                </div>

                <button
                  id="login-submit"
                  type="submit"
                  disabled={enviando}
                  className="mt-5 w-full rounded-xl bg-[#14305B] px-4 py-3 text-sm font-bold tracking-wider text-white uppercase shadow-md shadow-[#14305B]/20 transition-colors hover:bg-[#0E2344] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B] focus-visible:ring-offset-2"
                >
                  {enviando ? 'ENTRANDO...' : 'ENTRAR'}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-500">
                Precisa de atendimento sem conta?{' '}
                <button
                  id="login-ir-chat"
                  type="button"
                  onClick={onIrParaChat}
                  className="font-semibold text-[#D99B26] hover:text-[#B87D14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14305B]"
                >
                  Acesse o chat
                </button>
              </p>
            </div>

            <p className="mt-6 text-center text-[11px] text-slate-400">
              Ao continuar, você concorda com nossos{' '}
              <span className="font-semibold text-[#D99B26]">Termos de Uso</span> e{' '}
              <span className="font-semibold text-[#D99B26]">Política de Privacidade</span>
            </p>
          </div>
        </div>
      </div>

      <footer id="login-footer" className="pt-5 pb-2 text-center text-sm text-slate-500">
        © 2026 Classify.IA. Todos os direitos reservados.
      </footer>
    </div>
  );
}
