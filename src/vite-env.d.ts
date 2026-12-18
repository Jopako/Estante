/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_GOOGLE_BOOKS_KEY?: string;
}
/** Definido em servico.ts: há token do Hardcover no .env? O token em si não chega ao navegador. */
declare const __TEM_HARDCOVER__: boolean;
