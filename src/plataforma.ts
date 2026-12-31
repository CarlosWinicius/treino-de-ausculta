/** Verdadeiro na montagem dos apps (vite build --mode app). No site é falso e o que depende dele some do pacote.
    As lojas não aceitam preço nem caminho de compra por fora, por isso o app só oferece entrar na conta. */
export const NO_APP = import.meta.env.MODE === "app";
