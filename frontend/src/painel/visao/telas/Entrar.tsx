import { useEffect, useRef, useState, type FormEvent } from "react";
import { Botao } from "../../../visao/Botao";
import { Logo } from "../../../visao/Logo";
import type { ErroDaApi } from "../../modelo/cliente";
import { Falha } from "../pecas/Falha";
import { useAcao } from "../../controle/requisicoes";
import { useSessao } from "../../controle/sessao";
import "./Entrar.css";

const FRASES: Record<number, string> = {
  401: "Senha errada. Confira e tente de novo.",
  429: "Foram muitas tentativas. Espere 15 minutos e tente de novo.",
};
const fraseDe = ({ status, mensagem }: ErroDaApi) => FRASES[status] ?? mensagem;

export function Entrar() {
  const { fase, entrar } = useSessao();
  const [senha, setSenha] = useState("");
  const [visivel, setVisivel] = useState(false);
  const { rodando, erro, rodar } = useAcao(entrar);
  const campo = useRef<HTMLInputElement>(null);

  // ao abrir e a cada erro, o próximo passo é digitar
  useEffect(() => campo.current?.focus(), [erro]);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    void rodar(senha);
  };

  return (
    <main className="entrar">
      <Logo variante="completa" />
      <form onSubmit={enviar}>
        <h1>Painel da loja</h1>
        {fase === "vencida" && <p>Sua sessão terminou. Entre de novo para continuar.</p>}
        <input hidden readOnly name="usuario" autoComplete="username" value="HF Parfum" />
        <label className="campo">
          Senha
          <input
            ref={campo}
            required
            name="senha"
            type={visivel ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
          />
        </label>
        <button
          type="button"
          className="em-texto"
          aria-pressed={visivel}
          onClick={() => setVisivel(!visivel)}
        >
          Mostrar senha
        </button>
        {erro && <Falha texto={fraseDe(erro)} />}
        <Botao type="submit" disabled={rodando}>
          Entrar
        </Botao>
      </form>
    </main>
  );
}
