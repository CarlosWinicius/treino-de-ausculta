const T = {
  inicio: <path d="M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z" />,
  treinar: <path d="M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v7H5a1 1 0 0 1-1-1zM20 13h-3v7h2a1 1 0 0 0 1-1z" />,
  trilhas: <><circle cx="6" cy="5.5" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.5 5.5H15a3.2 3.2 0 0 1 0 6.5H9a3.2 3.2 0 0 0 0 6.5h6.5" /></>,
  casos: <><path d="M5 3v5a4.5 4.5 0 0 0 9 0V3M9.500 12.500V15a5 5 0 0 0 10 0v-2" /><circle cx="19.500" cy="10.500" r="2.300" /></>,
  biblioteca: <path d="M5 4v16M10 4v16M14.500 4.800l4.800 14.700" />,
  comparar: <path d="M4 9h13l-3.500-4M20 15H7l3.500 4" />,
  simulado: <><circle cx="12" cy="13.500" r="7.500" /><path d="M12 9.500v4l2.500 1.800M9.500 2.500h5" /></>,
  progresso: <path d="M4 20h16M6.500 16v-4M12 16V5M17.500 16V9" />,
  ajustes: <><path d="M4 7h8M17 7h3M4 17h3M12 17h8" /><circle cx="14.500" cy="7" r="2.500" /><circle cx="9.500" cy="17" r="2.500" /></>,
  planos: <><rect x="3" y="5.500" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  cadeado: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3" /></>,
  certo: <path d="M5 12.500l4.500 4.500L19 7.500" />,
};
export type NomeIcone = keyof typeof T;
export const Icone = ({ nome }: { nome: NomeIcone }) => (
  <svg className="icone" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{T[nome]}</svg>
);
