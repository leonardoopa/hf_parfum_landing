import { useState } from "react";
import { Botao } from "../../../visao/Botao";
import { Logo } from "../../../visao/Logo";
import { useTelaDeEntrada } from "../../controle/telas/entrar";
import { Falha } from "../pecas/Falha";
import "./Entrar.css";

export function Entrar() {
  const { vencida, campo, senha, digitar, entrando, falha, enviar } = useTelaDeEntrada();
  const [visivel, setVisivel] = useState(false);
  return (
    <main className="entrar">
      <Logo variante="completa" />
      <form onSubmit={enviar}>
        <h1>Painel da loja</h1>
        {vencida && <p>Sua sessão terminou. Entre de novo para continuar.</p>}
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
            onChange={(evento) => digitar(evento.target.value)}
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
        {falha && <Falha texto={falha} />}
        <Botao type="submit" disabled={entrando}>
          Entrar
        </Botao>
      </form>
    </main>
  );
}
